import { describe, expect, it } from "vitest";
import { calcDealerUnitPrice, calcDemoPrice } from "./pricing";

describe("calcDemoPrice", () => {
  it("기본은 소비자가 65% 할인 (부가세 제외, 100원 반올림)", () => {
    expect(calcDemoPrice(299000)).toBe(95100);
    expect(calcDemoPrice(299000, null)).toBe(95100);
  });

  it("상품별 데모 할인율이 있으면 그 값을 쓴다 (PRO IV 55%)", () => {
    expect(calcDemoPrice(141900, 55)).toBe(58000);
  });
});

describe("calcDealerUnitPrice — 데모구매", () => {
  const base = { productType: "hardgoods" as const, discountRatePercent: 35 };

  it("상품별 데모 할인율은 데모구매에만 적용되고 고정 딜러가와 무관하다", () => {
    const params = { ...base, mapPrice: 141900, fixedDealerPrice: 96700, demoDiscountPercent: 55 };
    expect(calcDealerUnitPrice({ ...params, isDemo: false })).toBe(96700);
    expect(calcDealerUnitPrice({ ...params, isDemo: true })).toBe(58000);
  });

  it("데모 할인율이 없으면 기존처럼 65%", () => {
    expect(calcDealerUnitPrice({ ...base, mapPrice: 141900, isDemo: true })).toBe(calcDemoPrice(141900));
  });
});
