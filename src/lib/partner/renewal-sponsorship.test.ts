import { describe, expect, it } from "vitest";
import { RENEWAL_PADDLE_MIX, renewalPaddleMixText, renewalPaddleQuantityText, renewalPaddleTotal } from "./renewal-sponsorship";

describe("renewal sponsorship", () => {
  it("등급별 합계는 14 / 8 / 6개", () => {
    expect(renewalPaddleTotal("pro")).toBe(14);
    expect(renewalPaddleTotal("edge")).toBe(8);
    expect(renewalPaddleTotal("champion")).toBe(6);
  });

  it("구성 비율 합계는 100%", () => {
    expect(RENEWAL_PADDLE_MIX.pro + RENEWAL_PADDLE_MIX.edge + RENEWAL_PADDLE_MIX.champion).toBe(100);
  });

  it("문구가 만들어진다", () => {
    expect(renewalPaddleQuantityText("edge")).toBe("시타(데모)용 4개, 디스플레이용 4개, 합계 8개");
    expect(renewalPaddleMixText()).toBe("프로급 패들 30%, 엣지급 패들 40%, 챔피언급 패들 30%");
  });
});
