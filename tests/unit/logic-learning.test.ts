import assert from "node:assert/strict";
import test from "node:test";
import { redactPersonalData, pairExamples, isUsable, TEACHER_TOPICS } from "../../src/lib/logic/learning/pure";

test("personal data is removed before anything is stored for training", () => {
  const raw = "Mail me at ravi.k@gmail.com or call +91 98765 43210 / 9876543210. PAN ABCDE1234F, Aadhaar 1234 5678 9012, card 4111 1111 1111 1111, UPI ravi@okaxis, IFSC SBIN0001234, key lsi_live_abcDEF1234567890xyz.";
  const out = redactPersonalData(raw);
  for (const leak of ["ravi.k@gmail.com", "98765 43210", "9876543210", "ABCDE1234F", "1234 5678 9012", "4111 1111 1111 1111", "ravi@okaxis", "lsi_live_abcDEF"]) {
    assert.ok(!out.includes(leak), `leaked ${leak}: ${out}`);
  }
  assert.match(out, /\[email\]/);
  assert.match(out, /\[phone\]/);
  assert.match(out, /SBIN0001234/); // bank branch codes are public, not personal
  assert.equal(redactPersonalData("Logic Voice starts from ₹25,000"), "Logic Voice starts from ₹25,000");
});

test("chats become question → answer pairs; rejected replies and short noise are skipped", () => {
  const rows = [
    { id: "u1", conversation_id: "c", role: "user", content: "How much is a business website?", feedback: null, created_at: "2026-12-20T10:00:00Z" },
    { id: "a1", conversation_id: "c", role: "assistant", content: "A Business Website at LIT starts from ₹25,000 and includes 5 pages.", feedback: 1, created_at: "2026-12-20T10:00:05Z", model: "Logic Core 1.0" },
    { id: "u2", conversation_id: "c", role: "user", content: "and an app?", feedback: null, created_at: "2026-12-20T10:01:00Z", model: "Logic Core 1.0" },
    { id: "a2", conversation_id: "c", role: "assistant", content: "Wrong answer that the user disliked and rated down.", feedback: -1, created_at: "2026-12-20T10:01:05Z", model: "Logic Core 1.0" },
    { id: "u3", conversation_id: "c", role: "user", content: "ok", feedback: null, created_at: "2026-12-20T10:02:00Z", model: "Logic Core 1.0" },
    { id: "a3", conversation_id: "c", role: "assistant", content: "Glad to help!", feedback: null, created_at: "2026-12-20T10:02:05Z", model: "Logic Core 1.0" },
  ] as const;
  const pairs = pairExamples(rows);
  assert.equal(pairs.length, 1);
  assert.equal(pairs[0].messageId, "a1");
  assert.equal(pairs[0].quality, 2); // thumbs-up
  assert.match(pairs[0].question, /business website/);
});

test("usable examples need real content on both sides", () => {
  assert.equal(isUsable("hi", "Hello! How can I help?"), false);
  assert.equal(isUsable("What does Groundline do?", "Sorry, I could not answer that just now."), false);
  assert.equal(isUsable("What does Groundline do?", "Groundline is LIT's product for field teams with live tracking."), true);
});

test("teacher topics cover LIT's services and core AI concepts", () => {
  assert.ok(TEACHER_TOPICS.length >= 40);
  assert.ok(TEACHER_TOPICS.some((t) => /backpropagation/i.test(t)));
});

test("teacher topics include Tamil script and Tanglish questions", () => {
  assert.ok(TEACHER_TOPICS.some((t) => /[\u0B80-\u0BFF]/.test(t)));
  assert.ok(TEACHER_TOPICS.some((t) => /\bevlo\b|\bpanna\b/.test(t)));
  assert.equal(new Set(TEACHER_TOPICS).size, TEACHER_TOPICS.length);
});

test("training text never keeps a person's name", async () => {
  const { redactPersonalData } = await import("../../src/lib/logic/learning/pure");
  assert.equal(redactPersonalData("Hello Vikash Saravanan! It looks like no file is attached."), "Hello! It looks like no file is attached.");
  assert.equal(redactPersonalData("Hi Asha, here you go."), "Hi, here you go.");
  assert.equal(redactPersonalData("Thanks, my name is Ravi Kumar and I need a site", ["Ravi Kumar"]), "Thanks, my name is [name] and I need a site");
  // Product names in greetings are not people.
  assert.match(redactPersonalData("Hello! Logic Voice answers calls."), /Logic Voice/);
});

test("a downvoted reply becomes a correction task for the teacher", async () => {
  const { correctionInstruction } = await import("../../src/lib/logic/learning/pure");
  const t = correctionInstruction("Logic Voice costs ₹999 and is free to try.");
  assert.match(t, /rated .* as wrong or unhelpful/);
  assert.match(t, /Logic Voice costs ₹999/);
  assert.ok(t.length < 3000);
  // Very long bad answers are trimmed.
  assert.ok(correctionInstruction("x".repeat(20000)).length < 3000);
});

test("only replies served by Logic's own models become training data", async () => {
  const { isTrainableReply, pairExamples } = await import("../../src/lib/logic/learning/pure");
  assert.equal(isTrainableReply("Logic Core 1.0"), true);
  assert.equal(isTrainableReply("Logic Swift 1.0"), true);
  // A user's own key (Claude, ChatGPT, Gemini): their terms forbid training on outputs.
  assert.equal(isTrainableReply("claude-opus-5-5"), false);
  assert.equal(isTrainableReply("gpt-4o"), false);
  assert.equal(isTrainableReply("gemini-2.5-pro"), false);
  assert.equal(isTrainableReply(null), false);
  const rows = [
    { id: "q1", conversation_id: "c", role: "user", content: "What does LIT build for small shops?", feedback: null, created_at: "1", model: null },
    { id: "a1", conversation_id: "c", role: "assistant", content: "LIT builds websites, apps and AI agents for small shops in Tamil Nadu.", feedback: null, created_at: "2", model: "claude-opus-5-5" },
  ];
  assert.equal(pairExamples(rows).length, 0);
  assert.equal(pairExamples([rows[0], { ...rows[1], model: "Logic Core 1.0" }]).length, 1);
});

test("the skill curriculum is taught unit by unit after the LIT topics", async () => {
  const { SKILL_CURRICULUM, TEACHER_TOPICS } = await import("../../src/lib/logic/learning/pure");
  assert.deepEqual(SKILL_CURRICULUM.map((u) => u.unit).slice(0, 3), ["Neurons and deep learning", "History of machine learning", "Places"]);
  const all = SKILL_CURRICULUM.flatMap((u) => u.questions);
  assert.equal(new Set(all).size, all.length, "no duplicate questions");
  // Units appear in order and contiguously at the end of the topic list.
  assert.deepEqual(TEACHER_TOPICS.slice(-all.length), all);
  for (const q of all) assert.ok(q.length >= 10 && q.length <= 600);
});

test("a lesson answers the question in its own language, and general lessons are not advertisements", async () => {
  const { isGoodLesson, lessonLanguage, teacherInstruction } = await import("../../src/lib/logic/learning/pure");
  const english = "What is Chettinad cuisine known for?", tamil = "தமிழ்நாட்டின் பாரம்பரிய இனிப்பு வகைகள் என்ன?", tanglish = "Coimbatore la famous food enna? Konjam list pannunga.";
  assert.deepEqual([english, tamil, tanglish].map(lessonLanguage), ["English", "Tamil", "Tanglish"]);
  const good = "It is known for freshly ground spices, black pepper and star anise.";
  assert.equal(isGoodLesson(english, good), true);
  assert.equal(isGoodLesson(english, "I’m sorry, but I don’t have information on that topic."), false);
  assert.equal(isGoodLesson(tamil, "மன்னிக்கவும், சென்னையின் சுற்றுலா இடங்கள் பற்றிய தகவல் எங்களிடம் இல்லை."), false);
  assert.equal(isGoodLesson(tamil, good), false, "Tamil question, English answer");
  assert.equal(isGoodLesson(tanglish, "கோயம்புத்தூரில் பல உணவுகள் பிரபலமானவை, அவற்றில் சில இங்கே உள்ளன."), false, "Tanglish question, Tamil letters");
  assert.equal(isGoodLesson(tanglish, "Coimbatore la arisi paruppu sadam, kaalaan, elaneer paayasam romba famous."), true);
  assert.equal(isGoodLesson(english, `${good} 그대로`), false, "a slip into another language");
  assert.ok(!teacherInstruction(english, () => "Prices: ₹25,000").includes("₹25,000"));
  assert.ok(teacherInstruction("What can Logic Super Intelligence do?", () => "Prices: ₹25,000").includes("₹25,000"));
});
