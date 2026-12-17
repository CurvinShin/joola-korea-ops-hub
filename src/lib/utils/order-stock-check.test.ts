import { describe, expect, it } from "vitest";
import { checkOrderStock, formatSnapshotAge, isSnapshotStale, type StockCheckInfo } from "./order-stock-check";

const info = (over: Partial<StockCheckInfo> = {}): StockCheckInfo => ({
  stockByProduct: { a: 10, b: 2, c: 0, d: -3 },
  pendingByProduct: {},
  snapshotAt: "2026-12-17T00:00:00Z",
  ...over,
});

const order = (items: { product_id: string; quantity: number }[], over = {}) => ({
  status: "draft",
  stock_deducted: false,
  dealer_order_items: items,
  ...over,
});

describe("checkOrderStock", () => {
  it("재고가 충분하면 ok", () => {
    const s = checkOrderStock(order([{ product_id: "a", quantity: 5 }]), info());
    expect(s.applicable).toBe(true);
    expect(s.lines.a.status).toBe("ok");
    expect(s.shortCount).toBe(0);
  });

  it("주문 수량이 가용재고보다 많으면 short와 부족 개수", () => {
    const s = checkOrderStock(order([{ product_id: "b", quantity: 5 }]), info());
    expect(s.lines.b.status).toBe("short");
    expect(s.lines.b.shortBy).toBe(3);
    expect(s.shortCount).toBe(1);
  });

  it("가용재고 0이나 음수면 short", () => {
    const s = checkOrderStock(
      order([
        { product_id: "c", quantity: 1 },
        { product_id: "d", quantity: 1 },
      ]),
      info()
    );
    expect(s.lines.c.status).toBe("short");
    expect(s.lines.d.status).toBe("short");
    expect(s.lines.d.shortBy).toBe(4);
  });

  it("이 주문만 보면 충분하지만 다른 대기 주문과 합치면 모자라면 tight", () => {
    // 가용 10, 이 주문 6, 다른 대기 주문 7 → 합 13 > 10
    const s = checkOrderStock(order([{ product_id: "a", quantity: 6 }]), info({ pendingByProduct: { a: 13 } }));
    expect(s.lines.a.pendingOthers).toBe(7);
    expect(s.lines.a.status).toBe("tight");
    expect(s.tightCount).toBe(1);
  });

  it("같은 제품의 정상·데모 줄은 수량을 합쳐서 본다", () => {
    const s = checkOrderStock(
      order([
        { product_id: "b", quantity: 1 },
        { product_id: "b", quantity: 2 },
      ]),
      info()
    );
    expect(s.lines.b.quantity).toBe(3);
    expect(s.lines.b.status).toBe("short");
  });

  it("재고 행이 없으면 unknown", () => {
    const s = checkOrderStock(order([{ product_id: "zzz", quantity: 1 }]), info());
    expect(s.lines.zzz.status).toBe("unknown");
    expect(s.unknownCount).toBe(1);
  });

  it("입금 확인 후(재고 차감됨)나 draft가 아닌 주문은 확인하지 않는다", () => {
    expect(checkOrderStock(order([{ product_id: "b", quantity: 5 }], { stock_deducted: true }), info()).applicable).toBe(false);
    expect(checkOrderStock(order([{ product_id: "b", quantity: 5 }], { status: "confirmed" }), info()).applicable).toBe(false);
    expect(checkOrderStock(order([{ product_id: "b", quantity: 5 }], { status: "cancelled" }), info()).shortCount).toBe(0);
  });
});

describe("재고 파일 기준일시", () => {
  const now = new Date("2026-12-17T12:00:00Z");
  it("24시간이 넘으면 오래된 것으로 본다", () => {
    expect(isSnapshotStale("2026-12-17T00:00:00Z", now)).toBe(false);
    expect(isSnapshotStale("2026-12-15T00:00:00Z", now)).toBe(true);
    expect(isSnapshotStale(null, now)).toBe(true);
  });
  it("경과 시간을 읽기 쉽게 표시한다", () => {
    expect(formatSnapshotAge("2026-12-17T11:30:00Z", now)).toBe("1시간 이내");
    expect(formatSnapshotAge("2026-12-17T00:00:00Z", now)).toBe("12시간 전");
    expect(formatSnapshotAge("2026-12-13T12:00:00Z", now)).toBe("4일 전");
    expect(formatSnapshotAge(null, now)).toBe("재고 파일 기록 없음");
  });
});
