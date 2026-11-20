"use server";

import { createClient } from "@/lib/supabase/server";
import { sanitizeSavedCartLines, type SavedCartLine } from "@/lib/utils/saved-cart";

type SaveResult = { ok: true } | { ok: false; message: string };

/**
 * 딜러 본인의 장바구니를 서버에 저장한다(자동 저장에서 호출). 담긴 상품이
 * 없으면 저장된 행을 지운다. 가격·재고는 저장하지 않는다 — 품목·수량·데모구매
 * 여부만. 로그인한 딜러 본인 행만 건드린다(RLS 0085가 한 번 더 막는다).
 */
export async function saveDealerCart(items: SavedCartLine[]): Promise<SaveResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "로그인이 필요합니다." };

  const { data: profile } = await supabase.from("profiles").select("dealer_id").eq("id", user.id).single();
  if (!profile?.dealer_id) return { ok: false, message: "계정에 연결된 딜러 정보가 없습니다." };

  const lines = sanitizeSavedCartLines(items);

  if (lines.length === 0) {
    const { error } = await supabase.from("dealer_saved_carts").delete().eq("user_id", user.id);
    return error ? { ok: false, message: error.message } : { ok: true };
  }

  const { error } = await supabase.from("dealer_saved_carts").upsert(
    {
      user_id: user.id,
      dealer_id: profile.dealer_id,
      items: lines,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );
  return error ? { ok: false, message: error.message } : { ok: true };
}
