import Link from "next/link";
import { NAV } from "@/lib/site";
import Image from "next/image";
import markHeader from "@/app/mark-header.png";
import { DesktopAccount, MobileAccount } from "@/components/header-account";

// 헤더 로고 기준 크기(데스크톱). 너비는 파일 비율(여백 없는 록업)에서 계산
// 높이 40 = 워드마크 x-height 15.5px, 헤더 72px 안 위아래 여백 16
const LOGO_H = 40;
const LOGO_W = Math.round((LOGO_H * markHeader.width) / markHeader.height);

// 공통 헤더 — 로고 / 라이브러리 / 로그인 or 내 카드·설정 (PRD-04 사이트맵)
// 서버에서 쿠키를 읽지 않는다 — 로그인 상태는 header-account(클라이언트)가 그려 공개 페이지가 정적으로 남는다
export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-sm">
      <div className="container-page flex h-16 items-center justify-between gap-4 md:h-18">
        {/* 로고 = mark-header PNG 1장(마크+워드마크 록업). 접근명은 링크 aria-label */}
        <Link
          href="/"
          aria-label="Stackd 홈"
          className="flex items-center rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Image
            src={markHeader}
            alt=""
            width={LOGO_W}
            height={LOGO_H}
            priority
            // 로고 높이 32·36·40(모바일·태블릿·데스크톱), 가로는 w-auto로 파일 비율을 따른다
            className="h-8 w-auto md:h-9 lg:h-10"
          />
        </Link>

        {/* 데스크톱 내비 — lg 이상. 공개 링크는 서버 HTML, 계정 항목은 UserMenu 안 */}
        <nav aria-label="주요" className="hidden items-center gap-1 text-sm lg:flex">
          {/* 2.0 헤더 = 탐색 / 워크플로우 만들기 / 내 보관함(로그인) (PRD-04 v3) */}
          {NAV.filter((n) => !n.auth).map((n) => (
            <Link key={n.href} href={n.href} className="rounded-md px-2 py-1.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
              {n.label}
            </Link>
          ))}

          <DesktopAccount />
        </nav>

        {/* 모바일·태블릿 — lg 미만. 로그인은 전환의 핵심이라 시트에 숨기지 않는다 */}
        <div className="flex items-center gap-1 lg:hidden">
          <MobileAccount />
        </div>
      </div>
    </header>
  );
}
