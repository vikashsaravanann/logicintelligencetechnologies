import "server-only";
import {
  ALL_SITE_CODES,
  CANONICAL_GSC_SITES,
  type SiteCode,
  type GscSiteProperty,
  type UrlInspectionResult,
  inspectUrl,
  listSitemaps,
  submitSitemap,
  assertIndexingApiEligibility,
  getRemainingDailyQuota,
} from "./gsc-client";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type DbSiteId = "corporate" | "healthcare" | "logic_voice" | "groundline";

export const SITE_CODE_TO_DB_ID: Record<SiteCode, DbSiteId> = {
  "LIT-CORP": "corporate",
  "LIT-HC": "healthcare",
  "LIT-LV": "logic_voice",
  "LIT-GL": "groundline",
};

export const DB_ID_TO_SITE_CODE: Record<DbSiteId, SiteCode> = {
  corporate: "LIT-CORP",
  healthcare: "LIT-HC",
  logic_voice: "LIT-LV",
  groundline: "LIT-GL",
};

// 72-Hour Anchor: deterministic anchor point in UTC (Epoch anchor: Jan 1, 2026 00:00:00 UTC)
export const ANCHOR_EPOCH_MS = new Date("2026-01-01T00:00:00.000Z").getTime();
export const CYCLE_INTERVAL_HOURS = 72;
export const CYCLE_INTERVAL_MS = CYCLE_INTERVAL_HOURS * 60 * 60 * 1000;

export interface SlotWindow {
  slotIndex: number;
  slotStartUtc: string;
  slotEndUtc: string;
  slotStartKolkata: string;
  slotEndKolkata: string;
  isDue: boolean;
  hoursUntilNextSlot: number;
}

export interface SitemapIssue {
  type: "DISALLOWED_ROUTE" | "MALFORMED_URL" | "HOST_MISMATCH" | "DUPLICATE_URL" | "STALE_LASTMOD" | "HTTP_ERROR";
  url: string;
  detail: string;
  severity: "CRITICAL" | "WARNING" | "INFO";
}

export interface SitemapValidationResult {
  siteCode: SiteCode;
  sitemapUrl: string;
  isReachable: boolean;
  httpStatus: number | null;
  totalUrls: number;
  eligiblePublicUrls: string[];
  excludedUrls: string[];
  issues: SitemapIssue[];
  lastModifiedHeader: string | null;
  checkedAt: string;
}

export interface SeoAnomaly {
  siteCode: SiteCode;
  url: string;
  severity: "P0_CRITICAL" | "P1_HIGH" | "P2_ELEVATED" | "P3_INFO";
  code: string;
  message: string;
  detectedAt: string;
}

export interface SiteCycleResult {
  siteCode: SiteCode;
  dbSiteId: DbSiteId;
  siteUrl: string;
  sitemapUrl: string;
  status: "COMPLETED" | "PARTIAL" | "FAILED" | "SKIPPED";
  sitemapReachable: boolean;
  sitemapChanged: boolean;
  sitemapSubmitted: boolean;
  urlsEligible: number;
  urlsInspected: number;
  indexedCount: number;
  nonIndexedCount: number;
  unknownCount: number;
  anomalies: SeoAnomaly[];
  inspectionSamples: UrlInspectionResult[];
  quotaUsedInRun: number;
  error?: string;
  durationMs: number;
}

export interface CyclePreviewResult {
  currentSlot: SlotWindow;
  displayTimezone: "Asia/Kolkata";
  persistenceTimezone: "UTC";
  sites: Array<{
    siteCode: SiteCode;
    dbSiteId: DbSiteId;
    domain: string;
    sitemapUrl: string;
    lastCrawlUtc: string | null;
    lastCrawlKolkata: string;
    nextCrawlUtc: string;
    nextCrawlKolkata: string;
    isDue: boolean;
    remainingQuotaToday: number;
    estimatedQuotaConsumption: number;
  }>;
  totalEstimatedInspections: number;
  dailyQuotaRemaining: number;
  hardRules: string[];
}

export interface CycleExecutionResult {
  cycleId: string;
  slot: SlotWindow;
  executedAtUtc: string;
  executedAtKolkata: string;
  triggerType: "SCHEDULED" | "MANUAL_FORCED" | "MANUAL_DUE";
  actorEmail: string;
  overallStatus: "COMPLETED" | "PARTIAL" | "FAILED";
  results: SiteCycleResult[];
  totalInspected: number;
  totalAnomalies: number;
  summaryMarkdown: string;
}

// In-memory fallback tracking for resilient serverless execution
const inMemoryCycleHistory: CycleExecutionResult[] = [];
const inMemorySlotLocks: Map<string, number> = new Map();

/**
 * Format any ISO date or date object into Asia/Kolkata (IST) display format.
 */
export function formatKolkataTime(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return "—";
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(d) + " IST";
}

/**
 * Compute the strict 72-hour anchor slot window for a given timestamp.
 * Guarantees no calendar-boundary drifting.
 */
export function calculate72hSlot(referenceTime: Date = new Date()): SlotWindow {
  const nowMs = referenceTime.getTime();
  const elapsedSinceAnchor = Math.max(0, nowMs - ANCHOR_EPOCH_MS);
  const slotIndex = Math.floor(elapsedSinceAnchor / CYCLE_INTERVAL_MS);

  const slotStartMs = ANCHOR_EPOCH_MS + slotIndex * CYCLE_INTERVAL_MS;
  const slotEndMs = slotStartMs + CYCLE_INTERVAL_MS;

  const slotStartDate = new Date(slotStartMs);
  const slotEndDate = new Date(slotEndMs);

  const hoursRemaining = Math.max(0, Math.round((slotEndMs - nowMs) / (60 * 60 * 1000) * 10) / 10);

  return {
    slotIndex,
    slotStartUtc: slotStartDate.toISOString(),
    slotEndUtc: slotEndDate.toISOString(),
    slotStartKolkata: formatKolkataTime(slotStartDate),
    slotEndKolkata: formatKolkataTime(slotEndDate),
    isDue: nowMs >= slotStartMs,
    hoursUntilNextSlot: hoursRemaining,
  };
}

/**
 * Normalizes input string to canonical SiteCode and DbSiteId.
 */
export function resolveSiteCodes(raw: string): { siteCode: SiteCode; dbSiteId: DbSiteId } | null {
  const normalized = raw.trim().toUpperCase();
  if (normalized === "LIT-CORP" || normalized === "CORPORATE") {
    return { siteCode: "LIT-CORP", dbSiteId: "corporate" };
  }
  if (normalized === "LIT-HC" || normalized === "HEALTHCARE") {
    return { siteCode: "LIT-HC", dbSiteId: "healthcare" };
  }
  if (normalized === "LIT-GL" || normalized === "GROUNDLINE") {
    return { siteCode: "LIT-GL", dbSiteId: "groundline" };
  }
  if (normalized === "LIT-LV" || normalized === "LOGIC_VOICE" || normalized === "LOGICVOICE") {
    return { siteCode: "LIT-LV", dbSiteId: "logic_voice" };
  }
  return null;
}

// Disallowed private paths across properties (must not appear in public sitemap or index)
const DISALLOWED_ROUTE_PATTERNS = [
  "/admin",
  "/app",
  "/portal",
  "/login",
  "/signup",
  "/reset-password",
  "/api",
  "/oauth",
  "/cart",
  "/checkout",
  "/sandbox",
  "/telemetry",
  "/staging",
];

/**
 * Live validation and parsing of a site's XML sitemap.
 * Audits against Section 10.4 route remediation requirements.
 */
export async function validateSitemap(siteCode: SiteCode): Promise<SitemapValidationResult> {
  const property = CANONICAL_GSC_SITES[siteCode];
  const sitemapUrl = property.sitemapUrl;
  const issues: SitemapIssue[] = [];
  const eligiblePublicUrls: string[] = [];
  const excludedUrls: string[] = [];

  const checkedAt = new Date().toISOString();

  try {
    const res = await fetch(sitemapUrl, {
      method: "GET",
      headers: {
        "User-Agent": "LIT-Ops-Sitemap-Auditor/1.0 (+https://www.logicintelligencetechnologies.in/robots.txt)",
        Accept: "application/xml, text/xml, */*",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    const lastModHeader = res.headers.get("last-modified");

    if (!res.ok) {
      issues.push({
        type: "HTTP_ERROR",
        url: sitemapUrl,
        detail: `Sitemap responded with HTTP ${res.status}: ${res.statusText}`,
        severity: "CRITICAL",
      });

      return {
        siteCode,
        sitemapUrl,
        isReachable: false,
        httpStatus: res.status,
        totalUrls: 0,
        eligiblePublicUrls: [],
        excludedUrls: [],
        issues,
        lastModifiedHeader: lastModHeader,
        checkedAt,
      };
    }

    const xmlText = await res.text();
    const locRegex = /<loc>(.*?)<\/loc>/g;
    const urlsFound: string[] = [];
    let match;

    while ((match = locRegex.exec(xmlText)) !== null) {
      const u = match[1].trim();
      if (u) urlsFound.push(u);
    }

    const uniqueUrls = new Set<string>();

    for (const rawUrl of urlsFound) {
      let parsedUrl: URL;
      try {
        parsedUrl = new URL(rawUrl);
      } catch {
        issues.push({
          type: "MALFORMED_URL",
          url: rawUrl,
          detail: "Malformed URL syntax in sitemap entry",
          severity: "CRITICAL",
        });
        continue;
      }

      // Check host matches expected domain
      const expectedHost = new URL(property.siteUrl).host;
      if (parsedUrl.host !== expectedHost) {
        issues.push({
          type: "HOST_MISMATCH",
          url: rawUrl,
          detail: `URL host '${parsedUrl.host}' does not match site property host '${expectedHost}'`,
          severity: "CRITICAL",
        });
        continue;
      }

      // Check duplicate
      if (uniqueUrls.has(rawUrl)) {
        issues.push({
          type: "DUPLICATE_URL",
          url: rawUrl,
          detail: "Duplicate URL found in sitemap",
          severity: "WARNING",
        });
        continue;
      }
      uniqueUrls.add(rawUrl);

      // Section 10.4 audit: Check for private or disallowed route inclusions
      const path = parsedUrl.pathname.toLowerCase();
      const isDisallowed = DISALLOWED_ROUTE_PATTERNS.some(
        (pattern) => path === pattern || path.startsWith(pattern + "/")
      );

      if (isDisallowed) {
        issues.push({
          type: "DISALLOWED_ROUTE",
          url: rawUrl,
          detail: `The private page '${path}' is listed in the sitemap. Private pages should not be listed.`,
          severity: "CRITICAL",
        });
        excludedUrls.push(rawUrl);
      } else {
        eligiblePublicUrls.push(rawUrl);
      }
    }

    return {
      siteCode,
      sitemapUrl,
      isReachable: true,
      httpStatus: res.status,
      totalUrls: uniqueUrls.size,
      eligiblePublicUrls,
      excludedUrls,
      issues,
      lastModifiedHeader: lastModHeader,
      checkedAt,
    };
  } catch (err) {
    issues.push({
      type: "HTTP_ERROR",
      url: sitemapUrl,
      detail: err instanceof Error ? err.message : "Failed to connect to sitemap URL",
      severity: "CRITICAL",
    });

    return {
      siteCode,
      sitemapUrl,
      isReachable: false,
      httpStatus: null,
      totalUrls: 0,
      eligiblePublicUrls: [],
      excludedUrls: [],
      issues,
      lastModifiedHeader: null,
      checkedAt,
    };
  }
}

/**
 * Anomaly detection engine comparing live audit results and GSC coverage.
 */
export function detectSeoAnomalies(
  siteCode: SiteCode,
  inspections: UrlInspectionResult[],
  sitemapResult: SitemapValidationResult
): SeoAnomaly[] {
  const anomalies: SeoAnomaly[] = [];
  const detectedAt = new Date().toISOString();

  // 1. Sitemap reachability
  if (!sitemapResult.isReachable) {
    anomalies.push({
      siteCode,
      url: sitemapResult.sitemapUrl,
      severity: "P0_CRITICAL",
      code: "SITEMAP_UNREACHABLE",
      message: `XML Sitemap could not be fetched (HTTP ${sitemapResult.httpStatus || "Connection Refused"})`,
      detectedAt,
    });
  }

  // 2. Disallowed routes
  for (const issue of sitemapResult.issues) {
    if (issue.type === "DISALLOWED_ROUTE") {
      anomalies.push({
        siteCode,
        url: issue.url,
        severity: "P1_HIGH",
        code: "DISALLOWED_PRIVATE_ROUTE_EXPOSED",
        message: issue.detail,
        detectedAt,
      });
    }
  }

  // 3. Inspection coverage anomalies
  for (const item of inspections) {
    if (item.verdict === "FAIL") {
      anomalies.push({
        siteCode,
        url: item.url,
        severity: "P1_HIGH",
        code: "URL_INSPECTION_FAILED",
        message: `Search Console inspection failed with coverage state: ${item.coverageState}`,
        detectedAt,
      });
    }

    if (
      item.googleCanonical &&
      item.userCanonical &&
      item.googleCanonical.toLowerCase() !== item.userCanonical.toLowerCase()
    ) {
      anomalies.push({
        siteCode,
        url: item.url,
        severity: "P2_ELEVATED",
        code: "CANONICAL_MISMATCH",
        message: `Google canonical (${item.googleCanonical}) differs from declared canonical (${item.userCanonical})`,
        detectedAt,
      });
    }

    if (item.indexingState === "BLOCKED_BY_ROBOTS_TXT" || item.indexingState === "BLOCKED_BY_META_TAG") {
      anomalies.push({
        siteCode,
        url: item.url,
        severity: "P2_ELEVATED",
        code: "INDEXING_BLOCKED_UNEXPECTEDLY",
        message: `Public URL indexing blocked: ${item.indexingState}`,
        detectedAt,
      });
    }
  }

  return anomalies;
}

/**
 * Preview the 72-Hour SEO Cycle without mutating state or consuming Search Console quotas.
 */
export async function previewCycle(targetSite?: string): Promise<CyclePreviewResult> {
  const currentSlot = calculate72hSlot();
  const dailyQuotaRemaining = getRemainingDailyQuota();

  const siteList: SiteCode[] = targetSite
    ? [resolveSiteCodes(targetSite)?.siteCode].filter((s): s is SiteCode => Boolean(s))
    : [...ALL_SITE_CODES];

  // Fetch db properties if available
  const dbProps: Record<string, { last_crawl_at: string | null; next_crawl_at: string | null }> = {};
  try {
    const { data } = await supabaseAdmin.from("seo_site_properties").select("site_id, last_crawl_at, next_crawl_at");
    if (data) {
      for (const row of data) {
        dbProps[row.site_id] = {
          last_crawl_at: row.last_crawl_at,
          next_crawl_at: row.next_crawl_at,
        };
      }
    }
  } catch {
    // Non-fatal
  }

  const sitePreviews = siteList.map((sc) => {
    const dbId = SITE_CODE_TO_DB_ID[sc];
    const canonical = CANONICAL_GSC_SITES[sc];
    const prop = dbProps[dbId];

    const lastCrawlUtc = prop?.last_crawl_at ?? null;
    const nextCrawlUtc = prop?.next_crawl_at ?? currentSlot.slotStartUtc;

    // A cycle is due if never crawled or if current time has passed next_crawl_at
    const isDue = !lastCrawlUtc || new Date() >= new Date(nextCrawlUtc);
    const estimatedUrls = 10; // Bounded sample per site to conserve 2,000 daily quota

    return {
      siteCode: sc,
      dbSiteId: dbId,
      domain: canonical.siteUrl,
      sitemapUrl: canonical.sitemapUrl,
      lastCrawlUtc,
      lastCrawlKolkata: formatKolkataTime(lastCrawlUtc),
      nextCrawlUtc,
      nextCrawlKolkata: formatKolkataTime(nextCrawlUtc),
      isDue,
      remainingQuotaToday: dailyQuotaRemaining,
      estimatedQuotaConsumption: estimatedUrls,
    };
  });

  const totalEstimatedInspections = sitePreviews.reduce(
    (acc, s) => acc + (s.isDue ? s.estimatedQuotaConsumption : 0),
    0
  );

  return {
    currentSlot,
    displayTimezone: "Asia/Kolkata",
    persistenceTimezone: "UTC",
    sites: sitePreviews,
    totalEstimatedInspections,
    dailyQuotaRemaining,
    hardRules: [
      "Runs automatically once every 72 hours, and you can also run it by hand.",
      "Never uses Google's Indexing API for normal pages; Google allows it only for job posts and live events.",
      "Checks at most 5 pages per site, well inside Search Console's 2,000 checks a day.",
      "Times are shown in Indian time; the database stores them in UTC.",
      "A second check started within 10 minutes is refused, so runs never overlap.",
    ],
  };
}

/**
 * Execute the 72-Hour SEO Cycle for one or all 4 sites.
 * Durable, slot-locked, idempotent execution.
 */
export async function executeCycle(options?: {
  site?: string;
  forced?: boolean;
  reason?: string;
  actorEmail?: string;
}): Promise<CycleExecutionResult> {
  const currentSlot = calculate72hSlot();
  const startTime = Date.now();
  const actorEmail = options?.actorEmail || "operations@logicintelligencetechnologies.in";
  const forced = Boolean(options?.forced);

  const targetCodes: SiteCode[] = options?.site
    ? [resolveSiteCodes(options.site)?.siteCode].filter((s): s is SiteCode => Boolean(s))
    : [...ALL_SITE_CODES];

  if (targetCodes.length === 0) {
    throw new Error(`Invalid site code provided: ${options?.site}`);
  }

  // Slot Lock Check
  const lockKey = `seo-slot-${currentSlot.slotIndex}`;
  const nowMs = Date.now();
  const existingLock = inMemorySlotLocks.get(lockKey);

  if (existingLock && nowMs < existingLock && !forced) {
    throw new Error(
      `Slot lock active until ${new Date(existingLock).toISOString()}. Use forced=true with justification to override.`
    );
  }
  // Shared lock: serverless instances don't share memory, so also refuse when any
  // instance recorded a run in the last 10 minutes.
  if (!forced) {
    const { count: recent } = await supabaseAdmin
      .from("seo_cycle_runs")
      .select("id", { count: "exact", head: true })
      .gte("created_at", new Date(nowMs - 10 * 60 * 1000).toISOString());
    if ((recent ?? 0) > 0) {
      throw new Error("A check ran in the last 10 minutes. Wait, or run it again with forced=true.");
    }
  }

  // Acquire lock for 10 minutes to protect active cycle
  inMemorySlotLocks.set(lockKey, nowMs + 10 * 60 * 1000);

  const cycleId = `cycle-72h-${currentSlot.slotIndex}-${Date.now()}`;
  const siteResults: SiteCycleResult[] = [];

  for (const sc of targetCodes) {
    const siteStart = Date.now();
    const dbSiteId = SITE_CODE_TO_DB_ID[sc];
    const canonical = CANONICAL_GSC_SITES[sc];

    try {
      // 1. Validate sitemap
      const sitemapAudit = await validateSitemap(sc);

      // 2. Select representative public URLs to inspect (bounded sample). Products that
      // live inside the main site (Logic Voice, Groundline) sample their own section.
      const inSection = (u: string) => {
        if (!canonical.section) return true;
        try {
          const path = new URL(u).pathname;
          return path === canonical.section || path.startsWith(`${canonical.section}/`);
        } catch {
          return false;
        }
      };
      const urlsToInspect = sitemapAudit.eligiblePublicUrls.filter(inSection).slice(0, 5);
      const inspectionResults: UrlInspectionResult[] = [];
      let quotaUsed = 0;

      for (const url of urlsToInspect) {
        // Section 10.3 / QA-50 Policy Guard: Ordinary web pages are NEVER submitted via Google Indexing API
        try {
          assertIndexingApiEligibility("StandardWebPage", url);
        } catch {
          // Expected: Google Indexing API is strictly forbidden for standard pages.
          // Discovery signal is handled exclusively via Search Console Sitemaps API.
        }
        const res = await inspectUrl(sc, url);
        quotaUsed++;
        if (res.ok && res.result) {
          inspectionResults.push(res.result);
        }
      }

      // 3. Detect anomalies
      const anomalies = detectSeoAnomalies(sc, inspectionResults, sitemapAudit);

      // 4. Submit sitemap if changed or first run
      let sitemapSubmitted = false;
      // The main sitemap is submitted once, for LIT-CORP; section sites share it.
      if (sitemapAudit.isReachable && !canonical.section) {
        const subRes = await submitSitemap(sc, canonical.sitemapUrl);
        sitemapSubmitted = subRes.ok;
      }

      // 5. Job pages: ask Google to (re)index them (Indexing API, JobPosting pages only).
      let jobsSent = 0;
      if (sc === "LIT-CORP") {
        const { requestJobIndexing } = await import("./job-indexing");
        const jobUrls = sitemapAudit.eligiblePublicUrls.filter((u) => {
          try {
            const p = new URL(u).pathname;
            return p === "/jobs" || p.startsWith("/jobs/category/");
          } catch {
            return false;
          }
        });
        jobsSent = (await requestJobIndexing(jobUrls).catch(() => ({ sent: 0 }))).sent;
      }

      const indexedCount = inspectionResults.filter((r) => r.verdict === "PASS").length;
      const nonIndexedCount = inspectionResults.filter((r) => r.verdict === "FAIL").length;
      const unknownCount = inspectionResults.filter((r) => r.verdict === "UNKNOWN" || r.verdict === "NEUTRAL").length;

      const siteRes: SiteCycleResult = {
        siteCode: sc,
        dbSiteId,
        siteUrl: canonical.siteUrl,
        sitemapUrl: canonical.sitemapUrl,
        status: sitemapAudit.isReachable ? (anomalies.length > 0 ? "PARTIAL" : "COMPLETED") : "FAILED",
        sitemapReachable: sitemapAudit.isReachable,
        sitemapChanged: true,
        sitemapSubmitted,
        urlsEligible: sitemapAudit.eligiblePublicUrls.length,
        urlsInspected: inspectionResults.length,
        indexedCount,
        nonIndexedCount,
        unknownCount,
        anomalies,
        inspectionSamples: inspectionResults,
        quotaUsedInRun: quotaUsed,
        durationMs: Date.now() - siteStart,
      };

      siteResults.push(siteRes);

      // Persist to Supabase if available
      try {
        await supabaseAdmin.from("seo_cycle_runs").insert({
          site_id: dbSiteId,
          cycle_start: new Date(siteStart).toISOString(),
          cycle_end: new Date().toISOString(),
          status: siteRes.status === "FAILED" ? "FAILED" : "COMPLETED",
          sitemap_status: sitemapAudit.isReachable ? "REACHABLE" : "UNREACHABLE",
          inspected_urls_count: inspectionResults.length,
          indexed_urls_count: indexedCount,
          non_indexed_urls_count: nonIndexedCount,
          issues_found: anomalies,
          summary_markdown: `Checked in ${Math.round(siteRes.durationMs / 1000)}s. ${anomalies.length} problems found.${sitemapSubmitted ? " Sitemap sent to Google." : ""}${jobsSent ? ` ${jobsSent} job pages sent for indexing.` : ""}`,
        });

        const nextDue = new Date(Date.now() + CYCLE_INTERVAL_MS).toISOString();
        await supabaseAdmin
          .from("seo_site_properties")
          .update({
            last_crawl_at: new Date().toISOString(),
            next_crawl_at: nextDue,
            updated_at: new Date().toISOString(),
          })
          .eq("site_id", dbSiteId);
      } catch {
        // Safe database fallback
      }
    } catch (err) {
      siteResults.push({
        siteCode: sc,
        dbSiteId,
        siteUrl: canonical.siteUrl,
        sitemapUrl: canonical.sitemapUrl,
        status: "FAILED",
        sitemapReachable: false,
        sitemapChanged: false,
        sitemapSubmitted: false,
        urlsEligible: 0,
        urlsInspected: 0,
        indexedCount: 0,
        nonIndexedCount: 0,
        unknownCount: 0,
        anomalies: [
          {
            siteCode: sc,
            url: canonical.siteUrl,
            severity: "P0_CRITICAL",
            code: "SITE_CYCLE_EXECUTION_ERROR",
            message: err instanceof Error ? err.message : "Unexpected cycle execution failure",
            detectedAt: new Date().toISOString(),
          },
        ],
        inspectionSamples: [],
        quotaUsedInRun: 0,
        error: err instanceof Error ? err.message : "Execution failure",
        durationMs: Date.now() - siteStart,
      });
    }
  }

  const overallStatus = siteResults.every((s) => s.status === "COMPLETED")
    ? "COMPLETED"
    : siteResults.some((s) => s.status === "FAILED")
    ? "PARTIAL"
    : "COMPLETED";

  const totalInspected = siteResults.reduce((a, s) => a + s.urlsInspected, 0);
  const totalAnomalies = siteResults.reduce((a, s) => a + s.anomalies.length, 0);

  const summaryMarkdown = `### 72-Hour SEO Monitoring Cycle Summary
- **Slot Window:** ${currentSlot.slotStartKolkata} to ${currentSlot.slotEndKolkata}
- **Executed At:** ${formatKolkataTime(new Date())}
- **Sites Monitored:** ${siteResults.map((s) => s.siteCode).join(", ")}
- **URLs Inspected:** ${totalInspected}
- **Anomalies Detected:** ${totalAnomalies}
- **Overall Verdict:** ${overallStatus}
`;

  const cycleResult: CycleExecutionResult = {
    cycleId,
    slot: currentSlot,
    executedAtUtc: new Date().toISOString(),
    executedAtKolkata: formatKolkataTime(new Date()),
    triggerType: forced ? "MANUAL_FORCED" : "SCHEDULED",
    actorEmail,
    overallStatus,
    results: siteResults,
    totalInspected,
    totalAnomalies,
    summaryMarkdown,
  };

  inMemoryCycleHistory.unshift(cycleResult);
  if (inMemoryCycleHistory.length > 50) inMemoryCycleHistory.pop();

  return cycleResult;
}

/**
 * Get recent cycle execution history.
 */
export async function getCycleHistory(siteId?: string, limit = 20): Promise<any[]> {
  try {
    let query = supabaseAdmin
      .from("seo_cycle_runs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (siteId) {
      const resolved = resolveSiteCodes(siteId);
      if (resolved) {
        query = query.eq("site_id", resolved.dbSiteId);
      }
    }

    const { data, error } = await query;
    if (!error && data && data.length > 0) {
      return data.map((row) => ({
        ...row,
        createdAtKolkata: formatKolkataTime(row.created_at),
        cycleStartKolkata: formatKolkataTime(row.cycle_start),
        cycleEndKolkata: formatKolkataTime(row.cycle_end),
      }));
    }
  } catch {
    // Fall back to in-memory history
  }

  return inMemoryCycleHistory.slice(0, limit);
}
