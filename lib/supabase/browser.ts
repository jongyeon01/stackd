"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

// 브라우저용 Supabase 클라이언트 — @supabase/ssr이 브라우저에서 싱글턴으로 돌려준다
export function browserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

export type Viewer = { uid: string; handle: string | null } | null;

// 정적 페이지에서 "지금 보는 사람"을 브라우저에서 확인한다. undefined = 확인 중, null = 비로그인.
// 표시용이라 getSession(쿠키 읽기)으로 충분하다 — 권한 판단은 서버 액션·RLS가 한다
export function useViewer(): Viewer | undefined {
  const [viewer, setViewer] = useState<Viewer | undefined>(undefined);

  useEffect(() => {
    const supabase = browserClient();
    const read = (s: { user: { id: string; user_metadata?: { user_name?: string } } } | null) =>
      setViewer(s ? { uid: s.user.id, handle: s.user.user_metadata?.user_name ?? null } : null);
    supabase.auth.getSession().then(({ data }) => read(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => read(s));
    return () => data.subscription.unsubscribe();
  }, []);

  return viewer;
}
