import assert from "node:assert/strict";
import { test } from "node:test";
import { composeText, safeLink, sanitizeComposeHtml } from "../../src/lib/email/compose-html";
import { checkFiles, checkRecipients, checkSendAt, composeOutcome, splitAddresses } from "../../src/lib/email/compose-shared";

const clean = (html: string) => sanitizeComposeHtml(html);

test("what the editor writes stays", () => {
  assert.equal(
    clean('<div><b>Bold</b> <i>it</i> <u>un</u></div><ul><li>one</li></ul><ol><li>two</li></ol><h2>Head</h2><a href="https://example.org/a?b=1&amp;c=2">link</a>'),
    '<p><strong>Bold</strong> <em>it</em> <u>un</u></p><ul><li>one</li></ul><ol><li>two</li></ol><h2>Head</h2><a href="https://example.org/a?b=1&amp;c=2">link</a>',
  );
  assert.equal(clean('<a href="mailto:a@b.in">m</a>'), '<a href="mailto:a@b.in">m</a>');
  // An address that the browser wrote into a list block leaves no empty paragraph behind.
  assert.equal(clean("<div><ul><li><div>x</div></li></ul></div>"), "<ul><li>x</li></ul>");
  assert.equal(clean("<li>alone</li>"), "<ul><li>alone</li></ul>");
});

test("scripts, styles, frames and their content are removed", () => {
  for (const bad of ["<script>alert(1)</script>", "<style>p{}</style>", "<iframe src=//x>inside</iframe>", "<svg><script>alert(1)</script></svg>", "<SCRIPT >alert(1)</SCRIPT >", "<script>never closed", "<!-- <b> -->", '<meta http-equiv="refresh">', '<object data="x">o</object>']) {
    assert.equal(clean(`a${bad}`), "a", bad);
  }
});

test("no attribute survives except a safe link address", () => {
  assert.equal(clean('<p style="color:red" class="x" onclick="alert(1)">t</p>'), "<p>t</p>");
  assert.equal(clean('<b onmouseover=alert(1) data-x=">">t</b>'), "<strong>t</strong>");
  assert.equal(clean('<img src=x onerror=alert(1)>t'), "t");
  assert.equal(clean('<a href="https://ok.in" onclick="x()" style="a:b" target="_top">t</a>'), '<a href="https://ok.in/">t</a>');
});

test("only http, https and mailto links", () => {
  for (const href of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "java\tscript:alert(1)", "java&#x09;script:alert(1)", "&#106;avascript:alert(1)", "javascript&colon;alert(1)", "data:text/html,x", "vbscript:x", "file:///etc", "//x.in", "/admin", "https:alert(1)", " \u0001javascript:x"]) {
    const out = clean(`<a href="${href}">t</a>`);
    assert.equal(out, "t", href);
  }
  assert.equal(safeLink("mailto:"), null);
  assert.equal(clean('<a title="href=javascript:1" href=\'https://a.in/"><script>\'>t</a>').includes("<script"), false);
});

test("broken markup never opens a tag that was not written", () => {
  for (const bad of ["<<script>script>alert(1)", "<scr<b>ipt>x", '<a href="x', "<img/src=x/onerror=y>", "&lt;script&gt;x&lt;/script&gt;", "</p></ul>x", "<p><ul><p><li></b></i>x", "<div ".repeat(50) + "x"]) {
    const out = clean(bad);
    for (const [, tag] of out.matchAll(/<\/?([a-z0-9]+)/g)) assert.match(tag, /^(p|br|strong|em|u|ul|ol|li|a|h2)$/, `${bad} -> ${out}`);
    assert.doesNotMatch(out, /on\w+=|javascript:/i);
  }
  assert.equal(clean("2 < 3 & 4 > 1"), "2 &lt; 3 &amp; 4 &gt; 1");
  assert.equal(clean(clean("a &amp; <b>c</b>")), clean("a &amp; <b>c</b>"));
});

test("empty lines do not pile up, and empty means empty", () => {
  assert.equal(clean("<div><br></div><div>a</div><div><br></div><div><br></div><div><br></div><div>b</div><div><br></div>"), "<p>a</p><p><br /></p><p>b</p>");
  assert.equal(composeText(clean("<div><br></div><p>&nbsp;</p><b></b>")), "");
  assert.equal(composeText(clean("<p>Hi</p><ul><li>there</li></ul>")), "Hi there");
});

test("addresses are split, checked and not doubled", () => {
  assert.deepEqual(splitAddresses("A@x.in, Ravi <b@y.in>; c@z.in a@x.in"), ["a@x.in", "b@y.in", "c@z.in"]);
  assert.deepEqual(checkRecipients({ to: ["a@x.in"], cc: ["A@x.in", "b@x.in"], bcc: ["b@x.in", "c@x.in"] }), { ok: true, to: ["a@x.in"], cc: ["b@x.in"], bcc: ["c@x.in"] });
  assert.equal(checkRecipients({ to: [], cc: [], bcc: ["a@x.in"] }).ok, false);
  for (const bad of ["x", "a@x.in\r\nBcc: z@z.in", "a@example.com"]) assert.equal(checkRecipients({ to: [bad], cc: [], bcc: [] }).ok, false, bad);
});

test("files and times have limits", () => {
  const mb = 1024 * 1024;
  assert.equal(checkFiles([{ name: "a.pdf", size: mb }]), null);
  assert.match(checkFiles([{ name: "a.exe", size: 1 }])!, /PDF/);
  assert.match(checkFiles([{ name: "a.pdf", size: 3 * mb }])!, /2 MB/);
  assert.match(checkFiles([1, 2, 3].map((n) => ({ name: `${n}.pdf`, size: 2 * mb })))!, /4 MB/);
  const now = Date.parse("2026-12-27T10:00:00Z");
  assert.equal(checkSendAt("2026-12-27T16:00:00+05:30", now), null);
  for (const bad of ["", "2026-12-27T15:31:00+05:30", "2027-03-01T10:00:00+05:30"]) assert.ok(checkSendAt(bad, now), bad);
});

test("the message after sending never claims more than happened", () => {
  const say = (result: Parameters<typeof composeOutcome>[0], files = false) => composeOutcome(result, "a@x.in", files);
  assert.equal(say({ success: true, status: "sent", message: "" }).message, "Sent to a@x.in.");
  assert.match(say({ success: true, status: "queued", message: "" }).message, /On its way/);
  assert.match(say({ success: true, status: "queued", skipped: true, message: "" }).message, /not sent a second time/);
  assert.equal(say({ success: true, status: "simulated", skipped: true, message: "" }).done, false);
  const failed = say({ success: false, status: "failed", message: "Refused" });
  assert.deepEqual([failed.done, failed.newKey], [false, true]);
  // The outbox tries it again: the draft goes, so that it is not sent twice.
  assert.equal(say({ success: false, status: "retrying", message: "" }).done, true);
  // With files nothing tries again, so the draft stays.
  assert.equal(say({ success: false, status: "retrying", message: "" }, true).done, false);
});
