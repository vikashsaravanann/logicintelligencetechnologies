/**
 * Every step of a project reaches the client in the workspace (client_notifications) and by email, and the founder too.
 * Nothing here ever stops the step itself: a message that cannot be sent is logged.
 */
import * as React from 'react';
import { COMPANY } from '@/config/company';
import { sendEmail } from '@/lib/email/send-email';
import { isAdminClientConfigured, supabaseAdmin } from '@/lib/supabase/admin';
import OperationalNoticeEmail from '../../../emails/operational-notice-email';
import { PLAIN_STEP, type ClientEngagement, type StageKey } from './types';

export type StepEvent = 'accepted' | 'created' | 'submitted' | 'unlocked' | 'approved' | 'changes' | 'published' | 'paid' | 'completed';

export interface StepNotice {
  title: string;
  message: string;
  category: 'action_required' | 'milestone' | 'payment';
  /** A path on our own site. */
  actionUrl: string;
  actionLabel: string;
}

type Project = Pick<ClientEngagement, 'engagement_ref' | 'project_title' | 'contact_email' | 'contact_name' | 'company_name' | 'id'>;

const nameOf = (key?: StageKey | null) => (key ? PLAIN_STEP[key] ?? key : '');
const founderAddress = () => process.env.ADMIN_NOTIFICATION_EMAIL || 'hello@logicintelligencetechnologies.in';
const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || COMPANY.websiteUrl).replace(/\/$/, '');

export function stepNotice(event: StepEvent, engagement: Readonly<Project>, stageKey?: StageKey | null, nextStageKey?: StageKey | null, note?: string): StepNotice {
  const project = engagement.project_title;
  const step = nameOf(stageKey);
  const next = nameOf(nextStageKey);
  const opened = next ? ` Next: ${next}.` : '';
  const extra = note?.trim() ? ` Note from our team: ${note.trim()}` : '';
  const texts: Record<StepEvent, [string, string, StepNotice['category']]> = {
    accepted: ['Your project is open', `Thank you for accepting the quotation for "${project}". The next step is the agreement. Sign in with this email address, read it and sign it.`, 'action_required'],
    created: ['Your project is open', `We opened your project "${project}". You can see every step here.`, 'action_required'],
    submitted: [`We received: ${step}`, `Thank you. We look at it and write to you.`, 'milestone'],
    unlocked: [`Open for you: ${step}`, `The next step of your project "${project}" is open: ${step}.`, 'action_required'],
    approved: [`Done: ${step}`, `This step of your project "${project}" is done: ${step}.${opened}${extra}`, 'milestone'],
    changes: [`Please change: ${step}`, `Please look at this step again and send it once more: ${step}.${extra}`, 'action_required'],
    published: [`Ready for you: ${step}`, `There is something new in your project "${project}": ${step}. Please have a look.`, 'action_required'],
    paid: ['Payment received', `Thank you, we have received ${step}.${opened}`, 'payment'],
    completed: ['Your project is complete', `"${project}" is handed over. Support stays open for you here.`, 'milestone'],
  };
  const [title, message, category] = texts[event];
  const open = event === 'unlocked' || event === 'changes' || event === 'accepted' || event === 'published' ? stageKey : nextStageKey;
  return {
    title,
    message,
    category,
    actionUrl: `/engagement/${engagement.engagement_ref}${open ? `/${open}` : ''}`,
    actionLabel: 'Open project',
  };
}

export async function tellWorkspace(engagement: Readonly<Project>, notice: StepNotice): Promise<void> {
  const email = engagement.contact_email?.trim().toLowerCase();
  if (!email || !isAdminClientConfigured()) return;
  try {
    const { error } = await supabaseAdmin.from('client_notifications').insert({
      client_email: email,
      engagement_ref: engagement.engagement_ref,
      title: notice.title,
      message: notice.message,
      category: notice.category,
      action_url: notice.actionUrl,
      action_label: notice.actionLabel,
    });
    if (error) console.error('[announce] workspace notice not saved:', error.message);
  } catch (error) {
    console.error('[announce] workspace notice not saved:', error instanceof Error ? error.message : error);
  }
}

async function mail(to: string, subject: string, title: string, text: string, path: string, label: string, eventType: string, idempotencyKey?: string): Promise<void> {
  try {
    await sendEmail({
      to,
      from: 'hello',
      subject,
      category: 'transactional',
      eventType,
      idempotencyKey,
      templateKey: 'operational-notice-email',
      react: React.createElement(OperationalNoticeEmail, { title, text, brandLogo: 'lit', actionUrl: `${siteUrl()}${path}`, actionLabel: label }),
    });
  } catch (error) {
    console.error('[announce] email not sent:', error instanceof Error ? error.message : error);
  }
}

export async function emailClient(engagement: Readonly<Project>, notice: StepNotice, idempotencyKey?: string): Promise<void> {
  if (!engagement.contact_email) return;
  await mail(engagement.contact_email, `LIT | ${notice.title} (${engagement.engagement_ref})`, notice.title, notice.message, notice.actionUrl, notice.actionLabel, 'client-project-step', idempotencyKey);
}

export async function emailFounder(engagement: Readonly<Project>, notice: StepNotice): Promise<void> {
  await mail(
    founderAddress(),
    `${engagement.company_name}: ${notice.title} (${engagement.engagement_ref})`,
    notice.title,
    `${engagement.contact_name} (${engagement.contact_email}), ${engagement.company_name}. The client was told: ${notice.message}`,
    `/admin/engagements/${engagement.id}`,
    'Open in admin',
    'founder-project-step',
  );
}
