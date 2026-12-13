import { ImageResponse } from "next/og";
import { CardOg, type CardOgData, DEFAULT_OG_FONTS, DefaultOg, OG_SIZE } from "@/lib/og";
import { createClient } from "@/lib/supabase/server";

// GET /api/og?id={id}&v={updated_at epoch}&d={OG_DESIGN} — 공개 카드의 동적 OG (PRD-06 · REQ-WF-007)
// v·d는 캐시 버스팅 전용이라 읽지 않는다 (URL 생성은 lib/site.ts cardOgPath). 실패·미존재·비공개·hidden은 전부 기본 이미지 200 (ERR-OG-001)

type Row = { title: string; situation_short: string };

type Font = { name: string; data: ArrayBuffer; weight: 700; style: "normal" };
type Payload = { d: CardOgData; fonts: Font[] };

// 구형 UA로 요청해야 Google이 woff2가 아닌 포맷을 준다 — Satori는 ttf·otf·woff만 읽는다
const LEGACY_UA = "Mozilla/5.0 (Windows NT 6.1) AppleWebKit/537.36 Chrome/40.0 Safari/537.36";

// 그 카드에 실제로 쓰인 글자만 받아온다 (OQ-003 판정) — 완성형 전체는 500KB 번들 상한을 넘는다
async function subsetFont(family: string, weight: number, text: string) {
  const url = `https://fonts.googleapis.com/css2?family=${family}:wght@${weight}&text=${encodeURIComponent(text)}`;
  const css = await fetch(url, { headers: { "User-Agent": LEGACY_UA } }).then((r) => r.text());
  const src = /src:\s*url\((https:\/\/[^)]+)\)/.exec(css)?.[1];
  if (!src) throw new Error("google fonts css 파싱 실패");
  return fetch(src).then((r) => r.arrayBuffer());
}

// 조회·폰트만 담당 — JSX는 여기서 만들지 않는다.
// 렌더 오류는 스트리밍이라 try/catch가 못 잡는다 (react-hooks/error-boundaries가 경고하는 함정)
async function load(id: string): Promise<Payload | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("workflows")
      .select("title, situation_short")
      .eq("id", id)
      .eq("is_public", true)
      .eq("hidden", false)
      .maybeSingle();
    if (!data) return null;

    const wf = data as Row;
    // 그 카드에 쓰인 글자만 서브셋으로 — 제목·보조 줄 모두 Sans 700 한 벌
    const font = await subsetFont("IBM+Plex+Sans+KR", 700, `${wf.title}${wf.situation_short}`);

    return {
      d: { title: wf.title, situation: wf.situation_short },
      fonts: [{ name: "Sans", data: font, weight: 700, style: "normal" }],
    };
  } catch {
    return null; // ERR-OG-001 — 폰트 fetch 실패 포함
  }
}

const fallback = () =>
  new ImageResponse(<DefaultOg />, {
    ...OG_SIZE,
    fonts: DEFAULT_OG_FONTS, // 번들 내장 서브셋 — 폰트 fetch가 죽어서 온 폴백이라 네트워크를 또 타면 안 된다
    headers: { "cache-control": "public, max-age=3600" }, // 폴백은 짧게 — 복구되면 곧 정상 이미지로
  });

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[0-9a-f]{8}$/.test(id)) return fallback(); // BR-023

  const p = await load(id);
  if (!p) return fallback();

  return new ImageResponse(
    <CardOg d={p.d} />,
    {
      ...OG_SIZE,
      fonts: p.fonts,
      // v= 버스팅이 있으므로 길게 — 내용이 바뀌면 updated_at이 바뀌고 URL도 바뀐다 (PRD-05)
      headers: { "cache-control": "public, max-age=31536000, immutable" },
    },
  );
}
