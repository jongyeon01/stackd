import { createClient } from "@supabase/supabase-js";

// 공개 데이터 전용 — 쿠키를 읽지 않아 페이지를 정적(ISR)으로 미리 만들 수 있다.
// anon 키라 RLS가 공개 행만 돌려준다. 세션이 필요한 조회는 lib/supabase/server.ts.
export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
