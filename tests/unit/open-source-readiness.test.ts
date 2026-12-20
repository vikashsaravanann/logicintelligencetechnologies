import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const ROOT = process.cwd();
const yaml = createRequire(import.meta.url)("js-yaml") as {
  load(source: string): unknown;
};

test("Open-source community, security, and template files exist with clean branding", () => {
  const requiredFiles = [
    "LICENSE",
    "README.md",
    "CONTRIBUTING.md",
    "SECURITY.md",
    "CODE_OF_CONDUCT.md",
    "CHANGELOG.md",
    ".env.example",
    ".gitignore",
    ".github/ISSUE_TEMPLATE/bug_report.yml",
    ".github/ISSUE_TEMPLATE/feature_request.yml",
    ".github/PULL_REQUEST_TEMPLATE.md",
    ".github/dependabot.yml",
  ];
  for (const rel of requiredFiles) {
    assert.equal(existsSync(join(ROOT, rel)), true, `Missing required OSS file: ${rel}`);
  }

  const license = readFileSync(join(ROOT, "LICENSE"), "utf8");
  assert.match(license, /MIT License/);
  assert.match(license, /Logic Intelligence Technologies/);

  const security = readFileSync(join(ROOT, "SECURITY.md"), "utf8");
  assert.match(security, /hello@logicintelligencetechnologies\.in/);
  assert.match(security, /vikash@logicintelligencetechnologies\.in/);

  const readme = readFileSync(join(ROOT, "README.md"), "utf8");
  assert.doesNotMatch(readme, /Private Limited|Pvt\.?\s*Ltd\.?|VoiceShield|vikashsaravanann\/Logic-Intelligence\b/i);
  assert.match(readme, /Logic Swift 1\.0/);
  assert.match(readme, /Logic Core 1\.0/);
  assert.match(readme, /Logic Prism 1\.0/);
  assert.match(readme, /Logic Forge 1\.0/);
  assert.match(readme, /Logic Apex 1\.0/);
  assert.match(readme, /public\/og\/home\.jpg/);
  assert.match(readme, /public\/og\/logic\.jpg/);

  // Verify every local relative markdown/image target in README exists on disk
  const linkMatches = readme.matchAll(/\]\(([^)#?\s]+)\)/g);
  for (const match of linkMatches) {
    const target = match[1];
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    assert.equal(existsSync(join(ROOT, target)), true, `Broken local README link target: ${target}`);
  }
});

test(".gitignore blocks native keystores/secrets and .env.example contains zero real secret values", () => {
  const gitignore = readFileSync(join(ROOT, ".gitignore"), "utf8");
  for (const pat of [
    ".env*",
    "!.env.example",
    "*.jks",
    "*.keystore",
    "*.p12",
    "*.mobileprovision",
    "*.ipa",
    "*.apk",
    "*.aab",
    "apps/logic-mobile/android/app/build/",
    "apps/logic-mobile/ios/App/Pods/",
    "*.pem",
    "*.key",
    "npm-audit.json",
  ]) {
    assert.equal(gitignore.includes(pat), true, `Missing .gitignore rule: ${pat}`);
  }

  const envExample = readFileSync(join(ROOT, ".env.example"), "utf8");
  assert.doesNotMatch(
    envExample,
    /eyJhbGciOi[A-Za-z0-9_-]{20,}|sk_live_|rk_live_|sk-ant-api|gh[pousr]_[A-Za-z0-9]{30,}|re_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|sb_secret_[A-Za-z0-9_-]{20,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  );
  const sensitiveValues = envExample
    .split(/\r?\n/)
    .map((line) => line.match(/^\s*([A-Z][A-Z0-9_]*)=(.*)$/))
    .filter((match): match is RegExpMatchArray => Boolean(match))
    .filter((match) => /(?:KEY|TOKEN|SECRET|PASSWORD|_PASS)$/i.test(match[1]))
    .filter((match) => {
      const value = match[2].trim().replace(/^["']|["']$/g, "");
      return value !== "" && !/^(?:YOUR_|PLACEHOLDER|CHANGE_ME|REPLACE_ME)/i.test(value);
    });
  assert.deepEqual(
    sensitiveValues.map((match) => match[1]),
    [],
    "Sensitive .env.example values must be blank or unmistakable placeholders",
  );
  assert.match(envExample, /NEXT_PUBLIC_SUPABASE_URL=/);
  assert.match(envExample, /CASHFREE_APP_ID=/);
  assert.match(envExample, /UPSTASH_REDIS_REST_URL=/);
  for (const key of [
    "THROUGHPUTS_API_KEY",
    "GROQ_API_KEY",
    "XAI_API_KEY",
    "ELEVENLABS_API_KEY",
    "VAPID_PRIVATE_KEY",
    "EMAIL_CODE_SECRET",
    "RESOURCE_ACCESS_SECRET",
    "AUDIT_HASH_SECRET",
    "OUTBOX_DRAIN_SECRET",
    "LANGFUSE_SECRET_KEY",
    "LOGIC_OAUTH_TOKEN",
    "LIT_OPS_APPROVAL_TOKEN",
    "RECONCILE_INTERVAL_MS",
    "GOOGLE_APPLICATION_CREDENTIALS",
    "VERCEL_API_TOKEN",
    "NEXT_PUBLIC_GROUNDING_LIVE_PREVIEW_ENABLED",
  ]) {
    assert.match(envExample, new RegExp(`^${key}=`, "m"), `Missing documented environment variable: ${key}`);
  }
});

test("GitHub issue forms and Dependabot configuration parse as valid YAML", () => {
  const bugReport = yaml.load(readFileSync(join(ROOT, ".github/ISSUE_TEMPLATE/bug_report.yml"), "utf8")) as {
    name?: unknown;
    body?: unknown[];
  };
  const featureRequest = yaml.load(readFileSync(join(ROOT, ".github/ISSUE_TEMPLATE/feature_request.yml"), "utf8")) as {
    name?: unknown;
    body?: unknown[];
  };
  const dependabot = yaml.load(readFileSync(join(ROOT, ".github/dependabot.yml"), "utf8")) as {
    version?: unknown;
    updates?: Array<{ "package-ecosystem"?: unknown; schedule?: { interval?: unknown } }>;
  };

  assert.equal(bugReport.name, "Bug Report");
  assert.ok(Array.isArray(bugReport.body) && bugReport.body.length > 0);
  assert.equal(featureRequest.name, "Feature Request");
  assert.ok(Array.isArray(featureRequest.body) && featureRequest.body.length > 0);
  assert.equal(dependabot.version, 2);
  assert.deepEqual(
    dependabot.updates?.map((entry) => [entry["package-ecosystem"], entry.schedule?.interval]),
    [
      ["npm", "weekly"],
      ["npm", "weekly"],
      ["github-actions", "weekly"],
    ],
  );
});
