"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { toast } from "sonner";
import { saveWorkflow } from "@/app/actions/workflow";
import { signInWithGitHub } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import CardTransition from "@/components/card-transition";
import WorkflowCard from "@/components/workflow-card";
import { track } from "@/lib/analytics";
import { clearDraft, loadDraft, markResume, saveDraft, type Draft } from "@/lib/draft";
import { LIMITS, validateWorkflow } from "@/lib/limits";
import { cn } from "@/lib/utils";

type Props = { handle?: string; loggedIn: boolean };

// 카드 자리 배율·크기 — 로딩 골격과 실제 렌더가 같은 상수를 써야 로드 순간 레이아웃이 밀리지 않는다
const SCALE = "[--s:0.58] sm:[--s:0.78] lg:[--s:1]";
const FRAME = "mx-auto h-[calc(700px*var(--s))] w-[calc(560px*var(--s))]";
const PUBLIC_LABEL = "라이브러리에 공개 — 검색 엔진에도 노출돼요";

// 실패 코드 → 토스트 문구 (PRD-10 · CPY-CARD)
const ERROR_COPY: Record<string, string> = {
  "ERR-CARD-004": "저장에 실패했어요 — 다시 시도해주세요 (작성 내용은 남아 있어요)",
  "ERR-CARD-006": "수정하려던 카드를 찾을 수 없어요 — 삭제됐거나 권한이 없어요. 다시 누르면 새 카드로 저장돼요",
  "ERR-AUTH-001": "로그인이 필요해요",
};
const GATE_COPY = "제목·상황을 적고 단계 2개 이상(메모·설명 포함)이면 저장할 수 있어요";

// SCR-003 본체 — 초안은 localStorage에만 있어 렌더가 클라이언트다 (BR-019)
export default function CardPreview({ handle, loggedIn }: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [autoSave, setAutoSave] = useState(false);
  const [online, setOnline] = useState(true);
  // useTransition이면 push까지 한 덩어리로 묶여 morph 이름이 옛 DOM에 못 실린다 (#4)
  const [pending, setPending] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const fired = useRef(false);

  // 초안 없음·손상·단계 2개 미만이면 빌더로 (REQ-CARD-001 AC-2 — 2.0 빌더 `/create`)
  useEffect(() => {
    const d = loadDraft();
    if (!d || d.steps.length < LIMITS.steps.min) {
      router.replace("/create");
      return;
    }
    // 홈 복귀 시 배너 없이 즉시 복원 (SCR-001 §6) — 링크 클릭과 브라우저 뒤로가기를 한 번에 덮는다
    markResume();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소는 마운트 후 1회만 읽는다
    setDraft(d);
    // OAuth 복귀(save=1)는 재진입이라 중복 발화 제외 (REQ-CARD-005 AC-1)
    const returning = new URLSearchParams(window.location.search).get("save") === "1";
    setAutoSave(returning);
    // 게이트 충족분만 — 저장할 수 없는 초안까지 세면 로그인 벽 비용 분모가 부푼다 (PRD-15)
    if (!returning && validateWorkflow(d).ok) track("card_preview", { step_count: d.steps.length });
  }, [router]);

  // 오프라인이면 저장 차단 (REQ-CARD-004 AC-4)
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    addEventListener("online", sync);
    addEventListener("offline", sync);
    return () => {
      removeEventListener("online", sync);
      removeEventListener("offline", sync);
    };
  }, []);

  const save = useCallback(
    async (d: Draft) => {
      setPending(true);
      const r = await saveWorkflow(d, d.editId);
      if (r.ok) {
        clearDraft(); // 저장 성공 = 초안 폐기 (BR-019)
        // EVT-CARD-001·003 파라미터 (PRD-15) — 소급 불가라 발화 때 전부 싣는다
        track(
          d.editId ? "card_edit" : "card_create",
          d.editId
            ? { workflow_id: r.id }
            : {
                step_count: d.steps.length,
                is_public: d.is_public,
                has_situation: Boolean(d.situation?.trim()),
              },
        );
        toast.success("저장했어요 — 이제 공유할 수 있어요");
        setSavedId(r.id); // morph 이름을 먼저 커밋하고 전환 (ANIMATION.md #4)
        router.push(`/me/cards/${r.id}`); // 작성자 전용 상세 — 비공개 카드도 열린다 (공개 상세는 정적)
        return; // pending 유지 — 전환 중 재클릭 방지
      }
      setPending(false);
      // 수정 대상이 사라졌으면 초안의 editId를 떼어 다음 시도가 새 카드로 가게 한다.
      // 자동 재시도는 하지 않는다 — 수정을 의도했는데 말없이 새 카드가 생기면 안 된다 (ERR-CARD-006)
      if (r.code === "ERR-CARD-006") {
        const fresh = { ...d, editId: undefined };
        setDraft(fresh);
        saveDraft(fresh);
      }
      toast.error(ERROR_COPY[r.code] ?? GATE_COPY);
    },
    [router],
  );

  // 로그인 왕복 복귀 후 자동 저장 — 1회만 (REQ-CARD-004 AC-1)
  useEffect(() => {
    if (!autoSave || !draft || !loggedIn || fired.current) return;
    if (!validateWorkflow(draft).ok) return; // 왕복 사이 초안이 무너진 경우
    fired.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- OAuth 복귀 자동 저장은 의도된 1회 부작용
    save(draft);
  }, [autoSave, draft, loggedIn, save]);

  // 완성 연출 (ANIMATION.md #2) — 초안 로드 직후 1회만, reduce면 등록 안 함
  const cardRef = useRef<HTMLDivElement>(null);
  const played = useRef(false);
  useEffect(() => {
    if (!draft || played.current || !cardRef.current) return;
    played.current = true;
    const mm = gsap.matchMedia(cardRef);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .from(cardRef.current, { scale: 0.96, opacity: 0, duration: 0.5 })
        .from("[data-rail]", { opacity: 0, duration: 0.3, stagger: 0.06 }, 0.15);
    });
    return () => mm.revert();
  }, [draft]);

  // 스와치·스위치 변경은 초안에 즉시 반영 — OAuth 왕복 뒤에도 남아야 한다 (BR-019)
  const patch = (next: Partial<Draft>) => {
    if (!draft) return;
    const merged = { ...draft, ...next };
    setDraft(merged);
    saveDraft(merged);
  };

  // Loading — 초안을 읽기 전 1프레임. 서버 HTML이 이 골격이라 로드 후 화면과 같은 박스를 차지해야 한다 (SCR-003 §4)
  if (!draft) {
    return (
      // key — 실제 화면과 같은 div 트리라 React가 노드를 재사용하면 골격의 링크 자리 노드가 버튼 줄로 바뀌며
      // "이동"으로 집계된다(390px CLS 0.0055 실측). 키가 다르면 새로 마운트돼 이동이 아니다
      <div key="skeleton" aria-busy="true" className="mt-8 lg:grid lg:grid-cols-[560px_minmax(0,1fr)] lg:items-start lg:gap-10">
        <div className={SCALE}>
          <Skeleton className={cn(FRAME, "rounded-xl")} aria-hidden />
        </div>
        <div className="mt-8 lg:mt-0">
          {/* div — Skeleton이 div라 p 안에 두면 브라우저가 p를 끊어 hydration 불일치(#418)가 난다 */}
          <div className="flex items-center gap-3 text-sm">
            <Skeleton className="h-[18.4px] w-8 rounded-full" aria-hidden />
            <span>{PUBLIC_LABEL}</span>
          </div>
          <Skeleton className="mt-4 h-11 w-full rounded-md sm:w-36" aria-hidden />
          {/* 복귀 링크와 같은 박스 — mt-1 + py-2.5 + text-sm 행간 1.75(24.5px) = 48.5px */}
          <div className="mt-1 py-2.5">
            <Skeleton className="h-[24.5px] w-28" aria-hidden />
          </div>
        </div>
      </div>
    );
  }

  const gate = validateWorkflow(draft).ok;

  return (
    <div className="mt-8 lg:grid lg:grid-cols-[560px_minmax(0,1fr)] lg:items-start lg:gap-10">
      {/* EL-CARD-002 미리보기 — 조판은 560×700 고정, 좁은 화면은 scale로만 축소 */}
      <div className={SCALE}>
        {/* 수정=editId, 신규=저장 직후 id로 상세와 morph 페어링 (ANIMATION.md #4) */}
        <CardTransition id={draft.editId ?? savedId ?? "preview"}>
          {/* mx-auto — 없으면 남는 폭이 전부 오른쪽에 몰린다 (/workflows와 동일) */}
          <div ref={cardRef} className={cn(FRAME, "overflow-hidden")}>
            <div className="origin-top-left [transform:scale(var(--s))]">
              <WorkflowCard workflow={draft} handle={handle} />
            </div>
          </div>
        </CardTransition>
      </div>

      <div className="mt-8 lg:mt-0">
        {/* EL-CARD-011 공개 스위치 — 기본 켜짐 (BR-017) */}
        <div>
          <Label className="font-normal flex items-center gap-3 text-sm">
            <Switch
              checked={draft.is_public}
              onCheckedChange={(v) => patch({ is_public: v })}
              aria-label="라이브러리에 공개"
            />
            <span>{PUBLIC_LABEL}</span>
          </Label>
          {!draft.is_public && (
            <p className="mt-2 text-sm leading-[1.75] text-muted-foreground">
              비공개 카드는 나만 볼 수 있어요 — 링크로도, 검색으로도 열리지 않아요
            </p>
          )}
        </div>

        {/* EL-CARD-013 게이트 안내 (ERR-CARD-001) */}
        {!gate && <p className="mt-6 text-sm leading-[1.75] text-muted-foreground">{GATE_COPY}</p>}

        {/* EL-CARD-012 저장 — 비로그인은 GitHub 왕복 후 자동 저장 (BR-016) */}
        <div className="mt-4">
          {loggedIn ? (
            <Button
              size="lg"
              onClick={() => save(draft)}
              disabled={!gate || !online || pending}
              className="h-11 w-full px-6 sm:w-auto"
            >
              {/* 수정 흐름의 최종 지점 — 여기가 "완료"임이 보여야 한다 (CPY-CARD-020) */}
              {pending ? "저장 중…" : draft.editId ? "수정 완료" : "저장하기"}
            </Button>
          ) : (
            <form action={signInWithGitHub}>
              <input type="hidden" name="next" value="/card?save=1" />
              <Button size="lg" type="submit" disabled={!gate || !online} className="h-11 w-full px-6 sm:w-auto">
                GitHub으로 로그인하고 저장
              </Button>
            </form>
          )}
        </div>

        {/* EL-CARD-014 복귀 링크 — 초안 유지 + 수정 중이면 URL에도 남긴다.
            빌더의 문구·스크롤은 URL `?edit=` 기준이라 떼면 생성 모드로 보인다 (§6 뒤로가기) */}
        <Link
          href={draft.editId ? `/create?edit=${draft.editId}` : "/create"}
          className="mt-1 inline-block py-2.5 text-sm leading-[1.75] text-muted-foreground underline underline-offset-4"
        >
          돌아가서 수정하기
        </Link>
      </div>
    </div>
  );
}
