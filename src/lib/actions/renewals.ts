"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { RENEWAL_STATUSES, isRenewalStatus, stepStatus, type RenewalStatus } from "@/lib/partner/renewal";

const ymd = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "날짜 형식이 올바르지 않습니다")
  .optional()
  .or(z.literal(""));

const yearSchema = z.coerce.number().int().min(2026).max(2100);

const renewalSchema = z.object({
  status: z.enum(RENEWAL_STATUSES),
  notified_on: ymd,
  notified_via: z.enum(["email", "kakao", "phone", "other"]).optional().or(z.literal("")),
  applied_on: ymd,
  contract_submitted_on: ymd,
  new_term_start: ymd,
  new_term_end: ymd,
  memo: z.string().max(1000, "메모는 1000자 이하로 적어주세요").optional().or(z.literal("")),
});

async function currentUserId() {
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

/** 시설 × 연도 행이 없으면 만들고, 있으면 고친다. */
async function upsertRenewal(facilityId: string, year: number, patch: Record<string, unknown>) {
  const supabase = createClient();
  const { error } = await supabase
    .from("facility_renewals")
    .upsert(
      { facility_id: facilityId, renewal_year: year, ...patch, updated_by: await currentUserId(), updated_at: new Date().toISOString() },
      { onConflict: "facility_id,renewal_year" }
    );
  if (error) throw new Error(error.message);
}

/** 수정 창에서 저장. 상태는 아무 값으로나 바꿀 수 있어서 잘못 눌러도 언제든 되돌릴 수 있다. */
export async function saveRenewal(facilityId: string, year: number, formData: FormData) {
  const parsed = renewalSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) throw new Error(parsed.error.errors.map((e) => e.message).join(", "));
  const d = parsed.data;
  await upsertRenewal(facilityId, year, {
    status: d.status,
    notified_on: d.notified_on || null,
    notified_via: d.notified_via || null,
    applied_on: d.applied_on || null,
    contract_submitted_on: d.contract_submitted_on || null,
    new_term_start: d.new_term_start || null,
    new_term_end: d.new_term_end || null,
    memo: d.memo || null,
  });
  revalidatePath("/renewals");
  redirect(`/renewals?year=${year}`);
}

/** 목록의 "다음 단계 / 이전 단계" 버튼. 단계가 올라가면 해당 날짜 칸을 오늘로 채운다(이미 있으면 그대로). */
export async function stepRenewal(facilityId: string, year: number, direction: "next" | "prev") {
  const supabase = createClient();
  const { data: row } = await supabase
    .from("facility_renewals")
    .select("status, notified_on, applied_on, contract_submitted_on")
    .eq("facility_id", facilityId)
    .eq("renewal_year", year)
    .maybeSingle();

  const current: RenewalStatus = row && isRenewalStatus(row.status) ? row.status : "not_started";
  const target = stepStatus(current, direction);
  if (!target) return; // 더 갈 곳이 없으면 아무것도 바꾸지 않는다.

  const today = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10); // 한국 날짜
  const patch: Record<string, unknown> = { status: target };
  if (direction === "next") {
    if (target === "notified" && !row?.notified_on) patch.notified_on = today;
    if (target === "applied" && !row?.applied_on) patch.applied_on = today;
    if (target === "contract_submitted" && !row?.contract_submitted_on) patch.contract_submitted_on = today;
  }
  await upsertRenewal(facilityId, year, patch);
  revalidatePath("/renewals");
  redirect(`/renewals?year=${year}`);
}

const messageSchema = z.object({
  subject: z.string().max(200).optional().or(z.literal("")),
  body: z.string().min(1, "내용을 입력해주세요").max(8000, "8000자 이하로 적어주세요"),
});

/** 안내문 저장(연도·채널별 1개). */
export async function saveRenewalMessage(year: number, channel: "email" | "kakao", formData: FormData) {
  yearSchema.parse(year);
  const parsed = messageSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) throw new Error(parsed.error.errors.map((e) => e.message).join(", "));
  const supabase = createClient();
  const { error } = await supabase.from("renewal_messages").upsert(
    {
      renewal_year: year,
      channel,
      subject: channel === "email" ? parsed.data.subject || null : null,
      body: parsed.data.body,
      updated_by: await currentUserId(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "renewal_year,channel" }
  );
  if (error) throw new Error(error.message);
  revalidatePath("/renewals");
  redirect(`/renewals?year=${year}`);
}

/**
 * "안내문 보내기" 창에서 안내를 보낸 뒤 누르는 버튼. 안내 전이면 안내 완료로 바꾸고 날짜·방법을 남긴다.
 * 이미 더 진행된 시설은 상태를 건드리지 않고 안내 기록만 채운다. 되돌리려면 수정 창에서 상태를 바꾸면 된다.
 */
export async function markRenewalNotified(facilityId: string, year: number, via: "email" | "kakao" | "phone" | "other") {
  const supabase = createClient();
  const { data: row } = await supabase
    .from("facility_renewals")
    .select("status, notified_on")
    .eq("facility_id", facilityId)
    .eq("renewal_year", year)
    .maybeSingle();
  const today = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
  const patch: Record<string, unknown> = { notified_via: via, notified_on: row?.notified_on ?? today };
  if (!row || row.status === "not_started") patch.status = "notified";
  await upsertRenewal(facilityId, year, patch);
  revalidatePath("/renewals");
  redirect(`/renewals?year=${year}`);
}
