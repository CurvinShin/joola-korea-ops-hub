"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { computePotentialTier, computeTier } from "@/lib/partner/tier";
import { normalizeBusinessNumber } from "@/lib/partner/business-number";
import { upsertContractForApplication } from "@/lib/partner/contract-service";
import { hashIp, hashStatusToken, isValidRenewInviteToken, newStatusToken } from "@/lib/partner/crypto";
import {
  KR_REGIONS,
  buildTierInput,
  clientIp,
  readAnswers,
  tooManySubmissions,
} from "@/lib/partner/application-shared";
import { DEFAULT_RENEWAL_YEAR, appendMemo, nextRenewalStatus } from "@/lib/partner/renewal";
import { kstToday } from "@/lib/partner/renewal-sync";
import type { SubmitResult } from "@/lib/actions/partner-applications";

// 재계약 신청 — 기존 브랜드 파트너 시설이 로그인 없이 초대 링크로 작성한다.
// 신청서는 신규 신청과 같은 테이블(partner_applications, application_type='renewal')에 쌓이고,
// 직원이 승인하면 기존 시설에 연결되어 재계약서가 만들어진다. 정산 계좌·증빙 파일은 받지 않는다.

// 신청자가 동의한 재계약 안내문의 버전(= 확정일). 안내문을 바꾸면 같이 올린다.
const RENEWAL_NOTICE_VERSION = "2027-renewal-1";

const optionalText = z.string().trim().max(200).optional().or(z.literal(""));

const renewalApplicationSchema = z.object({
  invite: z.string().min(1),
  facility_name: z.string().trim().min(1, "시설명을 입력해주세요").max(100),
  region: z.enum(KR_REGIONS, { errorMap: () => ({ message: "지역을 선택해주세요" }) }),
  address: z.string().trim().min(1, "주소를 입력해주세요").max(200),
  // 재계약서에 들어가므로 신청 때 꼭 받는다.
  business_number: z
    .string()
    .trim()
    .min(1, "사업자등록번호를 입력해주세요")
    .refine((v) => normalizeBusinessNumber(v) !== null, {
      message: "사업자등록번호는 000-00-00000 형식(숫자 10자리)으로 입력해주세요",
    }),
  business_type: optionalText,
  representative_name: z.string().trim().min(1, "대표자 이름을 입력해주세요").max(50),
  representative_phone: z.string().trim().min(1, "대표자 연락처를 입력해주세요").max(30),
  applicant_name: optionalText,
  applicant_phone: optionalText,
  email: z.string().trim().email("이메일 주소를 확인해주세요"),
  courts_count: z.coerce.number().int().min(0).max(100),
  venue_suitable: z.literal("on").optional(),
  sales_capability: z.enum(["wholesale", "retail", "none"], {
    errorMap: () => ({ message: "제품 판매 가능 여부를 선택해주세요" }),
  }),
  sns_id: optionalText,
  dupr_id: optionalText,
  consent: z.literal("on", { errorMap: () => ({ message: "개인정보 수집·이용에 동의해주세요" }) }),
  renewal_notice: z.literal("on", { errorMap: () => ({ message: "2027년 변경 조건을 확인하고 동의해주세요" }) }),
  // 사람에게는 보이지 않는 칸. 값이 있으면 자동 제출로 보고 버린다.
  website: z.string().optional(),
});

export async function submitRenewalApplication(_prev: SubmitResult | null, formData: FormData): Promise<SubmitResult> {
  const parsed = renewalApplicationSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors.map((e) => e.message).join(", ") };
  }
  const d = parsed.data;
  if (!isValidRenewInviteToken(d.invite)) return { ok: false, error: "유효하지 않은 신청 링크입니다." };
  if (d.website) return { ok: false, error: "신청을 처리할 수 없습니다." };

  const ipHash = hashIp(clientIp());
  if (await tooManySubmissions(ipHash)) return { ok: false, error: "잠시 후 다시 시도해주세요." };

  // 재계약 신청자는 기존 파트너이므로 '기존 파트너 이력'은 항상 체크된 것으로 본다(가산은 승인할 때 담당자가 확인).
  const answers = { ...readAnswers(formData), prior_partner_claim: true };
  const tierInput = buildTierInput(d, answers);
  const result = computeTier(tierInput);
  const potential = computePotentialTier(tierInput);

  const token = newStatusToken();
  const { error } = await createAdminClient()
    .from("partner_applications")
    .insert({
      application_type: "renewal",
      renewal_year: DEFAULT_RENEWAL_YEAR,
      status_token_hash: hashStatusToken(token),
      facility_name: d.facility_name,
      region: d.region,
      courts_count: d.courts_count,
      venue_suitable: tierInput.venueSuitable,
      sales_capability: d.sales_capability,
      answers: { ...answers, renewal_notice_agreed: true, renewal_notice_version: RENEWAL_NOTICE_VERSION },
      address: d.address,
      business_number: normalizeBusinessNumber(d.business_number),
      business_type: d.business_type || null,
      representative_name: d.representative_name,
      representative_phone: d.representative_phone,
      applicant_name: d.applicant_name || null,
      applicant_phone: d.applicant_phone || null,
      email: d.email,
      sns_id: d.sns_id || null,
      dupr_id: d.dupr_id || null,
      attachments: [],
      expected_score: result.score,
      expected_tier: result.tier,
      potential_tier: potential.tier,
      review_reasons: result.reviewReasons,
      consent_at: new Date().toISOString(),
      submitter_ip_hash: ipHash,
    });
  if (error) return { ok: false, error: "신청서를 저장하지 못했습니다. 잠시 후 다시 시도해주세요." };

  revalidatePath("/partner-applications");
  return {
    ok: true,
    statusPath: `/partner-status/${token}`,
    score: result.score,
    expectedTier: result.tier,
    potentialTier: potential.tier,
    reviewReasons: result.reviewReasons,
  };
}

// ---------------------------------------------------------------------------
// 직원: 재계약 승인 / 승인 취소 / 계약서 다시 만들기
// ---------------------------------------------------------------------------
const approveRenewalSchema = z.object({
  facility_id: z.string().uuid("재계약할 시설을 선택해주세요"),
  final_tier: z.enum(["pro", "edge", "champion"], { errorMap: () => ({ message: "최종 등급을 선택해주세요" }) }),
  prior_partner_verified: z.literal("on").optional(),
  renewal_paddle_plan: z.string().trim().max(300, "후원 패들은 300자 이하로 적어주세요").optional().or(z.literal("")),
  decision_message: z.string().trim().max(1000).optional().or(z.literal("")),
});

export async function approveRenewalApplication(id: string, formData: FormData) {
  const supabase = createClient();
  const parsed = approveRenewalSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) throw new Error(parsed.error.errors.map((e) => e.message).join(", "));
  const d = parsed.data;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: app } = await supabase
    .from("partner_applications")
    .select("*")
    .eq("id", id)
    .eq("status", "pending")
    .eq("application_type", "renewal")
    .maybeSingle();
  if (!app) throw new Error("검토 중인 재계약 신청서를 찾을 수 없습니다.");
  if (!app.renewal_year) throw new Error("재계약 연도가 없는 신청서입니다.");
  if (!app.business_number || !app.address || !app.representative_name) {
    throw new Error("계약서에 필요한 정보(주소·사업자등록번호·대표자)가 비어 있습니다.");
  }

  const { data: facility } = await supabase
    .from("facilities")
    .select("id, name, partnership_status")
    .eq("id", d.facility_id)
    .maybeSingle();
  if (!facility) throw new Error("선택한 시설을 찾을 수 없습니다.");
  if (facility.partnership_status === "ended") throw new Error("파트너십이 종료된 시설은 재계약할 수 없습니다.");

  // 같은 시설·같은 연도에 이미 승인된 재계약 신청서가 있으면 중복 승인을 막는다.
  const { data: dup } = await supabase
    .from("partner_applications")
    .select("id")
    .eq("application_type", "renewal")
    .eq("renewal_year", app.renewal_year)
    .eq("facility_id", d.facility_id)
    .eq("status", "approved")
    .limit(1);
  if (dup && dup.length > 0) throw new Error("이 시설은 이미 승인된 재계약 신청서가 있습니다.");

  // 재계약 관리 표의 현재 상태를 기억해 둔다(승인 취소 때 되돌리는 용도).
  const { data: row } = await supabase
    .from("facility_renewals")
    .select("status, applied_on, memo")
    .eq("facility_id", d.facility_id)
    .eq("renewal_year", app.renewal_year)
    .maybeSingle();

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("partner_applications")
    .update({
      status: "approved",
      answers: {
        ...(app.answers ?? {}),
        prior_partner_verified: d.prior_partner_verified === "on",
        renewal_paddle_plan: d.renewal_paddle_plan || "",
        renewal_prev_status: row?.status ?? "none",
        renewal_prev_applied_on: row?.applied_on ?? "",
      },
      final_tier: d.final_tier,
      decision_message: d.decision_message || null,
      decided_by: user?.id ?? null,
      decided_at: now,
      facility_id: d.facility_id,
      updated_at: now,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);

  // 재계약 관리 표를 '신청 접수' 단계로 올린다(이미 더 앞선 단계면 그대로 둔다).
  const nextStatus = nextRenewalStatus(row?.status, "applied");
  const { error: renewalError } = await supabase.from("facility_renewals").upsert(
    {
      facility_id: d.facility_id,
      renewal_year: app.renewal_year,
      ...(nextStatus ? { status: nextStatus } : {}),
      applied_on: row?.applied_on ?? kstToday(),
      updated_by: user?.id ?? null,
      updated_at: now,
    },
    { onConflict: "facility_id,renewal_year" },
  );
  if (renewalError) throw new Error(`승인은 저장했지만 재계약 관리 표를 고치지 못했습니다: ${renewalError.message}`);

  // 재계약서를 바로 만든다(네트 문의 단계가 없다). 실패해도 승인은 유효하므로 상세 화면의 '계약서 만들기'로 다시 시도할 수 있다.
  const contract = await upsertContractForApplication(id);
  revalidatePath("/partner-applications");
  revalidatePath("/renewals");
  revalidatePath(`/partner-applications/${id}`);
  if (!contract.ok) throw new Error(`승인은 저장했지만 계약서를 만들지 못했습니다: ${contract.error}`);
  redirect(`/partner-applications/${id}`);
}

// 승인한 재계약 신청서를 '검토 중'으로 되돌린다. 신청자가 계약서에 서명했다면 되돌릴 수 없다.
// 서명 전의 재계약서는 함께 지우고, 재계약 관리 표의 상태는 승인 전 값으로 돌려놓는다.
export async function undoRenewalApproval(id: string) {
  const supabase = createClient();
  const { data: app } = await supabase
    .from("partner_applications")
    .select("id, answers, facility_id, renewal_year, pii_purged_at")
    .eq("id", id)
    .eq("status", "approved")
    .eq("application_type", "renewal")
    .maybeSingle();
  if (!app) throw new Error("승인된 재계약 신청서를 찾을 수 없습니다.");
  if (app.pii_purged_at) throw new Error("개인정보가 이미 삭제되어 승인을 취소할 수 없습니다.");

  const { data: contract } = await supabase
    .from("partner_contracts")
    .select("id, partner_signed_at")
    .eq("application_id", id)
    .maybeSingle();
  if (contract?.partner_signed_at) throw new Error("신청자가 계약서에 서명해서 승인을 취소할 수 없습니다.");
  if (contract) {
    const { error: delError } = await supabase.from("partner_contracts").delete().eq("id", contract.id);
    if (delError) throw new Error(`계약서를 지우지 못했습니다: ${delError.message}`);
  }

  const answers = { ...((app.answers ?? {}) as Record<string, unknown>) };
  const prevStatus = typeof answers.renewal_prev_status === "string" ? answers.renewal_prev_status : "none";
  const prevAppliedOn = typeof answers.renewal_prev_applied_on === "string" ? answers.renewal_prev_applied_on : "";

  if (app.facility_id && app.renewal_year) {
    const { data: row } = await supabase
      .from("facility_renewals")
      .select("status, notified_on, memo")
      .eq("facility_id", app.facility_id)
      .eq("renewal_year", app.renewal_year)
      .maybeSingle();
    // 승인 때 이 신청서가 올려 둔 상태('신청 접수')일 때만 되돌린다. 그 뒤에 직원이 직접 바꿨다면 건드리지 않는다.
    if (row && row.status === "applied") {
      if (prevStatus === "none" && !row.notified_on) {
        await supabase.from("facility_renewals").delete().eq("facility_id", app.facility_id).eq("renewal_year", app.renewal_year);
      } else {
        const { error: restoreError } = await supabase
          .from("facility_renewals")
          .update({
            status: prevStatus === "none" ? "notified" : prevStatus,
            applied_on: prevAppliedOn || null,
            memo: appendMemo(row.memo, "재계약 승인 취소로 상태를 되돌림"),
            updated_at: new Date().toISOString(),
          })
          .eq("facility_id", app.facility_id)
          .eq("renewal_year", app.renewal_year);
        if (restoreError) throw new Error(`재계약 관리 표를 되돌리지 못했습니다: ${restoreError.message}`);
      }
    }
  }

  for (const k of ["prior_partner_verified", "renewal_paddle_plan", "renewal_prev_status", "renewal_prev_applied_on"]) {
    delete answers[k];
  }
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("partner_applications")
    .update({
      status: "pending",
      final_tier: null,
      decision_message: null,
      decided_by: null,
      decided_at: null,
      facility_id: null,
      answers,
      updated_at: now,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/partner-applications");
  revalidatePath("/renewals");
  redirect(`/partner-applications/${id}`);
}

// 후원 패들 문구를 고치거나 계약서 생성에 실패했을 때 서명 전 재계약서를 다시 만든다.
export async function regenerateRenewalContract(id: string, formData: FormData) {
  const supabase = createClient();
  const plan = String(formData.get("renewal_paddle_plan") ?? "").trim();
  if (plan.length > 300) throw new Error("후원 패들은 300자 이하로 적어주세요");
  // RLS상 관리자만 행이 보인다. 행이 보였다는 것 자체가 권한 확인이다.
  const { data: app } = await supabase
    .from("partner_applications")
    .select("id, answers")
    .eq("id", id)
    .eq("status", "approved")
    .eq("application_type", "renewal")
    .maybeSingle();
  if (!app) throw new Error("승인된 재계약 신청서를 찾을 수 없습니다.");

  const { error } = await supabase
    .from("partner_applications")
    .update({
      answers: { ...((app.answers ?? {}) as Record<string, unknown>), renewal_paddle_plan: plan },
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) throw new Error(error.message);

  const r = await upsertContractForApplication(id);
  if (!r.ok) throw new Error(r.error);
  revalidatePath(`/partner-applications/${id}`);
  redirect(`/partner-applications/${id}`);
}
