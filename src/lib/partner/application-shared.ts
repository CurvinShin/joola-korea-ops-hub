import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import type { TierInput } from "./tier";
import type { KrRegion } from "@/lib/types/database.types";

// 신규 신청과 재계약 신청이 함께 쓰는 서버 쪽 조각. SERVER-ONLY.
// ("use server" 파일은 async 함수만 내보낼 수 있어서, 상수와 보조 함수는 여기에 둔다.)

export const KR_REGIONS = [
  "seoul", "incheon", "gyeonggi", "gangwon", "chungbuk", "chungnam",
  "daejeon", "sejong", "jeonbuk", "jeonnam", "gwangju", "gyeongbuk",
  "daegu", "gyeongnam", "busan", "ulsan", "jeju",
] as const;

export const ANSWER_KEYS = [
  "ops_regularLessons", "ops_hostedEvents", "ops_monthlyUsers800", "ops_salesStaff",
  "access_carOnly", "access_subway10min", "access_bus5min", "access_residential", "access_parking",
  "coach_dupr4", "coach_nationalPodium", "coach_snsReach", "coach_certifiedOr3Years",
  "prior_partner_claim",
] as const;

export type Answers = Record<(typeof ANSWER_KEYS)[number], boolean>;

export const SUBMISSIONS_PER_HOUR = 5;

export function flag(formData: FormData, key: string): boolean {
  return formData.get(key) === "on";
}

export function readAnswers(formData: FormData): Answers {
  return Object.fromEntries(ANSWER_KEYS.map((k) => [k, flag(formData, k)])) as Answers;
}

export function clientIp(): string {
  const h = headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function tooManySubmissions(ipHash: string): Promise<boolean> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await createAdminClient()
    .from("partner_applications")
    .select("id", { count: "exact", head: true })
    .eq("submitter_ip_hash", ipHash)
    .gte("created_at", since);
  return (count ?? 0) >= SUBMISSIONS_PER_HOUR;
}

// 신청서 답변으로 등급(티어) 계산 입력을 만든다.
export function buildTierInput(
  d: {
    region: KrRegion;
    courts_count: number;
    venue_suitable?: "on";
    sales_capability: "wholesale" | "retail" | "none";
  },
  answers: Answers,
): TierInput {
  return {
    region: d.region,
    courtsCount: d.courts_count,
    venueSuitable: d.venue_suitable === "on",
    salesCapability: d.sales_capability,
    wholesaleVerified: false,
    proNetInstalled: false,
    // 자가 응답만으로는 가산하지 않는다. 담당자가 승인할 때 이력을 확인해야 점수에 들어간다.
    priorPartnerClaimed: answers.prior_partner_claim,
    priorPartnerVerified: false,
    ops: {
      regularLessons: answers.ops_regularLessons,
      hostedEvents: answers.ops_hostedEvents,
      monthlyUsers800: answers.ops_monthlyUsers800,
      salesStaff: answers.ops_salesStaff,
    },
    access: {
      carOnly: answers.access_carOnly,
      subway10min: answers.access_subway10min,
      bus5min: answers.access_bus5min,
      residential: answers.access_residential,
      parking: answers.access_parking,
    },
    coach: {
      dupr4: answers.coach_dupr4,
      nationalPodium: answers.coach_nationalPodium,
      snsReach: answers.coach_snsReach,
      certifiedOr3Years: answers.coach_certifiedOr3Years,
    },
  };
}
