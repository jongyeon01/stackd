import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// 매 요청마다 Supabase 세션 토큰 갱신 → 갱신된 쿠키를 응답에 기록 (리다이렉트·DB 조회 없음)
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // 응답 생성 전에 호출해야 refresh된 세션이 쿠키에 반영됨
  await supabase.auth.getClaims();

  return response;
}

export const config = {
  // 서버에서 세션을 읽는 동적 경로만. 정적 공개 페이지(/·/privacy·/terms)는 제외한다 —
  // proxy는 CDN 캐시보다 먼저 실행돼, 걸려 있으면 정적 HTML도 함수 콜드 스타트를 기다린다 (2026-12-14).
  // 공개 페이지의 토큰 갱신은 브라우저 Supabase 클라이언트(header-account)가 맡는다.
  matcher: [
    "/me/:path*",
    "/settings/:path*",
    "/create/:path*",
    "/admin/:path*",
    "/card",
    "/card-detail/:path*",
    "/workflows/:path*",
    "/auth/:path*",
  ],
};
