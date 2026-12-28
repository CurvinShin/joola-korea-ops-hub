import { describe, expect, it } from "vitest";
import { buildOrderExportRows, calcOrderExportTotals, type ExportOrder } from "./order-export";

const order: ExportOrder = {
  dealerName: "테스트딜러",
  orderNumber: "KR00-2701",
  orderDate: "2027-01-03",
  statusLabel: "입금 전",
  orderTypeLabel: "일반",
  shippingFee: 5500,
  confirmedTotal: null,
  items: [
    { sku: "600477", ezadminCode: "07860", name: "DASH Bolt Blue", quantity: 85, unitPrice: 38600, msrp: 69000, isDemo: false },
    { sku: "600478", ezadminCode: "07861", name: "DASH Crash Aqua", quantity: 90, unitPrice: 38600, msrp: 69000, isDemo: false },
  ],
};

describe("주문서 엑셀 합계", () => {
  it("공급가액·세액·배송비를 주문 상세 화면과 같은 방식으로 계산한다", () => {
    const t = calcOrderExportTotals(order);
    expect(t.totalQty).toBe(175);
    expect(t.itemsSupply).toBe(6755000);
    expect(t.itemsVat).toBe(675500);
    expect(t.shippingSupply).toBe(5000);
    expect(t.shippingVat).toBe(500);
    expect(t.estimatedTotal).toBe(6755000 + 675500 + 5500);
    expect(t.grandTotal).toBe(t.estimatedTotal);
    expect(t.isConfirmedTotal).toBe(false);
  });

  it("확정총액이 있으면 그 금액을 합계로 쓴다", () => {
    const t = calcOrderExportTotals({ ...order, confirmedTotal: 7430500 });
    expect(t.grandTotal).toBe(7430500);
    expect(t.isConfirmedTotal).toBe(true);
  });

  it("표: 머리글 한 줄 + 품목 줄 수 + 합계 줄이 나온다 (확정 전에는 확정총액 줄 없음)", () => {
    const rows = buildOrderExportRows(order);
    const header = rows.findIndex((r) => r[0] === "순번");
    expect(rows[header + 1][1]).toBe("600477");
    expect(rows[header + 2][10]).toBe(Math.round(38600 * 90 * 1.1));
    expect(rows.some((r) => String(r[3]).startsWith("확정총액"))).toBe(false);
    expect(buildOrderExportRows({ ...order, confirmedTotal: 7430500 }).some((r) => String(r[3]).startsWith("확정총액"))).toBe(true);
  });
});
