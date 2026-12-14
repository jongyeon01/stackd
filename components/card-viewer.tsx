"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import WorkflowEngage from "@/components/workflow-engage";
import { browserClient, useViewer } from "@/lib/supabase/browser";

// 공개 상세(정적)의 "보는 사람별" 영역 — 서버는 방문자를 모르므로 브라우저에서 판단한다 (2026-12-14).
// 작성자 본인 → 관리 화면(/me/cards) 링크 / 그 외 → 저장·복제(EL-WF-015·016, 타인 공개 카드만)
export default function CardViewer({ id, ownerId, canEngage }: { id: string; ownerId: string; canEngage: boolean }) {
  const viewer = useViewer();
  const [bookmarked, setBookmarked] = useState<boolean | undefined>(undefined);
  const isOwner = viewer?.uid === ownerId;

  useEffect(() => {
    if (!viewer || isOwner || !canEngage) return;
    // RLS "own read" — 내 저장만 보인다
    browserClient()
      .from("bookmarks")
      .select("workflow_id")
      .eq("workflow_id", id)
      .maybeSingle()
      .then(({ data }) => setBookmarked(Boolean(data)));
  }, [viewer, isOwner, canEngage, id]);

  if (isOwner) {
    return (
      <Link href={`/me/cards/${id}`} className={`${buttonVariants({ variant: "outline" })} mt-6`}>
        내 카드 관리하기
      </Link>
    );
  }
  if (!canEngage) return null;

  // 세션·저장 상태 확인 전에는 자리만 잡는다 — 저장 버튼이 잘못된 상태로 번쩍이지 않게
  const ready = viewer === null || (viewer !== undefined && bookmarked !== undefined);
  return (
    <div className={ready ? undefined : "invisible"}>
      <Suspense>
        {/* key — 확인이 끝나면 확정 값으로 다시 마운트 (WorkflowEngage는 초기값을 state로 들고 있다) */}
        <WorkflowEngage key={ready ? "ready" : "pending"} id={id} loggedIn={Boolean(viewer)} bookmarked={bookmarked ?? false} />
      </Suspense>
    </div>
  );
}
