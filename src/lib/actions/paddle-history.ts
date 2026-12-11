"use server";

import { createHash } from "node:crypto";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MAX_ITEMS, MAX_QTY, fingerprintSource, parseSku } from "@/lib/paddle/parse-sheet";

type Result = { ok: true; message: string } | { ok: false; message: string };

const inputSchema = z.object({
  shipped_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "발송일을 입력해주세요"),
  facility_id: z.string().uuid().nullable().optional(),
  recipient_name: z.string().trim().max(100, "받는 곳 이름은 100자 이하로 적어주세요").optional().or(z.literal("")),
  purpose: z.enum(["opening", "demo", "replacement", "event", "other"]),
  notes: z.string().max(500, "메모는 500자 이하로 적어주세요").optional().or(z.literal("")),
  // 브라우저가 엑셀에서 뽑은 "품목 이름·수량"만 받는다. 수취인·연락처·주소는 받을 방법 자체가 없다.
  items: z
    .array(
      z.object({
        product_name: z.string().trim().min(1).max(200),
        qty: z.number().int().min(1).max(MAX_QTY),
      })
    )
    .min(1, "올릴 품목이 없습니다")
    .max(MAX_ITEMS, `품목은 ${MAX_ITEMS}개까지 올릴 수 있습니다`),
});

/** 엑셀에서 읽은 품목·수량을 지급 이력으로 저장한다. 같은 받는 곳·날짜·품목·수량이면 두 번째는 막는다. */
export async function importPaddleGift(input: unknown): Promise<Result> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.errors.map((e) => e.message).join(", ") };
  const d = parsed.data;

  const supabase = createClient();

  let recipient = d.recipient_name?.trim() ?? "";
  if (d.facility_id) {
    const { data: fac } = await supabase.from("facilities").select("name").eq("id", d.facility_id).maybeSingle();
    if (!fac) return { ok: false, message: "선택한 시설을 찾을 수 없습니다." };
    recipient = fac.name;
  }
  if (!recipient) return { ok: false, message: "받는 곳(시설 또는 단체명)을 입력해주세요." };

  const fingerprint = createHash("sha256").update(fingerprintSource(recipient, d.shipped_on, d.items)).digest("hex");
  const totalQty = d.items.reduce((s, i) => s + i.qty, 0);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: batch, error: batchErr } = await supabase
    .from("paddle_gift_batches")
    .insert({
      shipped_on: d.shipped_on,
      recipient_name: recipient,
      facility_id: d.facility_id ?? null,
      purpose: d.purpose,
      notes: d.notes || null,
      fingerprint,
      item_count: d.items.length,
      total_qty: totalQty,
      created_by: user?.id ?? null,
    })
    .select("id")
    .single();
  if (batchErr) {
    if (batchErr.code === "23505") {
      return { ok: false, message: "같은 받는 곳·날짜·품목·수량의 기록이 이미 있습니다. 중복으로 올리지 않았습니다." };
    }
    return { ok: false, message: batchErr.message };
  }

  const { error: itemsErr } = await supabase.from("paddle_gift_items").insert(
    d.items.map((i, idx) => ({
      batch_id: batch.id,
      line_no: idx + 1,
      sku: parseSku(i.product_name),
      product_name: i.product_name,
      qty: i.qty,
    }))
  );
  if (itemsErr) {
    // 품목 저장이 실패하면 반쯤 올라간 기록이 남지 않게 지운다.
    await supabase.from("paddle_gift_batches").delete().eq("id", batch.id);
    return { ok: false, message: itemsErr.message };
  }

  revalidatePath("/paddle-history");
  if (d.facility_id) revalidatePath(`/facilities/${d.facility_id}`);
  return { ok: true, message: `${recipient}에 ${d.items.length}개 품목(총 ${totalQty}개)을 기록했습니다.` };
}

/** 발송 1건(품목 포함)을 지운다. 잘못 올렸을 때 되돌리는 방법이며, 지운 뒤에는 같은 엑셀을 다시 올릴 수 있다. */
export async function deletePaddleGiftBatch(id: string) {
  const supabase = createClient();
  const { data: row } = await supabase.from("paddle_gift_batches").select("facility_id").eq("id", id).maybeSingle();
  const { error } = await supabase.from("paddle_gift_batches").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/paddle-history");
  if (row?.facility_id) revalidatePath(`/facilities/${row.facility_id}`);
  redirect("/paddle-history");
}
