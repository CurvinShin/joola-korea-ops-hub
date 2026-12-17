/**
 * 주문 확인 화면용 "재고 확인" 계산.
 *
 * 재고의 기준은 이지어드민 "현재고조회" 파일의 `가용재고`(정상재고에서 접수·송장·출고요청
 * 수량을 뺀 값)를 올린 뒤 허브가 입금 확인 때 차감해 온 `inventory.current_stock` 이다.
 * 여기서는 읽기만 하고 아무것도 바꾸지 않는다(화면 표시 전용).
 */

export interface StockCheckInfo {
  /** productId → 가용재고(current_stock − reserved_stock, 음수 가능). */
  stockByProduct: Record<string, number>;
  /** productId → 아직 입금 확인 전(draft, 재고 미차감)인 모든 주문의 합계 수량. */
  pendingByProduct: Record<string, number>;
  /** 마지막 재고 파일 기준일시(ISO). 없으면 null. */
  snapshotAt: string | null;
}

export type LineStockStatus = "ok" | "tight" | "short" | "unknown";

export interface LineStockCheck {
  productId: string;
  /** 이 주문에서 해당 제품의 총 수량(정상+데모 줄 합계). */
  quantity: number;
  /** 현재 가용재고. 재고 행이 없으면 null. */
  available: number | null;
  /** 이 주문을 뺀 다른 대기 주문의 합계 수량. */
  pendingOthers: number;
  status: LineStockStatus;
  /** 이 주문만으로 모자라는 개수(short일 때만 > 0). */
  shortBy: number;
}

export interface OrderStockSummary {
  /** 재고 확인을 보여줄 주문인지(입금 확인 전 draft + 재고 미차감). */
  applicable: boolean;
  lines: Record<string, LineStockCheck>;
  shortCount: number;
  tightCount: number;
  unknownCount: number;
}

export const STALE_SNAPSHOT_HOURS = 24;

export function snapshotAgeHours(snapshotAt: string | null, now: Date = new Date()): number | null {
  if (!snapshotAt) return null;
  const t = new Date(snapshotAt).getTime();
  if (Number.isNaN(t)) return null;
  return Math.max(0, (now.getTime() - t) / 3_600_000);
}

export function isSnapshotStale(snapshotAt: string | null, now: Date = new Date()): boolean {
  const age = snapshotAgeHours(snapshotAt, now);
  return age === null || age > STALE_SNAPSHOT_HOURS;
}

export function formatSnapshotAge(snapshotAt: string | null, now: Date = new Date()): string {
  const age = snapshotAgeHours(snapshotAt, now);
  if (age === null) return "재고 파일 기록 없음";
  if (age < 1) return "1시간 이내";
  if (age < 48) return `${Math.floor(age)}시간 전`;
  return `${Math.floor(age / 24)}일 전`;
}

export function checkOrderStock(
  order: {
    status: string;
    stock_deducted: boolean;
    dealer_order_items: { product_id: string; quantity: number }[] | null;
  },
  info: StockCheckInfo
): OrderStockSummary {
  const applicable = order.status === "draft" && !order.stock_deducted;
  const summary: OrderStockSummary = { applicable, lines: {}, shortCount: 0, tightCount: 0, unknownCount: 0 };
  if (!applicable) return summary;

  const ownQty = new Map<string, number>();
  for (const it of order.dealer_order_items ?? []) {
    ownQty.set(it.product_id, (ownQty.get(it.product_id) ?? 0) + it.quantity);
  }

  for (const [productId, quantity] of ownQty) {
    const available = productId in info.stockByProduct ? info.stockByProduct[productId] : null;
    // 이 주문 자신도 대기 합계에 들어 있으므로 뺀다.
    const pendingOthers = Math.max((info.pendingByProduct[productId] ?? 0) - quantity, 0);

    let status: LineStockStatus;
    let shortBy = 0;
    if (available === null) {
      status = "unknown";
    } else if (available < quantity) {
      status = "short";
      shortBy = quantity - available;
    } else if (available - pendingOthers < quantity) {
      status = "tight";
    } else {
      status = "ok";
    }

    summary.lines[productId] = { productId, quantity, available, pendingOthers, status, shortBy };
    if (status === "short") summary.shortCount++;
    else if (status === "tight") summary.tightCount++;
    else if (status === "unknown") summary.unknownCount++;
  }
  return summary;
}
