import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import WorkflowDetail, { type Row } from "@/components/workflow-detail";
import { BASE_OG, cardOgPath } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";

type Params = { params: Promise<{ id: string }> };

// 공개 카드 상세 = 정적(ISR). 첫 요청에 만들어 CDN에 두고, Threads 등에서 들어온 첫 방문이 함수 콜드 스타트를 기다리지 않게 한다 (2026-12-14).
// 카드 변경 액션이 revalidatePath로 즉시 갱신하고, 3600초는 그 밖의 경로(DB 직접 수정 등) 안전망.
// 비공개 카드는 여기서 404 — 작성자는 /me/cards/[id](동적)에서 본다
export const revalidate = 3600;
// 공개 카드는 빌드 때 미리 만든다 — 배포마다 CDN 캐시가 새로 시작되므로, 첫 요청 생성(실측 1.8초)을 방문자가 떠안지 않게.
// 빌드 뒤에 공개된 카드는 첫 요청 때 생성·캐시된다
export async function generateStaticParams() {
  // ponytail: 공개 카드 수백 장까지 전부 사전 생성. 늘어나면 최신 N장으로 제한
  const { data } = await createPublicClient().from("workflows").select("id").eq("is_public", true);
  return (data ?? []).map(({ id }) => ({ id }));
}

// id 형식이 어긋나면 조회 없이 없는 것으로 (BR-023·006)
// generateMetadata와 본문이 같은 요청에서 두 번 부른다 — 조회는 1회로 (React cache)
const getWorkflow = cache(async (id: string) => {
  if (!/^[0-9a-f]{8}$/.test(id)) return null;
  // 쿠키 없는 anon 조회 — 공개 행만(hidden 포함: 블러 + 사유를 렌더, BR-018)
  const { data } = await createPublicClient().from("workflows").select("*").eq("id", id).eq("is_public", true).maybeSingle();
  return data as Row | null;
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const wf = await getWorkflow(id);
  if (!wf) return { title: "페이지를 찾을 수 없어요", robots: { index: false } };

  const title = `${wf.title} — @${wf.author_handle}`;
  // 도구 체인을 붙여 검색 스니펫에 실제 내용이 보이게 (SEO 점검 9/8 — 권장 70~160자)
  const chain = wf.steps.map((s) => s.tool.name).join(" → ");
  const description = `${wf.situation_short} · ${wf.steps.length}단계 워크플로우: ${chain}`.slice(0, 160);
  // 비공개·hidden은 색인·동적 OG 제외 (BR-017·018) — 기본 OG로 폴백
  const shareable = wf.is_public && !wf.hidden;

  return {
    title,
    description,
    alternates: { canonical: `/card-detail/${wf.id}` },
    robots: shareable ? undefined : { index: false, follow: false },
    openGraph: {
      ...BASE_OG, // 선언하면 상위 openGraph가 교체된다 — site_name·type·이미지 메타를 되깐다
      title,
      description,
      url: `/card-detail/${wf.id}`,
      // 공개만 동적 OG, v=는 updated_at epoch 캐시 버스팅 (PRD-06). 비공개·hidden은 정적 기본
      images: shareable
        ? [
            {
              ...BASE_OG.images[0], // 크기·타입은 동적 OG도 같은 1200×630 (PRD-06)
              url: cardOgPath(wf.id, wf.updated_at),
              alt: `${wf.title} 워크플로우 카드`,
            },
          ]
        : BASE_OG.images,
    },
  };
}

export default async function CardDetailPage({ params }: Params) {
  const { id } = await params;
  const wf = await getWorkflow(id);
  if (!wf) notFound(); // ERR-SHARE-001
  return <WorkflowDetail wf={wf} owner={false} />;
}
