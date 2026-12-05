import { test } from "node:test";
import assert from "node:assert/strict";
import { CATEGORIES, LIMITS, TOPICS, charCount, likePattern, matchesHandle, normalizeQuery, parseTopic, validateFeedbackBody, validateRole, validateWorkflow } from "./limits.ts";

// 유효한 최소 입력 — 각 테스트가 한 필드씩 깨뜨려 사용
const valid = () => ({
  title: "PR 리뷰 자동화",
  situation_short: "PR 올릴 때",
  situation: "",
  steps: [
    { tool: { name: "Claude Code", category: "agent" }, note: "리뷰 요청", detail: "diff를 읽고 리뷰 코멘트 초안 작성" },
    { tool: { name: "gh", category: "tool" }, note: "PR 코멘트 게시", detail: "gh pr comment로 게시" },
  ],
  dev_stack: [],
  role: "",
  accent: "ink",
  is_public: true,
  topic: "review", // 2.0 필수 (BR-029)
});

test("제목이 비면 ERR-BLDR-003 (BR-010)", () => {
  const r = validateWorkflow({ ...valid(), title: "  " });
  assert.deepEqual(r, { ok: false, code: "ERR-BLDR-003", field: "title" });
});

test("제목 31자면 ERR-BLDR-003, 30자는 통과 (BR-010)", () => {
  assert.equal(validateWorkflow({ ...valid(), title: "가".repeat(31) }).ok, false);
  assert.equal(validateWorkflow({ ...valid(), title: "가".repeat(30) }).ok, true);
});

test("상황 라벨 비거나 21자+ → ERR-BLDR-004 (BR-011)", () => {
  assert.deepEqual(validateWorkflow({ ...valid(), situation_short: "" }), { ok: false, code: "ERR-BLDR-004", field: "situation_short" });
  assert.equal(validateWorkflow({ ...valid(), situation_short: "가".repeat(21) }).ok, false);
});

test("상황 상세 1001자 → ERR-BLDR-005, 빈 값은 허용 (BR-012)", () => {
  assert.deepEqual(validateWorkflow({ ...valid(), situation: "a".repeat(1001) }), { ok: false, code: "ERR-BLDR-005", field: "situation" });
  assert.equal(validateWorkflow({ ...valid(), situation: "" }).ok, true);
});

test("단계 1개 → ERR-CARD-001, 9개 → ERR-BLDR-001 (BR-001)", () => {
  const one = valid().steps.slice(0, 1);
  assert.deepEqual(validateWorkflow({ ...valid(), steps: one }), { ok: false, code: "ERR-CARD-001", field: "steps" });
  const nine = Array.from({ length: 9 }, () => valid().steps[0]);
  assert.deepEqual(validateWorkflow({ ...valid(), steps: nine }), { ok: false, code: "ERR-BLDR-001", field: "steps" });
});

test("도구 이름 41자 → ERR-BLDR-002, 카테고리 enum 밖 → ERR-CARD-001 (BR-002·004)", () => {
  const v = valid();
  v.steps[1].tool.name = "x".repeat(41);
  assert.deepEqual(validateWorkflow(v), { ok: false, code: "ERR-BLDR-002", field: "steps.1.tool.name" });
  const w = valid();
  w.steps[0].tool.category = "widget";
  assert.deepEqual(validateWorkflow(w), { ok: false, code: "ERR-CARD-001", field: "steps.0.tool.category" });
});

test("단계 메모 빈 값·41자, 상세 빈 값·501자 → ERR-BLDR-005 (BR-013·014)", () => {
  const a = valid(); a.steps[0].note = "";
  assert.deepEqual(validateWorkflow(a), { ok: false, code: "ERR-BLDR-005", field: "steps.0.note" });
  const b = valid(); b.steps[0].note = "n".repeat(41);
  assert.equal(validateWorkflow(b).ok, false);
  const c = valid(); c.steps[1].detail = " ";
  assert.deepEqual(validateWorkflow(c), { ok: false, code: "ERR-BLDR-005", field: "steps.1.detail" });
  const d = valid(); d.steps[1].detail = "d".repeat(501);
  assert.equal(validateWorkflow(d).ok, false);
});

test("개발 스택 5개 → ERR-BLDR-006, 카테고리 skill은 거부 (BR-015·004)", () => {
  const tag = { name: "React", category: "framework" };
  assert.deepEqual(validateWorkflow({ ...valid(), dev_stack: Array(5).fill(tag) }), { ok: false, code: "ERR-BLDR-006", field: "dev_stack" });
  assert.deepEqual(validateWorkflow({ ...valid(), dev_stack: [{ name: "x", category: "skill" }] }), { ok: false, code: "ERR-CARD-001", field: "dev_stack.0.category" });
  assert.equal(validateWorkflow({ ...valid(), dev_stack: Array(4).fill(tag) }).ok, true);
});

test("소속·역할 21자 → ERR-CARD-003, 빈 값 허용 (BR-008)", () => {
  assert.deepEqual(validateWorkflow({ ...valid(), role: "r".repeat(21) }), { ok: false, code: "ERR-CARD-003", field: "role" });
  assert.equal(validateWorkflow({ ...valid(), role: "" }).ok, true);
});

test("이모지·조합 문자는 1자로 센다 (BR-003) — 30자 제한에 이모지 30개 통과", () => {
  assert.equal(charCount("👨‍👩‍👧가"), 2);
  assert.equal(validateWorkflow({ ...valid(), title: "🚀".repeat(30) }).ok, true);
});

test("통과 시 trim된 정규화 값 반환, is_public 기본 true, accent 기본 ink", () => {
  const r = validateWorkflow({ ...valid(), title: "  제목  ", is_public: undefined, accent: "" });
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.value.title, "제목");
    assert.equal(r.value.is_public, true);
    assert.equal(r.value.accent, "ink");
    assert.equal(r.value.steps.length, 2);
  }
});

test("신고·문의 본문 빈 값·501자 → ERR-FB-001 (BR-021)", () => {
  assert.deepEqual(validateFeedbackBody("  "), { ok: false, code: "ERR-FB-001", field: "body" });
  assert.equal(validateFeedbackBody("b".repeat(501)).ok, false);
  assert.deepEqual(validateFeedbackBody(" 문의합니다 "), { ok: true, value: "문의합니다" });
});

test("catalog.json 전 항목이 enum 7종·이름 1~40자·id 유일 (PRD-05 카탈로그)", async () => {
  const { default: catalog } = await import("../data/catalog.json", { with: { type: "json" } });
  const ids = new Set<string>();
  for (const e of catalog as { id: string; name: string; category: string }[]) {
    assert.ok((CATEGORIES as readonly string[]).includes(e.category), `${e.id}: category ${e.category}`);
    assert.ok(charCount(e.name) >= LIMITS.tool_name.min && charCount(e.name) <= LIMITS.tool_name.max, `${e.id}: name length`);
    assert.ok(!ids.has(e.id), `${e.id}: duplicate id`);
    ids.add(e.id);
  }
  assert.ok(catalog.length >= 160, `catalog too small: ${catalog.length}`);
});

// TC-SET-002-01 — 설정의 기본값 폼과 빌더가 같은 규칙을 쓴다 (BR-008)
test("소속·역할 21자면 ERR-CARD-003, 20자·빈 값은 통과 (BR-008)", () => {
  assert.deepEqual(validateRole("가".repeat(21)), { ok: false, code: "ERR-CARD-003", field: "role" });
  assert.deepEqual(validateRole("가".repeat(20)), { ok: true, value: "가".repeat(20) });
  assert.deepEqual(validateRole(" 백엔드 개발자 "), { ok: true, value: "백엔드 개발자" });
  // 빈 값·undefined는 "소속·역할 미입력"과 같다 (BR-008 선택 필드)
  assert.deepEqual(validateRole("  "), { ok: true, value: "" });
  assert.deepEqual(validateRole(undefined), { ok: true, value: "" });
});

test("소속·역할은 이모지·특수문자를 막지 않는다 — 길이만 (BR-003)", () => {
  assert.deepEqual(validateRole("프론트 🚀 <dev>"), { ok: true, value: "프론트 🚀 <dev>" });
});

// TC-SET-004-01·03 — 탈퇴 확인 입력 대조 (SCR-008 §7)
test("탈퇴 확인 입력은 공백 무시·대소문자 무시로 핸들과 대조한다", () => {
  assert.equal(matchesHandle(" KJJYYY01 ", "kjjyyy01"), true);
  assert.equal(matchesHandle("kjjyyy0", "kjjyyy01"), false);
  assert.equal(matchesHandle("", "kjjyyy01"), false);
  // 핸들을 못 읽은 세션은 무조건 거부 — 빈 입력이 통과하면 안 된다
  assert.equal(matchesHandle("", undefined), false);
  assert.equal(matchesHandle("", null), false);
  assert.equal(matchesHandle(undefined, "kjjyyy01"), false);
});

test("custom true + skill 계열이면 통과하고 값이 보존된다 (BR-026)", () => {
  const v = valid();
  v.steps[0].tool.name = "commit-push";
  v.steps[0].tool.category = "skill";
  (v.steps[0].tool as Record<string, unknown>).custom = true;
  const r = validateWorkflow(v);
  assert.equal(r.ok, true);
  assert.deepEqual(r.ok && r.value.steps[0].tool, { name: "commit-push", category: "skill", custom: true });
});

test("custom true + language/framework/tool이면 ERR-BLDR-008 (BR-026)", () => {
  const v = valid();
  (v.steps[1].tool as Record<string, unknown>).custom = true; // steps[1]은 category "tool"
  assert.deepEqual(validateWorkflow(v), { ok: false, code: "ERR-BLDR-008", field: "steps.1.tool.custom" });
});

test("custom false면 통과하되 키가 제거된다 (BR-026)", () => {
  const v = valid();
  (v.steps[0].tool as Record<string, unknown>).custom = false;
  const r = validateWorkflow(v);
  assert.equal(r.ok, true);
  assert.deepEqual(r.ok && r.value.steps[0].tool, { name: "Claude Code", category: "agent" });
});

test("custom 없으면 통과한다 — 기존 카드 하위호환 (BR-026)", () => {
  const r = validateWorkflow(valid());
  assert.equal(r.ok, true);
  assert.equal(r.ok && "custom" in r.value.steps[0].tool, false);
});

test("custom이 boolean이 아니면 ERR-BLDR-008 (BR-026)", () => {
  const v = valid();
  (v.steps[0].tool as Record<string, unknown>).custom = "yes";
  assert.deepEqual(validateWorkflow(v), { ok: false, code: "ERR-BLDR-008", field: "steps.0.tool.custom" });
});

// 도구 참고 링크 (BR-027) — 직접 입력 도구만 작성자가 등록, 상세 페이지에서 링크가 된다
const withUrl = (url: unknown) => {
  const v = valid();
  (v.steps[0].tool as Record<string, unknown>).url = url;
  return validateWorkflow(v);
};

test("url https는 통과하고 정규화된 값이 저장된다 (BR-027)", () => {
  const r = withUrl("  https://github.com/me/tool  ");
  assert.equal(r.ok && r.value.steps[0].tool.url, "https://github.com/me/tool");
});

test("url 빈 값·공백은 저장하지 않는다 — 링크 없음 (BR-027)", () => {
  for (const u of ["", "   ", undefined]) {
    const r = withUrl(u);
    assert.equal(r.ok && "url" in r.value.steps[0].tool, false);
  }
});

test("url이 http(s)가 아니면 ERR-BLDR-009 — javascript: 차단 (BR-027)", () => {
  for (const u of ["javascript:alert(1)", "data:text/html,x", "ftp://x.com", "github.com/me", 42]) {
    assert.deepEqual(withUrl(u), { ok: false, code: "ERR-BLDR-009", field: "steps.0.tool.url" });
  }
});

test("url 301자면 ERR-BLDR-009, 300자는 통과 (BR-027)", () => {
  const base = "https://x.com/";
  assert.equal(withUrl(base + "a".repeat(LIMITS.tool_url.max - base.length)).ok, true);
  assert.equal(withUrl(base + "a".repeat(LIMITS.tool_url.max - base.length + 1)).ok, false);
});

test("custom 도구도 url을 가질 수 있다 (BR-027)", () => {
  const v = valid();
  Object.assign(v.steps[0].tool, { name: "commit-push", category: "skill", custom: true, url: "https://x.com" });
  const r = validateWorkflow(v);
  assert.deepEqual(r.ok && r.value.steps[0].tool, { name: "commit-push", category: "skill", custom: true, url: "https://x.com/" });
});

// ── Stackd 2.0 (BR-028·029·033) ──
const v2 = valid;

test("주제 없거나 enum 밖 → ERR-BLDR-011, 6종은 통과 (BR-029)", () => {
  assert.deepEqual(validateWorkflow({ ...valid(), topic: undefined }), { ok: false, code: "ERR-BLDR-011", field: "topic" });
  assert.equal(validateWorkflow({ ...valid(), topic: "xyz" }).ok, false);
  for (const t of TOPICS) assert.equal(validateWorkflow({ ...valid(), topic: t }).ok, true);
});

test("상세 템플릿 필드 상한 초과 → ERR-BLDR-010, 비면 빈 문자열 (BR-028)", () => {
  const over = { expected_result: 301, prerequisites: 501, caveats: 501, tested_env: 201, dropped_tools: 301 } as const;
  for (const [k, n] of Object.entries(over)) {
    assert.deepEqual(validateWorkflow({ ...v2(), [k]: "a".repeat(n) }), { ok: false, code: "ERR-BLDR-010", field: k });
    assert.equal(validateWorkflow({ ...v2(), [k]: "a".repeat(n - 1) }).ok, true);
  }
  const r = validateWorkflow(v2());
  assert.ok(r.ok);
  assert.equal(r.value.expected_result, "");
  assert.equal(r.value.topic, "review");
});

// TC-HOME-010-03: 뺀 도구 (F-023) — 300자·내부 줄바꿈 허용
test("뺀 도구 300자 + 줄바꿈은 통과하고 줄바꿈을 유지한다 (BR-028, F-023)", () => {
  const text = "Cursor — 맥락이 끊김\nCopilot — 리뷰 범위가 좁음";
  const r = validateWorkflow({ ...v2(), dropped_tools: text });
  assert.ok(r.ok);
  assert.equal(r.value.dropped_tools, text);
  assert.equal(validateWorkflow({ ...v2(), dropped_tools: "가".repeat(300) }).ok, true);
});

test("추천 프롬프트는 워크플로우당 1개, 2001자 → ERR-BLDR-010, 원문 줄바꿈 유지 (BR-028)", () => {
  assert.deepEqual(validateWorkflow({ ...v2(), prompt: "a".repeat(2001) }), { ok: false, code: "ERR-BLDR-010", field: "prompt" });
  const kept = validateWorkflow({ ...v2(), prompt: "1) 재현\n  2) 수정" });
  assert.ok(kept.ok);
  assert.equal(kept.value.prompt, "1) 재현\n  2) 수정");
  const empty = validateWorkflow({ ...v2(), prompt: "   " });
  assert.ok(empty.ok);
  assert.equal(empty.value.prompt, "");
});

test("단계에 넣은 prompt 키는 저장하지 않는다 — 단계별 프롬프트 폐기 (2026-11-24)", () => {
  const steps = v2().steps.map((s, i) => (i === 0 ? { ...s, prompt: "x" } : s));
  const r = validateWorkflow({ ...v2(), steps });
  assert.ok(r.ok);
  assert.equal("prompt" in r.value.steps[0], false);
});

test("parseTopic: enum만 통과, 나머지 null (BR-029 라이브러리 무시)", () => {
  assert.equal(parseTopic("debug"), "debug");
  assert.equal(parseTopic("xyz"), null);
  assert.equal(parseTopic(undefined), null);
  assert.equal(parseTopic(["debug"]), null);
});

test("normalizeQuery: trim·50자 절삭·빈 값은 '' (BR-033)", () => {
  assert.equal(normalizeQuery("  코드 리뷰 "), "코드 리뷰");
  assert.equal(normalizeQuery("가".repeat(60)), "가".repeat(50));
  assert.equal(normalizeQuery("   "), "");
  assert.equal(normalizeQuery(undefined), "");
  assert.equal(normalizeQuery(["a"]), "");
});

test("likePattern: 소문자화 + %·_·\\ 리터럴 이스케이프 (BR-033)", () => {
  assert.equal(likePattern("Playwright"), "%playwright%");
  assert.equal(likePattern("50%_a\\b"), "%50\\%\\_a\\\\b%");
});
