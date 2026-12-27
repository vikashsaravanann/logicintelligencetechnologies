import { sendEmail, EmailAttachment, AttachmentRef } from '@/lib/email/send-email';
import { COMPANY } from '@/config/company';
import { CANONICAL_13_STAGES, ClientEngagement, PLAIN_STEP, StageKey, ORDERED_STAGE_KEYS } from './types';
import { emailClient, emailFounder, stepNotice, tellWorkspace } from './announce';
import { ENTERPRISE_CHECKPOINTS } from '@/data/enterpriseDeploymentChecklist';
import StageSubmissionClientReceiptEmail, { StageDetailItem } from '../../../emails/stage-submission-client-receipt-email';
import StageSubmissionAdminAlertEmail from '../../../emails/stage-submission-admin-alert-email';
import StageApprovedClientEmail from '../../../emails/stage-approved-client-email';

const ADMIN_EMAIL = process.env.ADMIN_NOTIFICATION_EMAIL || 'hello@logicintelligencetechnologies.in';

interface NotifyStageSubmissionInput {
  engagement: ClientEngagement;
  stageKey: StageKey;
  action: string;
  payload: Record<string, any>;
}

interface NotifyStageApprovalInput {
  engagement: ClientEngagement;
  approvedStageKey: StageKey;
  nextStageKey?: StageKey | null;
  adminNotes?: string;
  attachments?: EmailAttachment[];
  attachmentRefs?: AttachmentRef[];
}

/**
 * Builds human-readable details list from stage payload for emails
 */
function extractStageDetails(stageKey: StageKey, payload: Record<string, any>, action?: string): { summary: string; details: StageDetailItem[] } {
  const details: StageDetailItem[] = [];
  let summary = 'Client submitted stage information';

  if (action === 'request_revision') {
    summary = 'Revision requested by client';
    const topic = payload.topic || payload.chapter;
    if (topic) details.push({ label: 'About', value: String(topic) });
    if (payload.details || payload.revisionNotes || payload.notes) {
      details.push({ label: 'Request', value: String(payload.details || payload.revisionNotes || payload.notes) });
    }
    return { summary, details };
  } else if (action === 'ask_question') {
    summary = 'Question / clarification inquiry submitted by client';
    if (payload.questionText || payload.question || payload.notes) {
      details.push({ label: 'Question', value: String(payload.questionText || payload.question || payload.notes) });
    }
    return { summary, details };
  } else if (action === 'decline_proposal' || action === 'decline') {
    summary = 'Declined by client';
    if (payload.notes || payload.reason) {
      details.push({ label: 'Reason', value: String(payload.notes || payload.reason) });
    }
    return { summary, details };
  } else if (action === 'report_payment') {
    summary = 'Payment reported; waiting for confirmation';
    if (payload.utr || payload.transaction_ref) {
      details.push({ label: 'Payment reference', value: String(payload.utr || payload.transaction_ref) });
    }
    return { summary, details };
  }


  switch (stageKey) {
    case 'checklist': {
      const selected = Array.isArray(payload.selectedItems)
        ? payload.selectedItems.map((n: any) => Number(n)).filter((n: number) => !isNaN(n))
        : [];
      const count = selected.length || payload.totalSelected || 0;
      summary = `${count} of 50 enterprise deployment checkpoints selected`;

      details.push({ label: 'Selected Checkpoints Count', value: `${count} of 50` });
      if (payload.submittedByName) {
        details.push({ label: 'Submitted By', value: String(payload.submittedByName) });
      }
      if (payload.notes) {
        details.push({ label: 'Client Notes', value: String(payload.notes) });
      }

      // Add sample of selected checkpoint titles
      if (selected.length > 0) {
        const sampleTitles = selected
          .slice(0, 5)
          .map((num: number) => {
            const cp = ENTERPRISE_CHECKPOINTS.find((c) => c.number === num);
            return cp ? `#${num} ${cp.title}` : `#${num}`;
          })
          .join(', ');
        const extraText = selected.length > 5 ? ` (+${selected.length - 5} more)` : '';
        details.push({ label: 'Sample Checkpoints', value: `${sampleTitles}${extraText}` });
      }
      break;
    }

    case 'discovery': {
      summary = 'Discovery requirements and meeting consultation preferences recorded';
      if (payload.meetingDate) {
        details.push({ label: 'Preferred Meeting Date', value: String(payload.meetingDate) });
      }
      if (payload.meetingTime) {
        details.push({ label: 'Preferred Time Slot', value: String(payload.meetingTime) });
      }
      if (payload.customNote) {
        details.push({ label: 'Scoping Notes', value: String(payload.customNote) });
      }
      if (payload.technicalAnswers?.databasePreference) {
        details.push({ label: 'Database Preference', value: String(payload.technicalAnswers.databasePreference) });
      }
      break;
    }

    case 'proposal': {
      summary = 'Proposal / Commercial terms reviewed';
      if (payload.revisionNotes) {
        details.push({ label: 'Revision Requested', value: String(payload.revisionNotes) });
      } else {
        details.push({ label: 'Decision', value: 'Proposal accepted by client' });
      }
      break;
    }

    case 'acceptance': {
      summary = 'Commercial proposal digitally accepted';
      if (payload.signerName) {
        details.push({ label: 'Signatory Name', value: String(payload.signerName) });
      }
      if (payload.contactEmail) {
        details.push({ label: 'Signatory Email', value: String(payload.contactEmail) });
      }
      if (payload.signerTitle) {
        details.push({ label: 'Designation / Title', value: String(payload.signerTitle) });
      }
      break;
    }

    case 'sow': {
      summary = 'Statement of Work (SOW) / Agreement digitally signed';
      if (payload.signerName) {
        details.push({ label: 'Signatory Name', value: String(payload.signerName) });
      }
      if (payload.contactEmail) {
        details.push({ label: 'Signatory Email', value: String(payload.contactEmail) });
      }
      details.push({ label: 'Terms Assent', value: 'Agreed to Master Services Agreement terms' });
      break;
    }

    case 'initial-invoice':
    case 'final-payment': {
      summary = stageKey === 'initial-invoice' ? 'Initial 50% deposit payment reported' : 'Final 50% settlement payment reported';
      if (payload.utr) {
        details.push({ label: 'Payment reference', value: String(payload.utr) });
      }
      if (payload.amount || payload.reportedAmount) {
        const amt = payload.amount || payload.reportedAmount;
        details.push({ label: 'Amount Reported', value: `₹${amt}` });
      }
      if (payload.legalName) {
        details.push({ label: 'Billing Legal Name', value: String(payload.legalName) });
      }
      if (payload.gstin) {
        details.push({ label: 'Client GSTIN', value: String(payload.gstin) });
      }
      if (payload.paymentProofUrl) {
        details.push({ label: 'Payment Proof', value: String(payload.paymentProofUrl) });
      }
      break;
    }

    case 'onboarding': {
      summary = 'Client onboarding questionnaire & credentials intake completed';
      if (payload.techLeadName) {
        details.push({ label: 'Technical Contact', value: String(payload.techLeadName) });
      }
      if (payload.githubOrgRepo) {
        details.push({ label: 'Repository URL', value: String(payload.githubOrgRepo) });
      }
      if (payload.techStack) {
        details.push({ label: 'Tech Stack', value: String(payload.techStack) });
      }
      break;
    }

    case 'technical-spec': {
      summary = 'Technical Specification Architecture Blueprint approved';
      if (payload.approvedByContact) {
        details.push({ label: 'Approved By', value: String(payload.approvedByContact) });
      }
      if (payload.specVersion) {
        details.push({ label: 'Spec Version', value: String(payload.specVersion) });
      }
      break;
    }

    case 'development': {
      summary = payload.crNumber ? `Change request ${payload.crNumber} received` : 'Update about the development step';
      if (payload.title) {
        details.push({ label: 'Change', value: String(payload.title) });
      }
      if (payload.currentSprint) {
        details.push({ label: 'Sprint', value: String(payload.currentSprint) });
      }
      break;
    }

    case 'delivery-acceptance': {
      summary = payload.acceptanceDecision === 'rejected' ? 'Delivery not accepted: defects reported' : payload.acceptanceDecision === 'conditional' ? 'Delivery accepted with open items' : 'Delivery accepted';
      if (payload.conditionalRemarks) details.push({ label: 'Remarks', value: String(payload.conditionalRemarks) });
      if (payload.signerName) {
        details.push({ label: 'Accepted By', value: String(payload.signerName) });
      }
      if (payload.signerRole) {
        details.push({ label: 'Role', value: String(payload.signerRole) });
      }
      break;
    }

    case 'handover': {
      summary = 'Production handover and IP / accounts transfer confirmed';
      if (payload.signerName) {
        details.push({ label: 'Confirmed By', value: String(payload.signerName) });
      }
      details.push({ label: 'Handover Status', value: 'Repository & infrastructure access accepted' });
      break;
    }

    case 'support': {
      summary = 'Support SLA ticket or inquiry submitted';
      if (payload.subject) {
        details.push({ label: 'Ticket Title', value: String(payload.subject) });
      }
      if (payload.severity) {
        details.push({ label: 'Severity', value: String(payload.severity) });
      }
      if (payload.description) {
        details.push({ label: 'Description', value: String(payload.description) });
      }
      break;
    }

    default:
      summary = `Information submitted for ${stageKey}`;
  }

  return { summary, details };
}

/**
 * Dispatches dual email notifications when a client submits any stage:
 * 1. Email to the Client (receipt of submission)
 * 2. Email to the Admin (alert with direct console review link)
 */
export async function notifyStageSubmitted(input: NotifyStageSubmissionInput): Promise<{ clientEmailed: boolean; adminEmailed: boolean }> {
  const { engagement, stageKey, payload } = input;

  try {
    if (engagement?.id) {
      const { notifyAssignedStaffForEngagement } = await import('@/lib/staff/notifications');
      await notifyAssignedStaffForEngagement(engagement.id, {
        eventType: 'stage.updated',
        title: 'Client stage activity',
        summary: String(stageKey),
        sourceId: String(stageKey),
        actionUrl: `/staff/projects/${engagement.id}/stages`,
        idempotencyKey: `stage:submit:${engagement.id}:${stageKey}:${Math.floor(Date.now() / 60000)}`,
      });
    }
  } catch (e) {
    console.warn('[stage-notifications] staff notify failed', e);
  }

  if (stageKey === 'sow' && engagement?.id) {
    const { projectNews } = await import('@/lib/orders/service');
    await projectNews({ engagementId: engagement.id }, 'signed');
  }

  const stageDef = CANONICAL_13_STAGES[stageKey];
  if (!stageDef) return { clientEmailed: false, adminEmailed: false };

  const notice = stepNotice('submitted', engagement, stageKey);
  const asked = input.action === 'ask_question' || input.action === 'request_revision';
  await tellWorkspace(engagement, asked ? { ...notice, title: 'We received your message', message: `Your message about "${stageDef.shortTitle}" reached us. We will write to you.` } : notice);

  const currentIndex = ORDERED_STAGE_KEYS.indexOf(stageKey);
  const nextKey = currentIndex >= 0 && currentIndex < ORDERED_STAGE_KEYS.length - 1 ? ORDERED_STAGE_KEYS[currentIndex + 1] : null;
  const nextDef = nextKey ? CANONICAL_13_STAGES[nextKey] : null;

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || COMPANY.websiteUrl).replace(/\/$/, '');
  const portalUrl = `${siteUrl}/engagement/${engagement.engagement_ref}/${stageKey}`;
  const adminPortalUrl = `${siteUrl}/admin/engagements/${engagement.id}`;

  const { summary, details } = extractStageDetails(stageKey, payload, input.action);

  let clientEmailed = false;
  let adminEmailed = false;

  // For the client, and for the founder.
  const [forClient, forFounder] =
    input.action === 'request_revision' ? ['We have received your wish for a change', 'asks for a change']
    : input.action === 'ask_question' ? ['We have received your question', 'has a question']
    : input.action === 'decline_proposal' ? ['You have declined the proposal', 'has declined the proposal']
    : input.action === 'report_payment' ? ['We check your payment', 'reports a payment, please check it']
    : ['We have received it', 'has sent something'];

  const isAdvancing = input.action !== 'request_revision' && input.action !== 'ask_question' && input.action !== 'decline_proposal' && input.action !== 'submit_rfc' && input.action !== 'submit_ticket';
  const nextStageTitle = isAdvancing && nextKey ? PLAIN_STEP[nextKey] : undefined;

  // 1. Email to Client
  if (engagement.contact_email) {
    try {
      const res = await sendEmail({
        to: engagement.contact_email,
        from: 'hello',
        subject: `${forClient}: ${PLAIN_STEP[stageKey]} (${engagement.engagement_ref})`,
        category: 'transactional',
        eventType: 'client-stage-submission',
        templateKey: 'stage-submission-client-receipt-email',
        react: StageSubmissionClientReceiptEmail({
          recipientName: engagement.contact_name,
          companyName: engagement.company_name,
          engagementRef: engagement.engagement_ref,
          stageOrdinal: stageDef.ordinal,
          stageTitle: PLAIN_STEP[stageKey],
          submittedSummary: summary,
          detailsList: details,
          portalUrl,
          nextStageTitle,
        }),
      });
      clientEmailed = res.success;
    } catch (err) {
      console.warn('[notifyStageSubmitted] Failed to send client receipt email:', err);
    }
  }

  // 2. Email to Admin
  try {
    const adminRes = await sendEmail({
      to: ADMIN_EMAIL,
      from: 'hello',
      subject: `${engagement.company_name} ${forFounder}: ${PLAIN_STEP[stageKey]} (${engagement.engagement_ref})`,
      category: 'transactional',
      eventType: 'admin-stage-submission-alert',
      templateKey: 'stage-submission-admin-alert-email',
      react: StageSubmissionAdminAlertEmail({
        companyName: engagement.company_name,
        contactName: engagement.contact_name,
        contactEmail: engagement.contact_email,
        engagementRef: engagement.engagement_ref,
        stageOrdinal: stageDef.ordinal,
        stageTitle: stageDef.title,
        submittedSummary: summary,
        detailsList: details,
        adminPortalUrl,
      }),
    });
    adminEmailed = adminRes.success;
  } catch (err) {
    console.warn('[notifyStageSubmitted] Failed to send admin alert email:', err);
  }

  return { clientEmailed, adminEmailed };
}

/**
 * Dispatches an email to the client when an Admin approves/verifies a stage,
 * informing them that Stage X was approved and Stage X+1 has unlocked!
 * Never invents Stage 14 (MAIL03).
 */
export async function notifyStageApproved(input: NotifyStageApprovalInput): Promise<{ ok: boolean }> {
  const { engagement, approvedStageKey, nextStageKey, adminNotes } = input;

  try {
    if (engagement?.id) {
      const { notifyAssignedStaffForEngagement } = await import('@/lib/staff/notifications');
      await notifyAssignedStaffForEngagement(engagement.id, {
        eventType: 'stage.updated',
        title: 'Stage approved',
        summary: String(approvedStageKey),
        sourceId: String(approvedStageKey),
        actionUrl: `/staff/projects/${engagement.id}/stages`,
        idempotencyKey: `stage:approve:${engagement.id}:${approvedStageKey}`,
      });
    }
  } catch (e) {
    console.warn('[stage-notifications] staff approve notify failed', e);
  }
  const approvedDef = CANONICAL_13_STAGES[approvedStageKey];
  if (!approvedDef || !engagement.contact_email) return { ok: false };

  const paid = approvedStageKey === 'initial-invoice' || approvedStageKey === 'final-payment';
  const notice = stepNotice(approvedStageKey === 'handover' ? 'completed' : paid ? 'paid' : 'approved', engagement, approvedStageKey, nextStageKey, paid ? undefined : adminNotes);
  await tellWorkspace(engagement, notice);
  await emailFounder(engagement, notice);

  const isFinalStage = approvedDef.ordinal === 13;
  let nextKey: StageKey | null = null;
  let nextDef = null;

  if (!isFinalStage && nextStageKey !== null) {
    if (nextStageKey !== undefined) {
      nextKey = nextStageKey;
    } else {
      const currentIndex = ORDERED_STAGE_KEYS.indexOf(approvedStageKey);
      if (currentIndex >= 0 && currentIndex < ORDERED_STAGE_KEYS.length - 1) {
        nextKey = ORDERED_STAGE_KEYS[currentIndex + 1];
      }
    }
    nextDef = nextKey ? CANONICAL_13_STAGES[nextKey] : null;
  }

  // A project from the chat hears there that its next step is ready. A payment has its own message.
  // After the signature the chat has its message with the way to the first payment already ("signed").
  if (nextDef && !paid && approvedStageKey !== 'sow' && engagement.id) {
    const { projectNews } = await import('@/lib/orders/service');
    await projectNews({ engagementId: engagement.id }, 'milestone', 0, PLAIN_STEP[nextKey!]);
  }

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || COMPANY.websiteUrl).replace(/\/$/, '');
  const nextStageUrl = nextKey
    ? `${siteUrl}/engagement/${engagement.engagement_ref}/${nextKey}`
    : `${siteUrl}/engagement/${engagement.engagement_ref}`;

  const subject = isFinalStage
    ? `Your project is complete (${engagement.engagement_ref})`
    : nextDef
      ? `Done: ${PLAIN_STEP[approvedStageKey]}. Next: ${PLAIN_STEP[nextKey!]} (${engagement.engagement_ref})`
      : `Done: ${PLAIN_STEP[approvedStageKey]} (${engagement.engagement_ref})`;


  try {
    const res = await sendEmail({
      to: engagement.contact_email,
      from: 'hello',
      subject,
      category: 'transactional',
      eventType: 'client-stage-approved',
      templateKey: 'stage-approved-client-email',
      react: StageApprovedClientEmail({
        recipientName: engagement.contact_name,
        companyName: engagement.company_name,
        engagementRef: engagement.engagement_ref,
        approvedStageOrdinal: approvedDef.ordinal,
        approvedStageTitle: PLAIN_STEP[approvedStageKey],
        nextStageOrdinal: nextDef ? nextDef.ordinal : null,
        nextStageTitle: nextKey ? PLAIN_STEP[nextKey] : PLAIN_STEP.support,
        nextStageUrl,
        adminNotes,
      }),
      attachments: input.attachments,
      attachmentRefs: input.attachmentRefs,
    });
    return { ok: res.success };
  } catch (err) {
    console.warn('[notifyStageApproved] Failed to send approval email:', err);
    return { ok: false };
  }
}

/** A step was opened or has something new for the client, or the team asks him to change it. */
export async function notifyStageChanged(engagement: ClientEngagement, stageKey: StageKey, change: 'unlocked' | 'changes' | 'published', note?: string): Promise<void> {
  const notice = stepNotice(change, engagement, stageKey, null, note);
  await tellWorkspace(engagement, notice);
  await emailClient(engagement, notice);
  await emailFounder(engagement, notice);
}

/** A new project. The client's email is the invitation, which is sent separately. */
export async function notifyEngagementCreated(engagement: ClientEngagement): Promise<void> {
  const notice = stepNotice('created', engagement);
  await tellWorkspace(engagement, notice);
  await emailFounder(engagement, notice);
}
