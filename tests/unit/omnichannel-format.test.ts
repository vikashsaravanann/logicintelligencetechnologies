import { test } from "node:test";
import assert from "node:assert/strict";
import { formatForChannel, channelLeadSignal } from "../../src/lib/omnichannel/format";

const md = "## Our plans\n**Swift** is `fast` & cheap\n- one\n- two\n1. first\nSee [pricing](https://x.in/pricing)";

test("WhatsApp gets *bold* titles, • bullets and plain links", () => {
  assert.equal(formatForChannel(md, "whatsapp"), "*Our plans*\n*Swift* is `fast` & cheap\n• one\n• two\n1. first\nSee pricing: https://x.in/pricing");
});

test("Telegram gets safe HTML with <b> and escaped symbols", () => {
  const out = formatForChannel(md, "telegram");
  assert.match(out, /^<b>Our plans<\/b>\n<b>Swift<\/b> is <code>fast<\/code> &amp; cheap\n• one/);
  assert.match(out, /<a href="https:\/\/x\.in\/pricing">pricing<\/a>/);
  assert.equal(formatForChannel("a <script> b", "telegram"), "a &lt;script&gt; b");
});

test("Instagram uses Unicode bold, since it has no markup", () => {
  const out = formatForChannel("**Hi Asha** 2\n- x", "instagram");
  assert.equal(out, "𝗛𝗶 𝗔𝘀𝗵𝗮 2\n• x");
});

test("an enquiry is raised only for real interest", () => {
  assert.equal(channelLeadSignal(["hi", "hello"]).qualified, false);
  assert.equal(channelLeadSignal(["what is the weather"]).qualified, false);
  const three = channelLeadSignal(["hi", "I need a website for my clinic", "what would it cost?"]);
  assert.equal(three.qualified, true);
  assert.equal(three.topic, "Website / app development");
  const formal = channelLeadSignal([
    "Dear team, we are a Coimbatore startup interested in a partnership and collaboration with Logic Intelligence Technologies on AI products for colleges. Please share details. Regards, Ravi ravi@acme.in",
  ]);
  assert.equal(formal.qualified, true);
  assert.equal(formal.topic, "Partnership / collaboration");
  assert.equal(formal.email, "ravi@acme.in");
});
