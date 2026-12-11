// 브랜드 파트너(시설) 재계약 관리에서 쓰는 순수 계산·문구 모음(서버 코드 없음).

export const RENEWAL_STATUSES = [
  "not_started",
  "notified",
  "applied",
  "contract_submitted",
  "completed",
  "declined",
] as const;
export type RenewalStatus = (typeof RENEWAL_STATUSES)[number];

/** 재계약 관리 화면과 재계약 신청 페이지가 기본으로 보는 연도. */
export const DEFAULT_RENEWAL_YEAR = 2027;

export const renewalStatusLabel: Record<RenewalStatus, string> = {
  not_started: "안내 전",
  notified: "안내 완료",
  applied: "신청 접수",
  contract_submitted: "계약서 제출",
  completed: "재계약 완료",
  declined: "재계약 안 함",
};

export const renewalStatusTone: Record<RenewalStatus, "slate" | "amber" | "blue" | "purple" | "green" | "red"> = {
  not_started: "slate",
  notified: "amber",
  applied: "blue",
  contract_submitted: "purple",
  completed: "green",
  declined: "red",
};

// "다음 단계 / 이전 단계" 버튼이 따라가는 진행 순서. declined는 줄 밖의 상태라 따로 고른다.
export const RENEWAL_STEPS: RenewalStatus[] = ["not_started", "notified", "applied", "contract_submitted", "completed"];

export const NOTIFY_CHANNEL_LABEL: Record<string, string> = {
  email: "이메일",
  kakao: "카카오톡·문자",
  phone: "전화",
  other: "기타",
};

export function isRenewalStatus(v: unknown): v is RenewalStatus {
  return typeof v === "string" && (RENEWAL_STATUSES as readonly string[]).includes(v);
}

/** 한 단계 앞/뒤 상태. 끝에서는 null(움직일 수 없음). declined에서는 안내 전 → 다시 시작은 "이전 단계"로 안내 전으로 돌린다. */
export function stepStatus(current: RenewalStatus, direction: "next" | "prev"): RenewalStatus | null {
  if (current === "declined") return direction === "prev" ? "not_started" : null;
  const i = RENEWAL_STEPS.indexOf(current);
  const j = direction === "next" ? i + 1 : i - 1;
  return j >= 0 && j < RENEWAL_STEPS.length ? RENEWAL_STEPS[j] : null;
}

function parseYmd(s: string): { y: number; m: number; d: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
}

function fmt(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** 서명일로부터 1년 뒤 날짜(가이드 10장: 서명일부터 1년). 형식이 틀리면 null. */
export function contractExpiry(signedOn: string | null | undefined): string | null {
  if (!signedOn) return null;
  const p = parseYmd(signedOn);
  if (!p) return null;
  const d = new Date(Date.UTC(p.y + 1, p.m - 1, p.d));
  // 2월 29일 서명 → 다음 해 3월 1일로 넘어가지 않게 2월 말일로 맞춘다.
  if (d.getUTCMonth() !== p.m - 1) return fmt(new Date(Date.UTC(p.y + 1, p.m, 0)));
  return fmt(d);
}

/** 신청 마감 = 만료일 30일 전(가이드 10장). */
export function renewalDeadline(expiry: string | null): string | null {
  if (!expiry) return null;
  const p = parseYmd(expiry);
  if (!p) return null;
  return fmt(new Date(Date.UTC(p.y, p.m - 1, p.d - 30)));
}

export function daysUntil(ymd: string | null, todayYmd: string): number | null {
  if (!ymd) return null;
  const a = parseYmd(ymd);
  const b = parseYmd(todayYmd);
  if (!a || !b) return null;
  return Math.round((Date.UTC(a.y, a.m - 1, a.d) - Date.UTC(b.y, b.m - 1, b.d)) / 86_400_000);
}

/**
 * 안내문의 {시설명}을 시설 이름으로 바꾼다. vars에 값이 있는 자리(예: "{재계약 신청 링크}")도 함께 바꾼다.
 * 나머지 {…} 자리는 그대로 두어 보내기 전에 채우게 한다. 값이 비어 있으면 그 자리는 바꾸지 않는다.
 */
export function personalizeMessage(text: string, facilityName: string, vars: Record<string, string | null | undefined> = {}): string {
  let out = text.replaceAll("{시설명}", facilityName);
  for (const [key, value] of Object.entries(vars)) {
    if (value) out = out.replaceAll(key, value);
  }
  return out;
}

/** 아직 채우지 않은 {…} 자리 목록(중복 제거). */
export function unfilledPlaceholders(text: string): string[] {
  return Array.from(new Set(text.match(/\{[^{}\n]{1,30}\}/g) ?? []));
}

/**
 * 재계약 신청·서명 진행에 맞춰 재계약 관리 행의 상태를 올릴 때 쓴다.
 * 이미 같거나 더 앞선 단계면 null(바꾸지 않음), 아직 안 했거나 '재계약 안 함'이면 target을 돌려준다.
 */
export function nextRenewalStatus(
  current: string | null | undefined,
  target: "applied" | "contract_submitted" | "completed",
): RenewalStatus | null {
  if (!isRenewalStatus(current) || current === "declined") return target;
  return RENEWAL_STEPS.indexOf(current) < RENEWAL_STEPS.indexOf(target) ? target : null;
}

/** 메모 끝에 한 줄을 덧붙인다(수정 창의 글자 수 제한 1000자를 넘지 않게 앞부분을 잘라낸다). */
export function appendMemo(memo: string | null | undefined, line: string): string {
  const next = memo ? `${memo}\n${line}` : line;
  return next.length > 1000 ? next.slice(next.length - 1000) : next;
}
