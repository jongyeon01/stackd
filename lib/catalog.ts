// 카탈로그 조회 (BR-026) — 등재 = 공개된 도구. 이름 중복 0건이라 name이 키다
// 상대경로 + 타입 속성 필수 — node --test는 @/ 별칭을 못 풀고, 속성 없으면 JSON import가 실패한다
import catalog from "../data/catalog.json" with { type: "json" };
import { CUSTOMIZABLE_CATEGORIES, type Category } from "./limits.ts";

const NAMES = new Set((catalog as { name: string }[]).map((i) => i.name));
// 이름 → 출처 URL (BR-027) — 상세 페이지 도구 링크의 1순위
const SOURCES = new Map((catalog as { name: string; source: string }[]).map((i) => [i.name, i.source]));

export function isCatalogTool(name: string) {
  return NAMES.has(name.trim());
}

export function catalogSource(name: string) {
  return SOURCES.get(name.trim());
}

type StepTool = { name: string; category: Category; custom?: boolean; url?: string };

// custom 토글 노출 조건 (BR-026·EL-HOME-025) — 서버 검증 ERR-BLDR-008과 같은 판정
export function canMarkCustom(t: { name: string; category: string }) {
  return !isCatalogTool(t.name) && (CUSTOMIZABLE_CATEGORIES as readonly string[]).includes(t.category);
}

// 단계 도구 교체 — 새 도구 기준으로 화면에 안 보이게 되는 값은 버린다.
// 카탈로그 도구는 링크 칸이 숨겨지고(BR-027), custom 토글이 사라지는 도구에 true가 남으면 서버가 거부한다
export function swapTool(prev: StepTool, next: { name: string; category: Category }): StepTool {
  const t: StepTool = { name: next.name, category: next.category };
  if (!isCatalogTool(next.name) && prev.url) t.url = prev.url;
  if (canMarkCustom(next) && prev.custom) t.custom = true;
  return t;
}
