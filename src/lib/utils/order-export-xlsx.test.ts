import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { buildOrderWorkbook, orderExportFilename } from "./order-export-xlsx";
import type { ExportOrder } from "./order-export";

// 주문 전 장바구니(번호 없음, 접수 전)도 엑셀로 만들어지는지 — 딜러 화면 "엑셀 다운로드"가 쓰는 경로.
const cart: ExportOrder = {
  dealerName: "테스트딜러",
  orderNumber: null,
  orderDate: "2026-12-30",
  statusLabel: "주문 전 (아직 접수되지 않음)",
  orderTypeLabel: "장바구니",
  shippingFee: 0,
  confirmedTotal: null,
  items: [
    { sku: "602767", ezadminCode: null, name: "Perseus Pro V Year Of The Goat", quantity: 2, unitPrice: 277100, msrp: 469000, isDemo: false },
    { sku: "600477", ezadminCode: null, name: "Dash Bolt Blue", quantity: 1, unitPrice: 24200, msrp: 69000, isDemo: true },
  ],
};

describe("주문서 엑셀 통 (장바구니)", () => {
  it("번호 없는 주문은 주문일로 파일명을 만들고 특수문자를 뺀다", () => {
    expect(orderExportFilename(cart)).toBe("주문서_2026-12-30_테스트딜러.xlsx");
    expect(orderExportFilename({ ...cart, dealerName: "a/b:c" })).toBe("주문서_2026-12-30_abc.xlsx");
  });

  it("다시 읽으면 품목·합계가 맞다 (일반 + 데모 한 줄씩)", () => {
    const buf = XLSX.write(buildOrderWorkbook(cart), { type: "buffer", bookType: "xlsx" }) as Buffer;
    const wb = XLSX.read(buf, { type: "buffer" });
    const rows = XLSX.utils.sheet_to_json<(string | number)[]>(wb.Sheets["주문서"], { header: 1 });
    const h = rows.findIndex((r) => r?.[0] === "순번");
    expect(rows[h + 1][4]).toBe("일반");
    expect(rows[h + 2][4]).toBe("데모");
    const total = rows.find((r) => String(r?.[3]).startsWith("상품 합계"))!;
    expect(total[5]).toBe(3);
    expect(total[8]).toBe(2 * 277100 + 24200);
    expect(rows.some((r) => String(r?.[3]).startsWith("확정총액"))).toBe(false);
  });
});
