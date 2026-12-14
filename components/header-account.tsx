"use client";

import Link from "next/link";
import { NAV } from "@/lib/site";
import { signInWithGitHub } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import MobileNav from "@/components/mobile-nav";
import UserMenu from "@/components/user-menu";
import { useViewer } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";

// 헤더의 로그인 상태 부분만 클라이언트에서 그린다.
// 서버에서 쿠키를 읽으면 모든 페이지가 요청마다 렌더돼 CDN 캐시를 못 쓰고, 첫 방문이 함수 콜드 스타트(~2초)를 기다린다 (2026-12-14).
// 세션 확인 전(undefined)에는 로그인 버튼을 자리만 차지하게 숨겨 둔다 — 로그인 사용자에게 버튼이 번쩍이지 않게.
function useHandle() {
  const viewer = useViewer();
  return viewer === undefined ? undefined : (viewer?.handle ?? null);
}

function LoginForm({ className }: { className?: string }) {
  return (
    <form action={signInWithGitHub} className={className}>
      <input type="hidden" name="next" value="/" />
      {/* soft — 페이지 주 CTA(solid)보다 한 단계 낮다 */}
      <Button type="submit" size="lg" variant="soft">
        GitHub으로 로그인
      </Button>
    </form>
  );
}

const pending = "invisible";

export function DesktopAccount() {
  const handle = useHandle();
  return (
    <>
      {handle &&
        NAV.filter((n) => n.auth).map((n) => (
          <Link key={n.href} href={n.href} className="rounded-md px-2 py-1.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
            {n.label}
          </Link>
        ))}
      {/* 계정 항목은 @핸들 아래로 접는다 (2026-08-28) */}
      {handle ? <UserMenu handle={handle} /> : <LoginForm className={cn("ml-1", handle === undefined && pending)} />}
    </>
  );
}

export function MobileAccount() {
  const handle = useHandle();
  return (
    <>
      {/* 로그인은 전환의 핵심이라 시트에 숨기지 않는다 */}
      {!handle && <LoginForm className={cn(handle === undefined && pending)} />}
      <MobileNav handle={handle ?? undefined} />
    </>
  );
}
