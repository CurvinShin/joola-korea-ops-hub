import { createAdminClient } from "@/lib/supabase/admin";
import { appendMemo, contractExpiry, nextRenewalStatus } from "./renewal";

// 재계약서 서명 진행이 '재계약 관리' 표(facility_renewals)와 시설 정보(facilities)에 자동으로 반영되게 한다.
// SERVER-ONLY. 서명 액션(로그인 없음)에서 호출하므로 service-role 클라이언트를 쓴다.
// 재계약 신청서가 아니면 아무것도 하지 않는다. 실패해도 서명 자체는 이미 저장된 뒤라서 오류를 던지지 않고
// 로그만 남긴다(재계약 관리 화면에서 직원이 단계를 직접 고칠 수 있다).

export function kstToday(): string {
  return new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
}

type Stage = "contract_submitted" | "completed";

export async function syncRenewalOnSign(applicationId: string, stage: Stage, effectiveDate?: string): Promise<void> {
  try {
    const admin = createAdminClient();
    const { data: app } = await admin
      .from("partner_applications")
      .select("application_type, facility_id, renewal_year, final_tier")
      .eq("id", applicationId)
      .maybeSingle();
    if (!app || app.application_type !== "renewal" || !app.facility_id || !app.renewal_year) return;

    const { data: row } = await admin
      .from("facility_renewals")
      .select("status, memo, contract_submitted_on")
      .eq("facility_id", app.facility_id)
      .eq("renewal_year", app.renewal_year)
      .maybeSingle();

    const now = new Date().toISOString();
    const today = kstToday();
    const patch: Record<string, unknown> = {};
    const next = nextRenewalStatus(row?.status, stage);
    if (next) patch.status = next;
    if (!row?.contract_submitted_on) patch.contract_submitted_on = today;

    if (stage === "completed") {
      const start = effectiveDate ?? today;
      patch.new_term_start = start;
      patch.new_term_end = contractExpiry(start);

      const { data: facility } = await admin
        .from("facilities")
        .select("contract_signed_on")
        .eq("id", app.facility_id)
        .maybeSingle();
      const prev = facility?.contract_signed_on ?? null;
      // 새 등급과 새 계약일을 시설 정보에 반영한다. 이전 계약일은 재계약 메모에 남겨 둔다(되돌릴 때 참고).
      const { error: facilityError } = await admin
        .from("facilities")
        .update({
          ...(app.final_tier ? { tier: app.final_tier } : {}),
          contract_signed_on: start,
          updated_at: now,
        })
        .eq("id", app.facility_id);
      if (facilityError) console.error("[renewal-sync] facility update failed", facilityError.message);
      patch.memo = appendMemo(row?.memo, `재계약서 서명 완료(${start}). 이전 계약일: ${prev ?? "기록 없음"}`);
    }

    const { error } = await admin
      .from("facility_renewals")
      .upsert(
        { facility_id: app.facility_id, renewal_year: app.renewal_year, ...patch, updated_at: now },
        { onConflict: "facility_id,renewal_year" },
      );
    if (error) console.error("[renewal-sync] renewal upsert failed", error.message);
  } catch (e) {
    console.error("[renewal-sync] failed", e instanceof Error ? e.message : e);
  }
}
