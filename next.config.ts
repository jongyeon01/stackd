import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  poweredByHeader: false, // x-powered-by 제거 (PT-02)
  // 전역 보안 응답 헤더 (PT-01) — 클릭재킹·MIME 스니핑 방어
  // 구 수정 링크 `/?edit=` → 빌더 (PRD-04 v3, 2.0). 페이지에서 searchParams를 읽지 않으려고 여기서 처리
  async redirects() {
    return [
      {
        source: "/",
        has: [{ type: "query", key: "edit", value: "(?<edit>.+)" }],
        destination: "/create?edit=:edit",
        permanent: false,
      },
    ];
  },
  async headers() {
    return [
      // 탐색은 ?q·topic·page 조합이 무한해 미리 만들 수 없다 → CDN에 60초 캐시, 만료 후엔 이전 결과를 먼저 주고 뒤에서 갱신.
      // 첫 방문이 함수 콜드 스타트를 기다리지 않게 (2026-12-14). 대가: 관리자 숨김이 목록에서 최대 ~60초 늦게 빠진다(상세는 즉시)
      {
        source: "/workflows",
        headers: [{ key: "Vercel-CDN-Cache-Control", value: "max-age=60, stale-while-revalidate=86400" }],
      },
      {
        source: "/:path*{/}?",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

// 소스맵 업로드는 토큰이 있을 때만 — 없는 환경에서 빌드가 깨지지 않게 감싼다
export default process.env.SENTRY_AUTH_TOKEN
  ? withSentryConfig(nextConfig, {
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      silent: !process.env.CI, // 업로드 로그는 CI에서만
    })
  : nextConfig;
