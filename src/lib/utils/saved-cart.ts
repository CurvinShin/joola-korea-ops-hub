// 딜러 장바구니 자동 저장용 순수 유틸(서버 액션·화면 양쪽에서 쓴다).
// 저장하는 것은 "어떤 상품을 몇 개, 데모구매 여부"뿐이다 — 가격·재고는 불러올
// 때 현재 카탈로그·프로모션 기준으로 다시 계산한다.

export interface SavedCartLine {
  productId: string;
  quantity: number;
  isDemo: boolean;
}

export const MAX_SAVED_LINES = 200;
export const MAX_SAVED_QTY = 99999;

/**
 * 저장·복원 직전에 한 번 거른다: 모양이 틀린 줄은 버리고, 수량은 1 이상의 정수로
 * 맞추며, 같은 (상품, 데모여부)는 하나로 합친다. 줄 수는 MAX_SAVED_LINES까지만.
 */
export function sanitizeSavedCartLines(raw: unknown): SavedCartLine[] {
  if (!Array.isArray(raw)) return [];
  const merged = new Map<string, SavedCartLine>();
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const { productId, quantity, isDemo } = entry as Record<string, unknown>;
    if (typeof productId !== "string" || productId.length === 0) continue;
    const qty = Math.floor(Number(quantity));
    if (!Number.isFinite(qty) || qty < 1) continue;
    const demo = isDemo === true;
    const key = `${productId}:${demo ? "demo" : "regular"}`;
    const prev = merged.get(key);
    if (!prev && merged.size >= MAX_SAVED_LINES) continue;
    const total = Math.min((prev?.quantity ?? 0) + qty, MAX_SAVED_QTY);
    merged.set(key, { productId, quantity: total, isDemo: demo });
  }
  return [...merged.values()];
}

/** 두 장바구니가 같은 내용인지(순서 무관) 비교한다 — 불필요한 저장을 막는 데 쓴다. */
export function sameSavedCart(a: SavedCartLine[], b: SavedCartLine[]): boolean {
  if (a.length !== b.length) return false;
  const key = (l: SavedCartLine) => `${l.productId}:${l.isDemo ? "demo" : "regular"}:${l.quantity}`;
  const setB = new Set(b.map(key));
  return a.every((l) => setB.has(key(l)));
}
