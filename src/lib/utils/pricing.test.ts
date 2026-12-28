import { describe, expect, it } from "vitest";
import { calcDealerUnitPrice, calcDemoPrice } from "./pricing";

describe("calcDemoPrice", () => {
  it("기본은 소비자가 65% 할인 = 공급가 (소비자가를 1.1로 나누지 않음, 100원 반올림)", () => {
    expect(calcDemoPrice(299000)).toBe(104700);
    expect(calcDemoPrice(299000, null)).toBe(104700);
  });

  it("소비자가 28,900원 상품은 데모가 10,100원 (소비자가 x 35%)", () => {
    expect(calcDemoPrice(28900)).toBe(10100);
  });

  it("상품별 데모 할인율이 있으면 그 값을 쓴다 (PRO IV 55%)", () => {
    expect(calcDemoPrice(141900, 55)).toBe(63900);
  });
});

describe("calcDealerUnitPrice — 데모구매", () => {
  const base = { productType: "hardgoods" as const, discountRatePercent: 35 };

  it("상품별 데모 할인율은 데모구매에만 적용되고 고정 딜러가와 무관하다", () => {
    const params = { ...base, mapPrice: 141900, fixedDealerPrice: 96700, demoDiscountPercent: 55 };
    expect(calcDealerUnitPrice({ ...params, isDemo: false })).toBe(96700);
    expect(calcDealerUnitPrice({ ...params, isDemo: true })).toBe(63900);
  });

  it("데모 할인율이 없으면 기존처럼 65%", () => {
    expect(calcDealerUnitPrice({ ...base, mapPrice: 141900, isDemo: true })).toBe(calcDemoPrice(141900));
  });
});
