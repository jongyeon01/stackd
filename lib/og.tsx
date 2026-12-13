// OG 공용 — 정적 기본 이미지(app/opengraph-image.tsx)와 /api/og가 같은 3단 구조를 쓴다
// 워드마크 → 굵은 헤드라인 → 굵은 회색 한 줄, 흰 지면 왼쪽 정렬 (2026-12-13 사용자 레퍼런스).
// 치수는 레퍼런스 캡처를 1200폭으로 환산한 값 — 채팅 미리보기(~250pt, 0.208배)에서 보조 줄도 9pt 이상
// 카드와 동일한 고정 팔레트 (workflow-card.tsx · DESIGN.md §카드 고정 팔레트)

import type { ReactNode } from "react";
import { TAGLINE_FONT } from "@/lib/og-font";
import { WORDMARK } from "@/lib/og-wordmark";

export const OG_SIZE = { width: 1200, height: 630 };
const INK = "#111419";
const SURFACE = "#ffffff";
const MUTED = "#656972"; // 흰 지면 위 5.5:1

// DefaultOg 렌더에 반드시 같이 넘긴다 — 문구가 한글이라 폰트가 없으면 통째로 빈칸이 된다.
// 호출부가 2곳(정적 OG·/api/og 폴백)이라 각자 넘기게 두면 한쪽을 빠뜨린다
export const DEFAULT_OG_FONTS = [
  { name: "Sans", data: TAGLINE_FONT, weight: 700 as const, style: "normal" as const },
];

// Satori 제약: 자식이 2개 이상인 요소는 display:flex 필수, 텍스트는 항상 자식 1개로 넘긴다
function OgFrame({ headline, sub }: { headline: ReactNode; sub: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: SURFACE,
        color: INK,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "0 112px 0 123px",
        fontFamily: "Sans",
        fontWeight: 700,
      }}
    >
      {/* 로고는 PNG만 (CLAUDE.md) — 633×157 원본 비율, 원본보다 작게만 그린다 */}
      {/* eslint-disable-next-line @next/next/no-img-element -- Satori는 next/image를 못 읽는다 */}
      <img src={WORDMARK} width={218} height={54} alt="" />
      {headline}
      <div style={{ fontSize: 46, color: MUTED, lineHeight: 1.3, marginTop: 40 }}>{sub}</div>
    </div>
  );
}

// ERR-OG-001 폴백 겸 사이트 기본 OG — DEFAULT_OG_FONTS와 세트로만 쓴다
// 문구를 고치면 lib/og-font.ts 서브셋도 다시 받아야 한다 — 없는 글자는 빈칸으로 나온다
export function DefaultOg() {
  return (
    <OgFrame
      headline={
        <div style={{ display: "flex", flexDirection: "column", fontSize: 100, lineHeight: 1.3, letterSpacing: "-0.03em", marginTop: 48 }}>
          <div>내 AI 워크플로우를</div>
          <div>카드 한 장으로</div>
        </div>
      }
      sub="개발자들의 AI 워크플로우 찾고 내 것으로 만들기"
    />
  );
}

// 카드 동적 OG(/api/og) 본체 — 조회·폰트는 라우트가, 그림은 여기서 (fonts: Sans 700)
// 도구 체인·@핸들은 og:title/description 텍스트로 미리보기 아래에 따로 나온다 (PRD-06 개정 2026-12-13)
export type CardOgData = { title: string; situation: string };

export function CardOg({ d }: { d: CardOgData }) {
  // 80px 한 줄 = 한글 약 14자(렌더 실측). 제목 상한 30자(BR-010)면 keep-all로도 최대 3줄 —
  // 4줄이 되려면 이웃 어절 쌍이 둘 다 한 줄을 넘어야 해서 공백 빼고 28자 이상이 필요하다
  // keep-all은 띄어쓰기에서만 끊으므로 한 줄보다 긴 어절이 있을 때만 글자 단위로
  const longWord = d.title.split(/\s+/).some((w) => w.length > 14);
  return (
    <OgFrame
      headline={
        <div
          style={{
            fontSize: 80,
            lineHeight: 1.25,
            letterSpacing: "-0.025em",
            marginTop: 40,
            wordBreak: longWord ? "break-all" : "keep-all",
          }}
        >
          {d.title}
        </div>
      }
      sub={d.situation}
    />
  );
}
