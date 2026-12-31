import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { deploymentStage } from "../src/lib/deployment";

test("Vercel previews are staging, the production deployment is live", () => {
  assert.equal(deploymentStage({ VERCEL_ENV: "preview", NODE_ENV: "production" }), "staging");
  assert.equal(deploymentStage({ VERCEL_ENV: "production", NODE_ENV: "production" }), "live");
  assert.equal(deploymentStage({ NODE_ENV: "development" }), "local");
});

test("a missing or unknown variable counts as live, so the real site is never hidden", () => {
  assert.equal(deploymentStage({}), "live");
  assert.equal(deploymentStage({ NODE_ENV: "production" }), "live");
  assert.equal(deploymentStage({ VERCEL_ENV: "something-new", NODE_ENV: "production" }), "live");
});

test("staging never mails anyone, even when a mail key is present", async () => {
  const { sendEmail } = await import("../src/lib/server/email");
  const before = { stage: process.env.VERCEL_ENV, key: process.env.RESEND_API_KEY };
  process.env.VERCEL_ENV = "preview";
  process.env.RESEND_API_KEY = "re_test_only";
  try {
    const result = await sendEmail({ to: "reader@example.com", subject: "x", html: "x" });
    assert.deepEqual(result, { ok: false, reason: "Email is off on staging" });
  } finally {
    if (before.stage === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = before.stage;
    if (before.key === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = before.key;
  }
});

test("the release workflow waits for the same check names that CI reports", () => {
  const checks = readFileSync(".github/workflows/checks.yml", "utf8");
  const release = readFileSync(".github/workflows/release.yml", "utf8");
  for (const name of ["Types, lint, tests, build", "Database migrations"]) {
    assert.ok(checks.includes(`name: ${name}\n`), `checks.yml has no job called ${name}`);
    assert.ok(release.includes(`"${name}"`), `release.yml does not require ${name}`);
  }
});
