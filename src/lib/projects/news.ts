/**
 * What the client and the founder hear about a project. The client: a notice in his workspace and one email. The founder:
 * one message (WhatsApp, else email). Nothing here ever stops the step itself: what cannot be sent is written down.
 */
import * as React from 'react';
import type { ClientEngagement } from '@/lib/engagements/types';
import { sendEmail, type AttachmentRef, type EmailAttachment } from '@/lib/email/send-email';
import { recordFailure } from '@/lib/ops/failure';
import { siteUrl } from '@/lib/payments/checkout';
import { supabaseAdmin } from '@/lib/supabase/admin';
import OperationalNoticeEmail from '../../../emails/operational-notice-email';
import { enterUrl, pageOf, type Place } from './enter';
import { adminProjectPath, projectPath, stepOfKey, type StepKey } from './steps';

export interface News {
  /** What the button opens. */
  step: Place;
  title: string;
  text: string;
  category?: 'action_required' | 'milestone' | 'payment' | 'message';
  /** The same key never goes out twice by email. */
  key: string;
  /** false: another email says the same already. */
  email?: boolean;
  attachments?: EmailAttachment[];
  attachmentRefs?: AttachmentRef[];
}

export async function tellClient(row: ClientEngagement, news: News): Promise<void> {
  const email = row.contact_email?.trim().toLowerCase(), page = pageOf(news.step);
  if (!email) return;
  try {
    const { error } = await supabaseAdmin.from('client_notifications').insert({ client_email: email, engagement_ref: row.engagement_ref, title: news.title, message: news.text, category: news.category ?? 'action_required', action_url: projectPath(row.engagement_ref, page), action_label: 'Open my project' });
    if (error) throw new Error(error.message);
    if (news.email === false) return;
    const sent = await sendEmail({
      to: email, from: 'hello', subject: `${news.title}: ${row.project_title}`, category: 'transactional', eventType: 'client-project-step', templateKey: 'operational-notice-email', idempotencyKey: `project:${row.id}:${news.key}`,
      react: React.createElement(OperationalNoticeEmail, { title: news.title, text: news.text, brandLogo: 'lit', actionUrl: enterUrl(row, news.step), actionLabel: 'Open my project' }),
      attachments: news.attachments, attachmentRefs: news.attachmentRefs,
    });
    if (!sent.success) throw new Error(sent.message);
  } catch (error) {
    await recordFailure('news to a client of a project', error);
  }
}

export async function tellFounder(row: ClientEngagement, title: string, lines: ReadonlyArray<string>, key: string): Promise<void> {
  const { notifyFounder } = await import('@/lib/omnichannel/founder');
  await notifyFounder({ kind: 'order', title, lines: [row.project_title, ...lines.filter(Boolean), '', `${row.contact_name}, ${row.contact_email}${row.contact_phone ? `, ${row.contact_phone}` : ''}`, `${siteUrl()}${adminProjectPath(row.id)}`] }, `project:${row.id}:${key}`);
}
export async function tellStaff(row: ClientEngagement, step: StepKey, title: string, key: string): Promise<void> {
  try {
    const { notifyAssignedStaffForEngagement } = await import('@/lib/staff/notifications');
    await notifyAssignedStaffForEngagement(row.id, { eventType: 'stage.updated', title, summary: stepOfKey(step).title, sourceId: step, actionUrl: `/staff/projects/${row.id}/stages`, idempotencyKey: `project:${row.id}:${key}` });
  } catch (error) {
    await recordFailure('news to the staff of a project', error);
  }
}
/** In the chat where the project came from. Projects without a chat: nothing happens. */
export async function tellChat(row: ClientEngagement, what: 'accepted' | 'signed' | 'paid' | 'milestone', step: StepKey, words = '', paise = 0): Promise<void> {
  const { projectNews } = await import('@/lib/orders/service');
  await projectNews({ engagementId: row.id }, what, paise, words, stepOfKey(step).slug);
}
