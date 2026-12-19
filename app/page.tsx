import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import DraftBanner from "@/components/draft-banner";
import JsonLd from "@/components/json-ld";
import { buttonVariants } from "@/components/ui/button";
import WorkflowCard from "@/components/workflow-card";
import WorkflowListCard from "@/components/workflow-list-card";
import { SearchForm, TopicChips } from "@/components/workflow-search";
import FAQ from "@/data/faq.json";
import { HERO_CARD } from "@/lib/hero-card";
import { BASE_OG, SITE_NAME, SITE_URL } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";

// SCR-009 랜딩 메타 (PRD-04 v3 `/` 행 — OQ-014 시안 그대로 확정)
const TITLE = "Stackd(스택드) — 개발자들의 AI 워크플로우 찾고 내 것으로 만들기";
const DESCRIPTION =
  "다른 개발자들은 어떤 AI 도구를 어떤 순서로 쓸까요? 실제 워크플로우를 찾아 저장하고, 내 방식으로 복제해 보세요.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { ...BASE_OG, title: TITLE, description: DESCRIPTION, url: "/" },
};

// 정적(ISR) — 첫 방문이 함수 콜드 스타트를 기다리지 않게 CDN에서 낸다 (2026-12-14).
// 카드 변경 액션이 revalidatePath("/")로 즉시 갱신하고, 300초는 그 밖의 경로(DB 직접 수정 등) 안전망
export const revalidate = 300;

// role·accent는 히어로 좌우 WorkflowCard용
const LIST_COLUMNS = "id, title, situation_short, steps, dev_stack, topic, author_handle, role, accent";

// 사용 방법 4단계 (EL-LAND-006 · CPY-LAND-015~018) — 3번 "만들기"는 사용자 추가. 번호는 레일 노드가 갖는다
const HOW = [
  { title: "발견하기", body: "다른 개발자의 워크플로우와 도구 조합을 살펴보세요." },
  { title: "내 방식으로 복제하기", body: "마음에 드는 워크플로우를 내 프로젝트에 맞게 수정하세요." },
  { title: "내 워크플로우 만들기", body: "평소 사용하는 도구와 작업 순서를 정리하세요." },
  { title: "공유하기", body: "나만의 작업 방식을 링크와 이미지 카드로 공유하세요." },
];

// SCR-009 랜딩 — 탐색 중심 진입. 전부 서버 렌더, 클라이언트는 초안 배너뿐
// 구 수정 링크 `/?edit=` 리다이렉트는 next.config.ts redirects() — searchParams를 읽으면 정적이 깨진다
export default async function Home() {
  // 최신 6장 — 실패·0건이면 섹션 생략, 랜딩은 깨지지 않는다 (REQ-LAND-003 AC-3)
  const { data } = await createPublicClient()
    .from("workflows")
    .select(LIST_COLUMNS)
    .eq("is_public", true)
    .eq("hidden", false)
    .order("created_at", { ascending: false })
    .limit(6);
  const latest = data ?? [];
  // 히어로 좌우 2장 — 가운데 0번 카드와 같은 DB 사본은 제외 (0~2장)
  const side = latest.filter((w) => w.title !== HERO_CARD.title).slice(0, 2);

  return (
    <main className="flex-1">
      {/* 사이트 식별 + 사이트 내 검색(SearchAction) — 2.0부터 /workflows?q= 검색이 있다 */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: SITE_NAME,
          alternateName: "스택드", // 한글 브랜드 검색어 매칭 (SEO 9/8)
          url: SITE_URL,
          description: DESCRIPTION,
          inLanguage: "ko-KR",
          potentialAction: {
            "@type": "SearchAction",
            target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/workflows?q={search_term_string}` },
            "query-input": "required name=search_term_string",
          },
        }}
      />
      {/* 브랜드 주체 신호 — 로고는 PNG 규칙(180×180) */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: SITE_NAME,
          alternateName: "스택드",
          url: SITE_URL,
          logo: `${SITE_URL}/apple-icon.png`,
          sameAs: ["https://github.com/kjjyyy01/stackd", "https://www.threads.com/@kjjyyy_"],
        }}
      />
      {/* 초안 보유자는 빌더(`/create`)로 이어서 쓰기 (SCR-009 §11 #4) */}
      <DraftBanner href="/create" />

      {/* EL-LAND-002·003 히어로 — 가운데 정렬 텍스트 + 카드 3장 부채꼴 (2026-11-25 시안) */}
      <section aria-labelledby="hero-title" className="overflow-hidden">
        <div className="container-page pt-14 pb-6 sm:pt-20">
          <div className="text-center">
            {/* 2행 전체 액센트 — 좁은 화면은 keep-all로 어절 단위 줄바꿈 */}
            {/* 마스크 리빌(ANIMATION.md #7): 줄마다 overflow-hidden 창 안에서 아래→위 */}
            <h1 id="hero-title" className="text-[min(3.5rem,8.5vw)] leading-[1.2] tracking-[-0.02em]">
              <span className="block overflow-hidden">
                <span className="mask-up block">코딩 에이전트,</span>
              </span>
              <span className="block overflow-hidden">
                <span className="mask-up block text-primary [--delay:100ms]">
                  어떻게 활용하고 있나요?
                </span>
              </span>
            </h1>
            {/* 문장마다 한 줄 — 첫 문장(실측 579px)이 들어가도록 2xl */}
            <div className="mx-auto mt-6 max-w-2xl overflow-hidden">
              <p className="mask-up text-lg leading-[1.75] text-muted-foreground [--delay:250ms]">
                <span className="block">다른 개발자들은 어떤 MCP, Skills, Plugins를 조합하고 어떤 순서로 작업할까요?</span>
                <span className="block">다양한 워크플로우를 발견하고 내 작업 방식으로 만들어 보세요.</span>
              </p>
            </div>
            {/* CTA는 마스크 없이 fade-up — 버튼 테두리·포커스 링이 잘리지 않게 */}
            <div className="fade-up mt-8 flex flex-wrap justify-center gap-3 [--delay:400ms]">
              <Link href="/workflows" className={buttonVariants({ size: "lg", className: "h-12 px-6 text-base" })}>
                워크플로우 탐색하기 <ArrowUpRight aria-hidden />
              </Link>
              <Link href="/create" className={buttonVariants({ size: "lg", variant: "outline", className: "h-12 px-6 text-base" })}>
                내 워크플로우 공유하기
              </Link>
            </div>
          </div>

          {/* 카드 무대 — 모바일(sm 미만)은 숨김, 좌우는 lg 이상. 좌우까지 콘텐츠 폭 안에 들어오게 배율을 잡는다 */}
          <div className="relative mt-14 hidden pb-[calc(48px*var(--s))] sm:block sm:[--s:0.66] lg:[--s:0.6] xl:[--s:0.7]">
            {side.map((w, i) => (
              // 좌우 = 최신 공개 카드 — 아래 목록과 같은 데이터라 장식 처리(링크·낭독 없음)
              <div
                key={w.id}
                aria-hidden
                className={`card-fan absolute top-[calc(56px*var(--s))] hidden [--delay:600ms] lg:block ${
                  i === 0
                    ? "right-[calc(50%+190px*var(--s))] origin-bottom-right -rotate-[8deg] [--from-x:64px]"
                    : "left-[calc(50%+190px*var(--s))] origin-bottom-left rotate-[8deg] [--from-x:-64px]"
                }`}
              >
                <div className="h-[calc(630px*var(--s))] w-[calc(504px*var(--s))] overflow-hidden rounded-xl">
                  <div className="origin-top-left [transform:scale(calc(var(--s)*0.9))]">
                    <WorkflowCard workflow={w} handle={w.author_handle} />
                  </div>
                </div>
              </div>
            ))}

            {/* 가운데 = 0번 카드 (복제 링크는 2026-11-23 사용자 요청으로 제거) */}
            <div
              aria-label="예시 워크플로우 카드"
              role="group"
              className="card-rise relative z-10 mx-auto h-[calc(700px*var(--s))] [--delay:450ms] w-[calc(560px*var(--s))] overflow-hidden rounded-xl shadow-[0_24px_48px_-24px_rgba(17,20,25,0.35)]"
            >
              <div className="origin-top-left [transform:scale(var(--s))]">
                <WorkflowCard workflow={HERO_CARD} handle="kjjyyy01" className="shadow-none" />
              </div>
            </div>
          </div>

          {/* 아래 검색으로 내려가는 힌트 */}
          <a
            href="#search-title"
            aria-label="검색으로 이동"
            className="mx-auto mt-4 flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <ChevronDown aria-hidden className="size-6" />
          </a>
        </div>
      </section>

      {/* EL-LAND-004·008 주제·검색 */}
      <section aria-labelledby="search-title" className="bg-card py-10 sm:py-12">
        <div className="container-page grid gap-5">
          <h2 id="search-title" className="text-xl sm:text-2xl">지금 어떤 작업을 하고 있나요?</h2>
          <SearchForm />
          <TopicChips />
        </div>
      </section>

      {/* EL-LAND-005 최신 워크플로우 — 없으면 섹션 생략 */}
      {latest.length > 0 && (
        <section aria-labelledby="latest-title" className="border-t border-border py-14 sm:py-20">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="latest-title" className="text-2xl sm:text-3xl">다른 개발자들은 이렇게 활용해요.</h2>
                <p className="mt-2 text-muted-foreground">실제 작업에 적용할 수 있는 도구 조합과 순서를 찾아보세요.</p>
              </div>
              <Link href="/workflows" className="inline-flex items-center gap-1 py-2 text-sm font-medium underline-offset-4 hover:underline">
                모든 워크플로우 <ArrowUpRight aria-hidden className="size-4" />
              </Link>
            </div>
            <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {latest.map((w) => (
                <li key={w.id}>
                  <WorkflowListCard w={w} headingAs="h3" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* EL-LAND-006 사용 방법 4단계 */}
      <section aria-labelledby="how-title" className="border-t border-border py-14 sm:py-20">
        <div className="container-page">
          <h2 id="how-title" className="text-2xl sm:text-3xl">발견하고, 내 방식으로 바꾸고, 만들고, 공유하세요.</h2>
          {/* 시그니처 단계 레일 — lg 미만 세로, lg 이상 가로 (DESIGN.md §시그니처) */}
          <ol className="mt-10 grid gap-8 lg:grid-cols-4 lg:gap-6">
            {HOW.map(({ title, body }, i) => (
              <li key={title} className="relative flex gap-4 lg:flex-col">
                {/* 다음 노드까지 잇는 선 — 세로는 gap-8, 가로는 gap-6을 건넌다 */}
                {i < HOW.length - 1 && (
                  <span
                    aria-hidden
                    className="absolute left-4 top-8 -bottom-8 w-px bg-border lg:top-4 lg:bottom-auto lg:left-8 lg:-right-6 lg:h-px lg:w-auto"
                  />
                )}
                <span
                  aria-hidden
                  className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground font-mono text-xs font-medium leading-none text-background"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="max-w-[62ch] pt-1 lg:pt-0">
                  <h3 className="text-base font-semibold">{title}</h3>
                  <p className="mt-1.5 text-sm leading-[1.75] text-muted-foreground">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 자주 묻는 질문 — 문답은 data/faq.json에서 관리. 네이티브 details라 JS 없이 접히고 답도 서버 HTML에 들어간다 */}
      <section aria-labelledby="faq-title" className="border-t border-border py-14 sm:py-20">
        <div className="container-page">
          <h2 id="faq-title" className="text-2xl sm:text-3xl">자주 묻는 질문</h2>
          <div className="mt-8 divide-y divide-border border-y border-border">
            {FAQ.map(({ q, a }) => (
              <details key={q} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <p className="max-w-[62ch] pb-5 leading-[1.75] text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* EL-LAND-007 마지막 CTA — 가운데 정렬 단일 열 (2026-12-01 시안) */}
      <section aria-labelledby="cta-title" className="border-t border-border bg-card py-16 sm:py-20">
        <div className="container-page grid justify-items-center text-center">
          <h2 id="cta-title" className="text-2xl sm:text-3xl">나만의 작업 방식을 카드 한 장으로.</h2>
          <p className="mt-3 text-muted-foreground">어떤 상황에서 어떤 도구를 어떤 순서로 사용하는지 정리해 보세요.</p>
          <Link href="/create" className={buttonVariants({ size: "lg", className: "mt-8 h-12 px-6 text-base" })}>
            내 워크플로우 만들기
          </Link>
          <p className="mt-4 text-sm text-muted-foreground">저장할 때만 GitHub 로그인이 필요해요.</p>
        </div>
      </section>
    </main>
  );
}
