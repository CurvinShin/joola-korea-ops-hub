import { describe, expect, it } from "vitest";
import { RENEWAL_PADDLE_MIX, renewalPaddleMixText, renewalPaddleQuantityText, renewalPaddleTotal } from "./renewal-sponsorship";

describe("renewal sponsorship", () => {
  it("등급별 합계는 20 / 12 / 8개", () => {
    expect(renewalPaddleTotal("pro")).toBe(20);
    expect(renewalPaddleTotal("edge")).toBe(12);
    expect(renewalPaddleTotal("champion")).toBe(8);
  });

  it("구성 비율 합계는 100%", () => {
    expect(RENEWAL_PADDLE_MIX.pro + RENEWAL_PADDLE_MIX.edge + RENEWAL_PADDLE_MIX.champion).toBe(100);
  });

  it("문구가 만들어진다", () => {
    expect(renewalPaddleQuantityText("edge")).toBe("시타(데모)용 6개, 디스플레이용 6개, 합계 12개");
    expect(renewalPaddleMixText()).toBe("프로급 패들 30%, 엣지급 패들 40%, 챔피언급 패들 30%");
  });
});
