import { describe, expect, it } from "vitest";
import { extractItems, fingerprintSource, guessColumns, parseSku } from "./parse-sheet";

const sheet: unknown[][] = [
  ["출고 요청서"],
  [],
  ["받는분", "연락처", "주소", "상품명", "수량"],
  ["홍길동", "010-0000-0000", "서울 어딘가", "604672 Pro IV 16mm", 2],
  ["홍길동", "010-0000-0000", "서울 어딘가", "604673 Pro IV 14mm", "3"],
  ["홍길동", "010-0000-0000", "서울 어딘가", "604672 pro iv 16mm", 1],
  ["", "", "", "합계", 6],
  ["", "", "", "", ""],
  ["", "", "", "이름만 있는 줄", ""],
];

describe("guessColumns", () => {
  it("위쪽에 설명 줄이 있어도 머리글 줄과 열을 찾는다", () => {
    const g = guessColumns(sheet);
    expect(g.headerRow).toBe(2);
    expect(g.productCol).toBe(3);
    expect(g.qtyCol).toBe(4);
  });
  it("못 찾으면 -1을 돌려주고 첫 줄을 머리글로 본다", () => {
    const g = guessColumns([["A", "B"], ["x", 1]]);
    expect(g.productCol).toBe(-1);
    expect(g.qtyCol).toBe(-1);
    expect(g.headerRow).toBe(0);
  });
});

describe("extractItems", () => {
  it("선택한 두 열만 읽고, 같은 품목은 수량을 합치고, 합계·빈 줄은 건너뛴다", () => {
    const r = extractItems(sheet, 2, 3, 4);
    expect(r.items).toEqual([
      { product_name: "604672 Pro IV 16mm", sku: "604672", qty: 3 },
      { product_name: "604673 Pro IV 14mm", sku: "604673", qty: 3 },
    ]);
    expect(r.skipped).toEqual([{ row: 9, reason: "수량이 1 이상의 정수가 아닙니다" }]);
  });
  it("결과에 다른 열(이름·연락처·주소) 값이 들어 있지 않다", () => {
    const text = JSON.stringify(extractItems(sheet, 2, 3, 4));
    expect(text).not.toContain("홍길동");
    expect(text).not.toContain("010");
    expect(text).not.toContain("서울");
  });
  it("0·소수·너무 큰 수량은 읽지 않는다", () => {
    const r = extractItems([["상품명", "수량"], ["a", 0], ["b", 1.5], ["c", 100000], ["d", "1,200"]], 0, 0, 1);
    expect(r.items).toEqual([{ product_name: "d", sku: null, qty: 1200 }]);
    expect(r.skipped).toHaveLength(3);
  });
});

describe("parseSku / fingerprintSource", () => {
  it("맨 앞 5~6자리 숫자만 SKU", () => {
    expect(parseSku("604672 Pro")).toBe("604672");
    expect(parseSku("18500 Hyperion")).toBe("18500");
    expect(parseSku("2026 새해")).toBeNull();
    expect(parseSku("1234567 길다")).toBeNull();
  });
  it("순서·대소문자가 달라도 같은 지문 재료", () => {
    const a = fingerprintSource("가나다 클럽", "2026-12-01", [{ product_name: "A x", qty: 1 }, { product_name: "B", qty: 2 }]);
    const b = fingerprintSource(" 가나다 클럽", "2026-12-01", [{ product_name: "b", qty: 2 }, { product_name: "a X", qty: 1 }]);
    expect(a).toBe(b);
  });
});
