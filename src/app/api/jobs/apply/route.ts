import { NextResponse } from "next/server";
import { z } from "zod";
import * as React from "react";
import { sendEmail } from "@/lib/email/send-email";
import NewLeadNotificationEmail from "@/emails/new-lead-notification-email";
import JobApplicationEmail from "@/emails/job-application-email";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { getLeadNotificationRecipients } from "@/lib/email/recipients";
import { preparePdfAttachment } from "@/lib/email/attachments";
import { sanitizeMultilineText, sanitizePersonName } from "@/lib/email/validation";
import { earlierApplication, oneAtATime } from "@/lib/forms/earlier";
import { insertLead } from "@/lib/forms/persist";
import { REPLY_TIME } from "@/config/reply-times";
import { isAdminClientConfigured, supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const legacyJsonSchema = z
  .object({
    name: z.string().min(2).max(120),
    email: z.string().email().max(254),
    phone: z.string().min(8).max(40),
    city: z.string().min(2).max(80),
    seat: z.string().min(1).max(120),
    linkedin: z.string().max(300).optional(),
    currentRole: z.string().min(2).max(120).optional(),
    years: z.string().min(1).max(40).optional(),
    start: z.string().min(1).max(80).optional(),
    shipped: z.string().min(10).max(5000).optional(),
    ninety: z.string().min(10).max(5000).optional(),
    why: z.string().min(10).max(5000).optional(),
    cash: z.string().max(80).optional(),
    heard: z.string().max(160).optional(),
    cvName: z.string().max(120).optional(),
    cvBase64: z.string().max(3_000_000).optional(),
  })
  .superRefine((val, ctx) => {
    if (!val.cvBase64 && !val.cvName) return;
    const name = (val.cvName || "").toLowerCase();
    if (!name.endsWith(".pdf")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "CV must be a PDF under 2 MB.",
        path: ["cvName"],
      });
    }
    const b64 = (val.cvBase64 || "").split(",").pop() || "";
    const bytes = Math.floor((b64.length * 3) / 4);
    if (bytes > 2 * 1024 * 1024) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "CV must be 2 MB or smaller.",
        path: ["cvBase64"],
      });
    }
  });

const MAX_RESUME_BYTES = 2 * 1024 * 1024;

async function uploadResumeToStorage(
  filename: string,
  buffer: Buffer
): Promise<string | null> {
  if (!isAdminClientConfigured()) return null;
  try {
    const safeSlug = filename
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64);
    const objectPath = `resumes/${Date.now()}-${safeSlug || "resume.pdf"}`;
    const { error } = await supabaseAdmin.storage
      .from("careers-resumes")
      .upload(objectPath, buffer, {
        contentType: "application/pdf",
        upsert: false,
      });
    if (error) {
      console.error("[jobs] resume storage upload failed:", error.message);
      return null;
    }
    return objectPath;
  } catch (err) {
    console.error("[jobs] resume storage upload exception:", err);
    return null;
  }
}

/** One application for each person and role. Nothing is stored or emailed for a second one. */
const alreadyApplied = (seat: string) =>
  NextResponse.json({ ok: false, success: false, already: true, error: `You have already applied for ${seat}. We contact you ${REPLY_TIME.application}.` }, { status: 409 });

export async function POST(req: Request) {
  let done: (() => Promise<void>) | null = null;
  try {
    if (!(await rateLimit(`jobs:${clientIp(req)}`, 5, 15 * 60_000))) {
      return NextResponse.json(
        { ok: false, success: false, error: "Too many requests." },
        { status: 429 }
      );
    }

    const contentType = (req.headers.get("content-type") || "").toLowerCase();

    let name = "";
    let email = "";
    let phone = "";
    let city = "";
    let seat = "";
    let message = "";
    let attachments:
      | Array<{ filename: string; content: Buffer; contentType: string }>
      | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const rawName = String(formData.get("fullName") || formData.get("name") || "").trim();
      const rawEmail = String(formData.get("email") || "").trim().toLowerCase();
      const rawPhone = String(formData.get("phone") || "").trim();
      const rawCity = String(formData.get("city") || "").trim();
      const rawSeat = String(formData.get("seat") || "").trim();
      const rawRoleId = String(formData.get("roleId") || "").trim();
      const rawAgreementType = String(
        formData.get("recommendedAgreementType") || "employment-agreement"
      ).trim();
      const rawPortfolio = String(formData.get("portfolio") || "").trim();
      const rawAnswers = String(formData.get("answers") || "{}").trim();
      const resumeEntry = formData.get("resume");

      if (rawName.length < 2 || rawName.length > 120) {
        return NextResponse.json(
          { ok: false, success: false, error: "Please enter your full name." },
          { status: 400 }
        );
      }
      if (!z.string().email().max(254).safeParse(rawEmail).success) {
        return NextResponse.json(
          { ok: false, success: false, error: "Please enter a valid email address." },
          { status: 400 }
        );
      }
      if (rawPhone.length < 7 || rawPhone.length > 40) {
        return NextResponse.json(
          { ok: false, success: false, error: "Please enter a valid phone number." },
          { status: 400 }
        );
      }
      if (!rawSeat) {
        return NextResponse.json(
          { ok: false, success: false, error: "Please select an open role." },
          { status: 400 }
        );
      }

      let parsedAnswers: Record<string, string> = {};
      try {
        const obj = JSON.parse(rawAnswers);
        if (obj && typeof obj === "object" && !Array.isArray(obj)) {
          parsedAnswers = obj as Record<string, string>;
        }
      } catch {
        parsedAnswers = {};
      }

      seat = sanitizePersonName(rawSeat, 120);
      done = await oneAtATime(`job:${rawEmail}:${seat}`);
      if (!done || (await earlierApplication({ email: rawEmail, phone: rawPhone, seat }))) return alreadyApplied(seat);

      let resumePath: string | null = null;
      let resumeFilename = "";

      if (resumeEntry && typeof resumeEntry === "object" && "arrayBuffer" in resumeEntry) {
        const file = resumeEntry as File;
        resumeFilename = file.name || "resume.pdf";
        if (
          !resumeFilename.toLowerCase().endsWith(".pdf") &&
          file.type !== "application/pdf"
        ) {
          return NextResponse.json(
            { ok: false, success: false, error: "Resume must be a PDF file (.pdf)." },
            { status: 400 }
          );
        }
        if (file.size > MAX_RESUME_BYTES) {
          return NextResponse.json(
            { ok: false, success: false, error: "Resume PDF must be 2 MB or smaller." },
            { status: 400 }
          );
        }
        const buffer = Buffer.from(await file.arrayBuffer());
        attachments = [preparePdfAttachment(resumeFilename, buffer)];
        resumePath = await uploadResumeToStorage(resumeFilename, buffer);
        if (!resumePath && isAdminClientConfigured()) {
          // Never accept an application whose resume we could not store: the
          // admin review screen depends on it.
          return NextResponse.json(
            { ok: false, success: false, error: "We could not save your resume. Please try again in a minute." },
            { status: 503 }
          );
        }
      }

      name = sanitizePersonName(rawName);
      email = rawEmail;
      phone = sanitizePersonName(rawPhone, 40);
      city = sanitizePersonName(rawCity, 80);

      const answerLines = Object.entries(parsedAnswers).map(
        ([k, v]) => `${k.toUpperCase()}: ${sanitizeMultilineText(String(v || ""), 2000)}`
      );

      message = [
        `SEAT: ${seat}`,
        rawRoleId ? `ROLE_ID: ${sanitizePersonName(rawRoleId, 80)}` : "",
        `AGREEMENT_TYPE: ${sanitizePersonName(rawAgreementType, 80)}`,
        `PHONE: ${phone}`,
        rawCity ? `CITY: ${sanitizePersonName(rawCity, 80)}` : "",
        rawPortfolio ? `PORTFOLIO: ${sanitizeMultilineText(rawPortfolio, 300)}` : "",
        resumeFilename ? `CV: ${sanitizePersonName(resumeFilename, 120)}` : "",
        resumePath ? `RESUME_PATH: ${resumePath}` : "",
        "",
        ...answerLines,
      ]
        .filter((line) => line !== "")
        .join("\n");
    } else {
      const body = await req.json();
      const parsed = legacyJsonSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            ok: false,
            success: false,
            error: parsed.error.issues[0]?.message || "Invalid input",
          },
          { status: 400 }
        );
      }
      const d = parsed.data;
      name = sanitizePersonName(d.name);
      email = d.email.trim().toLowerCase();
      phone = sanitizePersonName(d.phone, 40);
      city = sanitizePersonName(d.city, 80);
      seat = sanitizePersonName(d.seat, 120);
      done = await oneAtATime(`job:${email}:${seat}`);
      if (!done || (await earlierApplication({ email, phone, seat }))) return alreadyApplied(seat);

      let resumePath: string | null = null;
      if (d.cvBase64 && d.cvName) {
        try {
          const raw = Buffer.from(d.cvBase64.split(",").pop() || d.cvBase64, "base64");
          attachments = [preparePdfAttachment(d.cvName, raw)];
          resumePath = await uploadResumeToStorage(d.cvName, raw);
        } catch (err) {
          return NextResponse.json(
            {
              ok: false,
              success: false,
              error: err instanceof Error ? err.message : "Invalid CV file.",
            },
            { status: 400 }
          );
        }
      }

      message = [
        `SEAT: ${seat}`,
        `PHONE: ${phone}`,
        `CITY: ${sanitizePersonName(d.city, 80)}`,
        d.linkedin ? `LINKEDIN: ${sanitizeMultilineText(d.linkedin, 300)}` : "",
        d.currentRole ? `CURRENT ROLE: ${sanitizePersonName(d.currentRole, 120)}` : "",
        d.years ? `YEARS: ${sanitizePersonName(d.years, 40)}` : "",
        d.start ? `START: ${sanitizePersonName(d.start, 80)}` : "",
        d.cash ? `CASH EXPECTATION: ${sanitizePersonName(d.cash, 80)}` : "",
        d.heard ? `SOURCE: ${sanitizePersonName(d.heard, 160)}` : "",
        d.cvName ? `CV: ${sanitizePersonName(d.cvName, 120)}` : "",
        resumePath ? `RESUME_PATH: ${resumePath}` : "",
        d.shipped ? `\nWHAT THEY SHIPPED\n${sanitizeMultilineText(d.shipped)}` : "",
        d.ninety ? `\n90-DAY OWNERSHIP\n${sanitizeMultilineText(d.ninety)}` : "",
        d.why ? `\nWHY THIS SEAT\n${sanitizeMultilineText(d.why)}` : "",
      ]
        .filter((line) => line !== "")
        .join("\n");
    }

    const stored = await insertLead("contact_leads", {
      name,
      email,
      company: seat,
      phone,
      source: "careers",
      project_type: `Jobs — ${seat}`,
      message,
    });

    if (!stored.ok) {
      return NextResponse.json(
        { ok: false, success: false, error: stored.message },
        { status: 503 }
      );
    }

    const idemBase = stored.id;
    const applicationRef = `LIT-APP-${String(stored.id).slice(0, 8).toUpperCase()}`;

    await sendEmail({
      to: getLeadNotificationRecipients(),
      from: "noReply",
      replyTo: email,
      subject: `Careers application: ${seat} — ${name}`,
      category: "transactional",
      eventType: "career-internal",
      templateKey: "new-lead-notification-email",
      idempotencyKey: `career:${idemBase}:internal`,
      react: React.createElement(NewLeadNotificationEmail, {
        fullName: name,
        companyName: seat,
        email,
        phone,
        service: `Jobs — ${seat}`,
        requirements: message,
        submissionDate: new Date().toISOString(),
        secondaryActionUrl: "https://www.logicintelligencetechnologies.in/admin/careers",
        secondaryActionLabel: "Open Careers Applications",
      }),
      attachments,
    }).catch((err) => console.warn("[jobs/apply] internal notification skipped:", err));

    await sendEmail({
      to: email,
      from: "noReply",
      subject: `Application received: ${seat} — Logic Intelligence Technologies`,
      category: "transactional",
      eventType: "career-confirmation",
      templateKey: "job-application-email",
      idempotencyKey: `career:${idemBase}:customer`,
      react: React.createElement(JobApplicationEmail, {
        fullName: name,
        seat,
        applicationRef,
        city: city || undefined,
      }),
    }).catch((err) => console.warn("[jobs/apply] applicant confirmation skipped:", err));

    return NextResponse.json({
      ok: true,
      success: true,
      message: "Application received",
      id: stored.id,
    });
  } catch (e) {
    console.error("[jobs] apply", e);
    return NextResponse.json(
      { ok: false, success: false, error: "Could not send application." },
      { status: 500 }
    );
  } finally {
    await done?.();
  }
}
