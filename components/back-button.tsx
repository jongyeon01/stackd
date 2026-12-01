"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

// 상세 → 들어온 화면(/me·홈·검색 결과)으로 복귀. 앱 안에서 온 기록이 없으면(직접 진입·외부 유입·JS 전) 라이브러리로 가는 실링크
// history.length는 새 탭 페이지·외부 사이트까지 세서 앱 밖으로 나간다(실측) — 같은 출처 기록만 보는 Navigation API로 판단
// ponytail: Navigation API 미지원 브라우저는 항상 /workflows로 간다 — 지원 범위가 문제 되면 내부 이동 추적 추가
export default function BackButton() {
  const router = useRouter();
  return (
    <Link
      href="/workflows"
      onClick={(e) => {
        const nav = (window as Window & { navigation?: { canGoBack: boolean } }).navigation;
        if (!nav?.canGoBack) return;
        e.preventDefault();
        router.back();
      }}
      // -ml-3 = ghost 패딩만큼 당겨 아이콘을 컨테이너 좌측 축에 맞춘다
      className={buttonVariants({ variant: "ghost", className: "-ml-3 mb-2 h-11 px-3 text-muted-foreground hover:text-foreground" })}
    >
      <ChevronLeft aria-hidden />
      뒤로
    </Link>
  );
}
