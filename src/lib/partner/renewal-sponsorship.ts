import type { FacilityTier } from "@/lib/types/database.types";

// 재계약(갱신) 시설에 후원하는 패들 수량과 구성 비율. 재계약서·신청 페이지 안내가 모두 여기를 본다.
// 숫자를 바꾸면 RENEWAL_CONTRACT_TEMPLATE_VERSION(contract-template-renewal.ts)도 같이 올린다.
// 안내 이메일 문구(허브 '재계약 관리'에 저장된 글)는 직접 고쳐야 한다.

export const RENEWAL_DEMO_PADDLES: Record<FacilityTier, { demo: number; display: number }> = {
  pro: { demo: 10, display: 10 },
  edge: { demo: 6, display: 6 },
  champion: { demo: 4, display: 4 },
};

// 후원 패들의 급(프로급·엣지급·챔피언급) 구성 비율(%). 합계 100.
export const RENEWAL_PADDLE_MIX = { pro: 30, edge: 40, champion: 30 } as const;

export function renewalPaddleTotal(tier: FacilityTier): number {
  const q = RENEWAL_DEMO_PADDLES[tier];
  return q.demo + q.display;
}

export function renewalPaddleQuantityText(tier: FacilityTier): string {
  const q = RENEWAL_DEMO_PADDLES[tier];
  return `시타(데모)용 ${q.demo}개, 디스플레이용 ${q.display}개, 합계 ${renewalPaddleTotal(tier)}개`;
}

export function renewalPaddleMixText(): string {
  const m = RENEWAL_PADDLE_MIX;
  return `프로급 패들 ${m.pro}%, 엣지급 패들 ${m.edge}%, 챔피언급 패들 ${m.champion}%`;
}
