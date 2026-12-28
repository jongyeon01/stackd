@AGENTS.md

# 프로젝트 규칙

> **매 세션 시작 시 `docs/PLAN.md`의 현재 Day 섹션을 확인할 것.** PLAN.md가 3주간 유일한 계획서다. 추가 아이디어는 전부 `backlog.md`로.
> **PLAN.md 지정 스킬은 변경 규모로 판단**(운용 원칙 4번) — 단순(문구·에러 메시지·단일 값)=직접 편집 / 중간(AC 추가·검증 규칙)=해당 파일만 로드해 ID·제약 확인 / 구조(화면·데이터 모델·API 계약·스코프)=풀 스킬(make-plan·make-prd·grill-me·sequential-thinking)+정합성 검사.

## 프로젝트 개요

- 3주 출시 프로젝트 — **Stackd(스택드, stackd.kr)**: **AI 워크플로우 카드** — 내 Agentic workflow(상황+단계+도구)를 카드+상세 페이지로 만들어 공유하고 갤러리에서 예시를 본다 (한국어 UI, 저장부터 GitHub 로그인, Supabase). 상세: `docs/day3-mvp-spec.md` (v2, 8/16 재판정) · `docs/day1-decisions.md`
- 일정: Day 1 = 2026-08-12(수) / **Day 20 런칭·게시 = 2026-09-10(목)** (배포는 9/8 선행 완료), 판정일 9/24(목) → 보류·연장 10/12 → 규칙상 중단이나 사용자 결정으로 계속 → **2차 판정(11/23) 외부 작성자 0명 — 1.0 중단(유지 모드), 2.0은 별도 가설 — 개발 11/24~12/13, 판정 2026-12-28(월) → 사용자 결정으로 기준 재설정, 판정 2027-01-04(월) 탐색 방문자 10명(GA4, 12/28~1/3)** (`docs/kill-criteria-verdict.md`). Day 6 = 8/23(일), 버퍼 2일 = 9/4~9/5. *(8/22 버퍼 소진 2 — 지렛대 0 누적 3일 흡수, 런칭일 불변. 매핑표는 `docs/PLAN.md` §일정 매핑)*
- 월 고정비 상한: **4만원/월** (도메인+DB+호스팅 합산)

## 기술 스택

- Next.js(App Router) / TypeScript / Tailwind v4 / **shadcn/ui**(radix-nova, 라이트 단일) / sonner / cmdk(도구 검색) / GSAP(Day 12~13) / **Supabase**(Auth GitHub OAuth·Postgres·RLS) / html-to-image(PNG 저장, 동적 import) / GA4(gtag 직접) / Clarity(세션 리플레이)

## 개발 명령어

- `npm run dev` / `npm run build` / `npm run lint` / `npm test` / `npm run e2e`

## Git 전략 (솔로 기준)

- **첫 파일을 건드리기 전에 브랜치부터 만든다** — 코드·문서·설정 전부 예외 없음. `main`에서 편집 시작 금지(커밋 시점이 아니라 **작업 시작 시점** 규칙)
- 작업 브랜치 → Vercel 프리뷰 배포에서 확인 → main 머지(= 프로덕션 배포)
- main 직커밋은 핫픽스만
- 커밋 규칙: Conventional Commits(feat/fix/docs/chore/refactor). 트러블슈팅 해결 커밋 메시지에 원인·해결 한 줄 포함
- **`docs/`·`TODO.md`·`backlog.md`는 로컬 전용**(2026-11-23 추적 해제, `.gitignore`) — GitHub에 없으니 백업은 직접. 과거 커밋 이력에는 남아 있음

## 핵심 원칙

- 성능 예산: **LCP 2.5초**
- 구현 후 반드시 시각 확인: chrome-devtools 스크린샷(모바일/데스크톱) + 본인 눈, 둘 다 통과해야 완료
- 반응형: Tailwind 내장 브레이크포인트(sm/md/lg/xl)만 사용 — 커스텀·별도 정의 금지
- **라이트 단일 테마** — `globals.css`의 `@custom-variant dark (&:is(.dark *))`가 shadcn의 `dark:`를 무력화한다. 지우지 말 것
- **한글 조판**: `word-break: keep-all` 필수 · 본문 행간 1.75·자간 0 · mono는 영문 기계 식별자에만 (DESIGN.md)
- **로고·파비콘은 PNG만 — SVG 구현 금지** (2026-08-27 사용자 결정). 인라인 SVG·`icon.svg` 전부 불가, 래스터 에셋으로만 넣는다
- 디자인 토큰 SSOT는 `DESIGN.md` — `app/globals.css`는 그 사본이다
- 문서 상호 참조: `DESIGN.md`(디자인 시스템) / `ARCHITECTURE.md`(구조) / `ANIMATION.md`(모션) / `TODO.md`(작업 목록) / `docs/PLAN.md`(계획) / `docs/runbook.md`(장애 대응)

## 보안 기본 규칙

- 시크릿은 환경변수로만 (`.env`는 .gitignore)
- `NEXT_PUBLIC_` 접두사는 공개돼도 되는 값에만
- 모든 사용자 입력은 서버 측 검증

## 마크업·렌더링 위생 규칙 (고정)

- 모든 콘텐츠(텍스트·헤딩)는 서버 렌더링된 HTML에 존재 — JS 실행 후에만 나타나는 콘텐츠 금지
- `"use client"` 최소화 — 애니메이션 래퍼만 클라이언트, 콘텐츠는 서버 컴포넌트 유지
- 시맨틱 마크업 강제: 페이지당 h1 1개, 헤딩 위계 준수, `<main>/<section>/<nav>` 사용
- 모든 이미지 alt 필수, 페이지별 Metadata API(title/description/OG/canonical) 필수

## 프로젝트 트리

- `app/` 라우터(src 없음) · `app/auth/`(callback·로그인 서버 액션) · `app/actions/`(서버 액션) · `app/create/`(SCR-001 빌더, 2.0) · `app/card/`·`app/card-detail/[id]/`(SCR-003·004) · `app/me/`(SCR-007) · `app/settings/`(SCR-008) · `app/workflows/`(SCR-006) · `app/privacy/`·`app/terms/`(SCR-005) · `app/not-found.tsx`·`app/robots.ts`·`app/sitemap.ts`·`app/opengraph-image.tsx`·`app/api/og/`(정적 기본 OG + 카드 동적 OG)
- `components/`(site-header·site-footer·feedback-dialog·analytics·login-event · **workflow-card**(4화면 공용 카드, 560×700 고정) · **workflow-builder**·**tool-picker**(SCR-001) · card-preview·card-actions(SCR-003·004) · my-card-actions(SCR-007) · settings-forms(SCR-008) · mobile-nav(lg 미만 햄버거 시트) · **workflow-list-card**·workflow-search(2.0 목록 카드·검색 폼·주제 칩) · workflow-engage·prompt-copy(2.0 복제·저장·프롬프트 복사) · card-transition(카드 morph 페어링, Day 12) · json-ld(구조화 데이터 렌더러 — script 안쪽이라 < 이스케이프 필수)) · `components/ui/`(shadcn)
- `lib/supabase/`(server·admin) · `lib/site.ts`(절대 URL·사이트명·설명 SSOT + **BASE_OG** — 하위가 openGraph를 선언하면 상위가 교체되므로 선언 3곳이 스프레드로 깐다) · `lib/limits.ts`(BR 제한 유틸+검증 함수+테스트) · `lib/paginate.ts`(라이브러리 페이지네이션+테스트) · `lib/admin.ts`(admin 게이트 BR-022+테스트) · `lib/og.tsx`(OG 공용 팔레트·기본 이미지) · `lib/draft.ts`(초안 localStorage+테스트) · `lib/hero-card.ts`(0번 카드 데이터) · `lib/analytics.ts`(GA4 track, EVT 7종) · `lib/utils.ts`(cn)
- `proxy.ts`(세션 갱신, Next 16) · `supabase/schema.sql` · `data/catalog.json` · `.env.example`
- 테스트: `npm test` (`node --test`, 도메인 로직만) · `npm run e2e` (playwright, 핵심 플로우 1개 — 대상은 `E2E_BASE_URL`, 기본 localhost)
- `instrumentation.ts`·`instrumentation-client.ts`(Sentry 계측, DSN 없으면 스킵) · `e2e/` · `playwright.config.ts`

## Agent skills

### Issue tracker

이슈는 GitHub Issues(`jongyeon01/stackd`)에서 관리, `gh` CLI 사용. See `docs/agents/issue-tracker.md`.

### Triage labels

triage 상태 라벨은 캐노니컬 5종 그대로, 분류용 카테고리 라벨 9종(Feature/BugFix 등) 병용. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context — 루트 `CONTEXT.md` + `docs/adr/`. See `docs/agents/domain.md`.
