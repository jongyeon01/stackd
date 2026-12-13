// OG 공용 — 정적 기본 이미지(app/opengraph-image.tsx)와 /api/og가 같은 3단 구조를 쓴다
// 로고 록업 → 굵은 헤드라인 → 굵은 회색 한 줄, 흰 지면 가운데 정렬 (2026-12-13 사용자 결정).
// 가운데 정렬인 이유: KakaoTalk의 2:1 강제 크롭에도 내용이 가운데 남는다.
// 채팅 미리보기(~250pt, 0.208배)에서 보조 줄도 9pt 이상이 되도록 46px 이상
// 카드와 동일한 고정 팔레트 (workflow-card.tsx · DESIGN.md §카드 고정 팔레트)

import type { ReactNode } from "react";
import { TAGLINE_FONT } from "@/lib/og-font";
import { LOGO } from "@/lib/og-wordmark";

export const OG_SIZE = { width: 1200, height: 630 };
const INK = "#111419";
const SURFACE = "#ffffff";
const MUTED = "#656972"; // 흰 지면 위 5.5:1

// DefaultOg 렌더에 반드시 같이 넘긴다 — 문구가 한글이라 폰트가 없으면 통째로 빈칸이 된다.
// 호출부가 2곳(정적 OG·/api/og 폴백)이라 각자 넘기게 두면 한쪽을 빠뜨린다
export const DEFAULT_OG_FONTS = [
  { name: "Sans", data: TAGLINE_FONT, weight: 700 as const, style: "normal" as const },
];

// 어절 단위로 끊는 헤드라인. Satori의 keep-all은 숫자와 한글 사이("3주", "2단계")를 끊어 버려서
// (2026-12-13 렌더 확인) 어절마다 줄바꿈 없는 덩어리로 놓고 flex wrap으로 줄을 만든다.
// 한 줄보다 긴 어절만 그 안에서 글자 단위로 끊는다
function Headline({ text, fontSize, maxChars }: { text: string; fontSize: number; maxChars: number }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width: "100%",
        fontSize,
        lineHeight: 1.25,
        letterSpacing: "-0.025em",
        marginTop: 40,
      }}
    >
      {text.split("\n").map((line, li) => (
        // "\n"은 강제 줄바꿈 — 줄마다 전체 폭 행을 차지해 다음 줄이 새 행에서 시작한다
        <div key={li} style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: fontSize * 0.28, width: "100%" }}>
          {line.split(/\s+/).map((w, i) => (
            <div key={i} style={w.length > maxChars ? { wordBreak: "break-all", textAlign: "center" } : { whiteSpace: "nowrap" }}>
              {w}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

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
        alignItems: "center",
        justifyContent: "center",
        padding: "0 100px",
        fontFamily: "Sans",
        fontWeight: 700,
        textAlign: "center",
      }}
    >
      {/* 로고는 PNG만 (CLAUDE.md) — 헤더와 같은 록업 449×134, 원본보다 작게만 그린다 */}
      {/* eslint-disable-next-line @next/next/no-img-element -- Satori는 next/image를 못 읽는다 */}
      <img src={LOGO} width={268} height={80} alt="" />
      {headline}
      <div style={{ fontSize: 46, color: MUTED, lineHeight: 1.3, marginTop: 36 }}>{sub}</div>
    </div>
  );
}

// ERR-OG-001 폴백 겸 사이트 기본 OG — DEFAULT_OG_FONTS와 세트로만 쓴다
// 문구를 고치면 lib/og-font.ts 서브셋도 다시 받아야 한다 — 없는 글자는 빈칸으로 나온다
export const DEFAULT_OG_COPY = {
  headline: "코딩 에이전트,\n어떻게 활용하고 있나요?",
  sub: "개발자들의 AI 워크플로우 찾고 내 것으로 만들기",
};

export function DefaultOg() {
  return (
    <OgFrame
      headline={<Headline text={DEFAULT_OG_COPY.headline} fontSize={100} maxChars={10} />}
      sub={DEFAULT_OG_COPY.sub}
    />
  );
}

// 카드 동적 OG(/api/og) 본체 — 조회·폰트는 라우트가, 그림은 여기서 (fonts: Sans 700)
// 도구 체인·@핸들은 og:title/description 텍스트로 미리보기 아래에 따로 나온다 (PRD-06 개정 2026-12-13)
export type CardOgData = { title: string; situation: string };

export function CardOg({ d }: { d: CardOgData }) {
  // 80px 한 줄 = 한글 약 14자(렌더 실측). 제목 상한 30자(BR-010)면 어절 단위로도 최대 3줄 —
  // 4줄이 되려면 이웃 어절 쌍이 둘 다 한 줄을 넘어야 해서 공백 빼고 28자 이상이 필요하다
  return <OgFrame headline={<Headline text={d.title} fontSize={80} maxChars={14} />} sub={d.situation} />;
}
