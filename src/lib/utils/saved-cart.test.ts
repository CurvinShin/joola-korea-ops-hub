import { describe, expect, it } from "vitest";
import { MAX_SAVED_LINES, sameSavedCart, sanitizeSavedCartLines } from "@/lib/utils/saved-cart";

describe("sanitizeSavedCartLines", () => {
  it("배열이 아니면 빈 장바구니", () => {
    expect(sanitizeSavedCartLines(null)).toEqual([]);
    expect(sanitizeSavedCartLines({})).toEqual([]);
  });

  it("모양이 틀린 줄·0개·음수는 버린다", () => {
    const out = sanitizeSavedCartLines([
      { productId: "a", quantity: 2, isDemo: false },
      { productId: "", quantity: 1, isDemo: false },
      { productId: "b", quantity: 0, isDemo: false },
      { productId: "c", quantity: -3, isDemo: false },
      { quantity: 1, isDemo: false },
      "x",
    ]);
    expect(out).toEqual([{ productId: "a", quantity: 2, isDemo: false }]);
  });

  it("수량은 정수로 내리고, 같은 상품·구분은 합친다", () => {
    const out = sanitizeSavedCartLines([
      { productId: "a", quantity: 2.9, isDemo: false },
      { productId: "a", quantity: 1, isDemo: false },
      { productId: "a", quantity: 1, isDemo: true },
    ]);
    expect(out).toEqual([
      { productId: "a", quantity: 3, isDemo: false },
      { productId: "a", quantity: 1, isDemo: true },
    ]);
  });

  it("줄 수는 상한까지만 저장한다", () => {
    const many = Array.from({ length: MAX_SAVED_LINES + 50 }, (_, i) => ({
      productId: `p${i}`,
      quantity: 1,
      isDemo: false,
    }));
    expect(sanitizeSavedCartLines(many)).toHaveLength(MAX_SAVED_LINES);
  });
});

describe("sameSavedCart", () => {
  it("순서가 달라도 내용이 같으면 같다", () => {
    const a = [
      { productId: "a", quantity: 1, isDemo: false },
      { productId: "b", quantity: 2, isDemo: true },
    ];
    expect(sameSavedCart(a, [...a].reverse())).toBe(true);
  });

  it("수량이 다르면 다르다", () => {
    expect(
      sameSavedCart([{ productId: "a", quantity: 1, isDemo: false }], [{ productId: "a", quantity: 2, isDemo: false }])
    ).toBe(false);
  });
});
