import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import WorkflowDetail, { type Row } from "@/components/workflow-detail";
import { createClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "내 워크플로우", robots: { index: false, follow: false } };

// 작성자 전용 상세 — 비공개·숨김 카드도 보이고 공개 전환·삭제 같은 소유자 액션이 붙는다.
// 공개 /card-detail/[id]가 정적(ISR)이 되면서 분리했다 (2026-12-14). 세션을 읽으므로 동적
export default async function MyCardPage({ params }: Params) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}$/.test(id)) notFound(); // BR-023

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims.sub;
  if (!uid) redirect("/?auth=required");

  // user_id 필터가 "내 것만"의 근거 — RLS "public read"는 타인 공개 카드도 통과시킨다
  const { data } = await supabase.from("workflows").select("*").eq("id", id).eq("user_id", uid).maybeSingle();
  if (!data) notFound(); // 타인 카드와 없는 카드를 구분하지 않는다 (BR-006)

  return <WorkflowDetail wf={data as Row} owner />;
}
