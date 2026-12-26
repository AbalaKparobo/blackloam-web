import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, test } from "node:test";
import { repoRoot, webRoot } from "../tools/paths.mjs";
import { publishReport } from "./sandbox.mjs";

describe("check:published", () => {
  let root;
  const git = (...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: root, stdio: "ignore" });
  const check = () => new Promise((done) =>
    execFile("node", [join(webRoot, "tools/check-published.mjs")], { cwd: root }, (error, out, err) => done({ ok: !error, output: out + err })));
  after(() => root && rmSync(root, { recursive: true, force: true }));

  test("a published report can only change with a new correction", async () => {
    root = mkdtempSync(join(tmpdir(), "blackloam-git-"));
    const path = join(root, "apps/web/src/content/reports/001.md");
    mkdirSync(dirname(path), { recursive: true });
    const published = publishReport(readFileSync(join(repoRoot, "apps/web/src/content/reports/001.md"), "utf8"));
    writeFileSync(path, published);
    git("init", "-q");
    git("add", "-A");
    git("commit", "-qm", "publish");

    const skipped = await check();
    assert.equal(skipped.ok, true);
    assert.match(skipped.output, /Skipped/);

    git("update-ref", "refs/remotes/origin/main", "HEAD");
    assert.equal((await check()).ok, true, "unchanged");

    const edited = published.replace("amount: 1000", "amount: 2000");
    writeFileSync(path, edited);
    const silent = await check();
    assert.equal(silent.ok, false);
    assert.match(silent.output, /reports\/001\.md: .*without a correction/);

    const correction = 'corrections:\n  - { date: "2026-12-26", what: Pepper, was: "1", now: "2", why: Missed a receipt }';
    const corrected = edited.replace("corrections: []", correction);
    writeFileSync(path, corrected);
    assert.equal((await check()).ok, true, "changed with a correction");

    git("commit", "-qam", "correct");
    git("update-ref", "refs/remotes/origin/main", "HEAD");
    writeFileSync(path, corrected.replace("Missed a receipt", "Other").replace("amount: 2000", "amount: 3000"));
    assert.match((await check()).output, /earlier correction was changed or removed/);
    writeFileSync(path, published.replace("status: published", "status: draft"));
    assert.equal((await check()).ok, false, "can't go back to draft");
    rmSync(path);
    assert.match((await check()).output, /deleted/);
  });
});
