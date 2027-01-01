import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogSource, isCatalogTool, swapTool } from "./catalog.ts";

test("카탈로그에 있는 도구는 true (BR-026)", () => {
  assert.equal(isCatalogTool("superpowers"), true);
});

test("카탈로그에 없는 도구는 false — 개인 제작 스킬 (BR-026)", () => {
  assert.equal(isCatalogTool("commit-push"), false);
});

test("빈 문자열·공백은 false", () => {
  assert.equal(isCatalogTool(""), false);
  assert.equal(isCatalogTool("   "), false);
});

test("catalogSource — 카탈로그 도구는 source, 아니면 undefined (BR-027)", () => {
  assert.match(catalogSource(" Aider ") ?? "", /^https:\/\/github\.com\//);
  assert.equal(catalogSource("commit-push"), undefined);
});

// 도구 교체 (2027-01-01) — 메모·설명은 빌더가 유지하고, 도구에 딸린 값만 새 도구 기준으로 정리
test("카탈로그 도구로 교체하면 링크·custom을 버린다 (BR-027, ERR-BLDR-008)", () => {
  const prev = { name: "my-review-skill", category: "skill" as const, url: "https://github.com/me/x", custom: true };
  assert.deepEqual(swapTool(prev, { name: "superpowers", category: "plugin" }), { name: "superpowers", category: "plugin" });
});

test("직접 입력 skill로 고치면 링크·custom을 유지한다", () => {
  const prev = { name: "my-review-skil", category: "skill" as const, url: "https://github.com/me/x", custom: true };
  assert.deepEqual(swapTool(prev, { name: "my-review-skill", category: "skill" }), { name: "my-review-skill", category: "skill", url: "https://github.com/me/x", custom: true });
});

test("직접 입력 language로 바꾸면 custom만 버린다 (BR-026)", () => {
  const prev = { name: "my-review-skill", category: "skill" as const, url: "https://github.com/me/x", custom: true };
  assert.deepEqual(swapTool(prev, { name: "my-lang", category: "language" }), { name: "my-lang", category: "language", url: "https://github.com/me/x" });
});
