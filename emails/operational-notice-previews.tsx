import * as React from "react";
import OperationalNoticeEmail from "./operational-notice-email";
import type { EmailDesign } from "./components/email-design";

// Fictional review data. Sending flows supply their own original subjects and text.
const notices: Array<{ key: string; name: string; title?: string; text: string; design: EmailDesign }> = [
  { key: "maintenance-order-registered", name: "Maintenance Order Registered", text: "Maintenance order LIT-DEMO-002 registered for Base Care. Review the order in your existing workspace.", design: "maintenance" },
  { key: "subscription-activated", name: "Maintenance Subscription Activated", text: "Base Care has been activated for order LIT-DEMO-002. Your subscription details are available in the project workspace.", design: "maintenance" },
  { key: "proposal-approved-notification", name: "Proposal Acceptance Notification", text: 'Proposal accepted: LIT-DEMO-005\nReference: LIT-DEMO-005\nSigner: Demonstration Client', design: "notification" },
];

export const OPERATIONAL_NOTICE_PREVIEWS = notices.map(notice => ({
  key: notice.key,
  name: notice.name,
  category: "transactional" as const,
  description: "Redesigned operational outbox notification. Fictional review data; existing sending content is preserved.",
  defaultSender: "no-reply@logicintelligencetechnologies.in",
  replyTo: "support@logicintelligencetechnologies.in",
  subject: notice.title ?? notice.name,
  getElement: () => <OperationalNoticeEmail title={notice.title ?? notice.name} text={notice.text} design={notice.design} />,
}));
