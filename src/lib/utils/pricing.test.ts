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

describe("데모가격 — 실제 상품 예시 (공급가 = 소비자가 x 35%, 부가세는 경리나라에서 추가)", () => {
  const base = { productType: "hardgoods" as const, discountRatePercent: 35, isDemo: true };

  it("DASH(소비자가 69,000원, 고정 공급가 38,600원)의 데모는 24,200원", () => {
    expect(calcDealerUnitPrice({ ...base, mapPrice: 69000, fixedDealerPrice: 38600 })).toBe(24200);
  });

  it("소비자가 469,000원 패들의 데모는 164,200원", () => {
    expect(calcDealerUnitPrice({ ...base, mapPrice: 469000 })).toBe(164200);
  });

  it("일반 주문은 데모 계산의 영향을 받지 않는다 (DASH 고정 공급가 38,600원)", () => {
    expect(calcDealerUnitPrice({ ...base, isDemo: false, mapPrice: 69000, fixedDealerPrice: 38600 })).toBe(38600);
  });
});

