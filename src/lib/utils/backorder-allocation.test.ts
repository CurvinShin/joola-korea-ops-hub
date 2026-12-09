import { describe, expect, it } from "vitest";
import { allocateBackorder, type BackorderOrderLine } from "./backorder-allocation";

const line = (id: string, dealer: string, qty: number, at: string, isDemo = false): BackorderOrderLine => ({
  orderId: id,
  orderNumber: `KR-${id}`,
  dealerName: dealer,
  quantity: qty,
  isDemo,
  confirmedAt: at,
});

describe("백오더 대상 계산", () => {
  it("부족이 없으면 비어 있다", () => {
    expect(allocateBackorder(0, [line("a", "A", 3, "2026-12-01")])).toEqual({ shares: [], unexplainedQty: 0 });
  });

  it("가장 나중에 입금 확인된 주문부터 부족분을 채운다", () => {
    const r = allocateBackorder(4, [
      line("a", "먼저딜러", 5, "2026-12-01T01:00:00Z"),
      line("b", "나중딜러", 3, "2026-12-03T01:00:00Z"),
      line("c", "중간딜러", 2, "2026-12-02T01:00:00Z"),
    ]);
    // 부족 4개: 나중딜러 3개 + 중간딜러 1개. 먼저딜러는 해당 없음.
    expect(r.unexplainedQty).toBe(0);
    expect(r.shares.map((s) => [s.dealerName, s.shortQty, s.orderedQty])).toEqual([
      ["중간딜러", 1, 2],
      ["나중딜러", 3, 3],
    ]);
  });

  it("주문으로 설명되지 않는 부족분은 따로 남긴다", () => {
    const r = allocateBackorder(10, [line("a", "A", 3, "2026-12-01")]);
    expect(r.shares).toHaveLength(1);
    expect(r.shares[0].shortQty).toBe(3);
    expect(r.unexplainedQty).toBe(7);
  });

  it("같은 주문의 정상·데모 줄은 한 주문으로 합친다", () => {
    const r = allocateBackorder(3, [
      line("a", "A", 2, "2026-12-01", false),
      line("a", "A", 1, "2026-12-01", true),
    ]);
    expect(r.shares).toHaveLength(1);
    expect(r.shares[0]).toMatchObject({ orderedQty: 3, shortQty: 3, hasDemo: true });
  });

  it("주문이 없으면 전부 설명되지 않는 부족분이다", () => {
    expect(allocateBackorder(5, [])).toEqual({ shares: [], unexplainedQty: 5 });
  });
});
