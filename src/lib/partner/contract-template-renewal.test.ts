import { describe, expect, it } from "vitest";
import { contractPlainText } from "./contract-template";
import { RENEWAL_CONTRACT_TEMPLATE_VERSION, renderRenewalContract } from "./contract-template-renewal";

const base = {
  facilityName: "테스트 피클볼장",
  address: "서울시 마포구 테스트로 1",
  businessNumber: "123-45-67890",
  representativeName: "홍길동",
  courts: 4,
  paddlePlan: null as string | null,
};

describe("renderRenewalContract", () => {
  it("제1~11조가 순서대로 나온다", () => {
    const c = renderRenewalContract({ ...base, tier: "edge" });
    expect(c.version).toBe(RENEWAL_CONTRACT_TEMPLATE_VERSION);
    expect(c.title).toContain("재계약서");
    expect(c.articles).toHaveLength(11);
    c.articles.forEach((a, i) => expect(a.title.startsWith(`제${i + 1}조`)).toBe(true));
  });

  it("등급 이름과 시설 정보가 들어간다", () => {
    const text = contractPlainText(renderRenewalContract({ ...base, tier: "pro" }));
    expect(text).toContain("Pro Court");
    expect(text).toContain("테스트 피클볼장");
    expect(text).toContain("123-45-67890");
  });

  it("후원 패들의 구체적인 모델을 적으면 그대로 들어가고, 비우면 추후 안내 문구가 들어간다", () => {
    const withPlan = contractPlainText(renderRenewalContract({ ...base, tier: "edge", paddlePlan: "OO 모델 위주" }));
    expect(withPlan).toContain("OO 모델 위주");
    const without = contractPlainText(renderRenewalContract({ ...base, tier: "edge" }));
    expect(without).toContain("계약일 이후 이메일 등으로 알려 드립니다");
  });

  it("등급별 후원 수량이 계약서에 명확히 적힌다", () => {
    const pro = contractPlainText(renderRenewalContract({ ...base, tier: "pro" }));
    expect(pro).toContain("시타(데모)용 10개, 디스플레이용 10개, 합계 20개");
    const edge = contractPlainText(renderRenewalContract({ ...base, tier: "edge" }));
    expect(edge).toContain("시타(데모)용 6개, 디스플레이용 6개, 합계 12개");
    const champion = contractPlainText(renderRenewalContract({ ...base, tier: "champion" }));
    expect(champion).toContain("시타(데모)용 4개, 디스플레이용 4개, 합계 8개");
  });

  it("패들 구성 비율과 크레딧 폐지, 기본 지급품 추가 없음 문구가 있다", () => {
    const text = contractPlainText(renderRenewalContract({ ...base, tier: "champion" }));
    expect(text).toContain("프로급 패들 30%, 엣지급 패들 40%, 챔피언급 패들 30%");
    expect(text).toContain("크레딧(금액) 지급이 아니라");
    expect(text).toContain("기본 지급품(공, 볼캐디, 배리어 등)의 추가 지급이 포함되지 않습니다");
    expect(text).not.toContain("처음 계약하는 시설보다");
  });

  it("없어진 조항을 가리키는 문장이 남지 않는다", () => {
    for (const tier of ["pro", "edge", "champion"] as const) {
      const text = contractPlainText(renderRenewalContract({ ...base, tier }));
      expect(text).not.toContain("제3조 제5항");
      expect(text).not.toContain("임시 네트 사용");
      // 최초 계약서에만 있던 개점 패들·프로네트 무상 지급 문구는 없다.
      expect(text).not.toContain("개점 패들");
    }
  });

  it("같은 입력이면 같은 글이 나온다(서명 지문 안정성)", () => {
    const a = contractPlainText(renderRenewalContract({ ...base, tier: "edge" }));
    const b = contractPlainText(renderRenewalContract({ ...base, tier: "edge" }));
    expect(a).toBe(b);
  });
});
