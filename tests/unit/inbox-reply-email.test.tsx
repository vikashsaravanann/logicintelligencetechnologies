import { test } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { render } from "@react-email/components";
import InboxReplyEmail from "../../emails/inbox-reply-email";

test("customer email replies show bold headings and lists, never the admin chrome", async () => {
  const reply = "Dear Dharani,\n\n**Thank you for your application**\n\nWe have received your profile for the **Full Stack Developer (Python)** role.\n\n**What happens next**\n- Our hiring team reviews it within **24–48 hours**.\n- We will email you the next steps.\n\nWarm regards,\nLogic Super Intelligence";
  const html = await render(<InboxReplyEmail reply={reply} subject="Application For Software Developer" />);
  assert.match(html, /<strong[^>]*>Thank you for your application<\/strong>/);
  assert.match(html, /<strong[^>]*>24–48 hours<\/strong>/);
  assert.match(html, /<li[^>]*>[\s\S]*Our hiring team reviews it/);
  assert.ok(!html.includes("**"), "no raw Markdown markers");
  assert.ok(!/COMMAND CENTER|Administration Desk|OFFICIAL NOTICE|\/admin/i.test(html), "no admin chrome in a customer email");
});

test("reply paragraphs and lists are never nested inside another paragraph", async () => {
  const html = await render(<InboxReplyEmail reply={"Hello\n\n- a\n- b"} />);
  assert.ok(!/<p[^>]*>(?:(?!<\/p>)[\s\S])*<(?:p|ul|ol)[\s>]/.test(html), "nested block inside <p>");
});
