"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";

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
      // 버튼 지면 없이 텍스트 링크 — hover는 글자색만. h-11은 터치 타깃(44px) 확보용
      className="mb-2 inline-flex h-11 items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground [&_svg]:size-4"
    >
      <ChevronLeft aria-hidden />
      뒤로
    </Link>
  );
}
