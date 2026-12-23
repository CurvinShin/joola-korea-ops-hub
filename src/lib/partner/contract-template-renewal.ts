import type { FacilityTier } from "@/lib/types/database.types";
import { renewalPaddleMixText, renewalPaddleQuantityText } from "./renewal-sponsorship";
import { PRONET_PRICE, SYMMETRY_NET_PRICE, won } from "./onboarding";
import {
  JOOLA_COMPANY,
  renderContract,
  type ContractArticle,
  type RenderedContract,
} from "./contract-template";

// 재계약서 문구(2027년 갱신부터 적용되는 조건). 최초 계약서(contract-template.ts)와 다른 부분은
// 제1~4조(목적·기간, 갱신, JOOLA의 지원, 네트)뿐이고, 제5~11조는 최초 계약서에서 그대로 가져온다
// (그래서 최초 계약서 문구를 고치면 재계약서에도 같이 반영된다).
// 이 문구는 법무 검토 전 초안이다. 바꾸면 RENEWAL_CONTRACT_TEMPLATE_VERSION을 올려야 한다
// (이미 서명된 계약서에는 영향이 없다: 계약서는 만들어질 때의 문구를 그대로 DB에 저장한다).

export const RENEWAL_CONTRACT_TEMPLATE_VERSION = "2027-renewal-3";

export interface RenewalContractInput {
  facilityName: string;
  address: string;
  businessNumber: string;
  representativeName: string;
  tier: FacilityTier;
  courts: number;
  // 담당자가 승인할 때 적는 이번 후원 패들의 구체적인 모델(선택). 비어 있으면 '추후 안내' 문구가 들어간다.
  paddlePlan: string | null;
}

const TIER_NAME: Record<FacilityTier, string> = {
  pro: "Pro Court",
  edge: "Edge Court",
  champion: "Champion Court",
};

// 최초 계약서에서 가져온 조항 중 재계약서에서는 맞지 않는 부분을 고친다.
// 원문이 바뀌어 찾지 못하면 조용히 넘어가지 않고 오류를 내서, 테스트에서 바로 드러나게 한다.
function replaceOnce(text: string, pattern: string | RegExp, replacement: string): string {
  const next = text.replace(pattern, replacement);
  if (next === text) throw new Error(`재계약서 문구를 고칠 곳을 찾지 못했습니다: ${String(pattern)}`);
  return next;
}

export function renderRenewalContract(input: RenewalContractInput): RenderedContract {
  const { tier, courts } = input;
  const tierName = TIER_NAME[tier];
  const base = renderContract({
    facilityName: input.facilityName,
    address: input.address,
    businessNumber: input.businessNumber,
    representativeName: input.representativeName,
    tier,
    courts,
    pronetPurchaseQty: 0,
    symmetryPurchaseQty: 0,
  });

  // 최초 계약서의 제2조(갱신)와 제5~11조를 가져온다.
  const renewalClause = base.articles[1];
  const shared = base.articles.slice(4).map((a): ContractArticle => ({ ...a, clauses: a.clauses.map((c) => ({ ...c })) }));

  // 제5조: 제4조(네트)의 '임시 네트 사용' 항을 가리키는 문장은 재계약서에 그 항이 없으므로 뺀다.
  shared[0].clauses = shared[0].clauses.map((c) =>
    c.text.includes("임시 네트 사용은 예외")
      ? { ...c, text: replaceOnce(c.text, / 또한 제4조 제\d+항의 임시 네트 사용은 예외로 합니다\./, "") }
      : c,
  );
  // 제6조: '제3조 제5항'(공 추가 지급)의 계산 방식을 가리키던 부분을 그 자리에 풀어 쓴다.
  shared[1].clauses = shared[1].clauses.map((c) =>
    c.text.startsWith("등급 상향 요청:")
      ? {
          ...c,
          text: replaceOnce(
            c.text,
            "제3조 제5항의 방식(JOOLA 또는 공식 파트너로부터 받은 구매 견적서를 소비자가로 환산)",
            "JOOLA 또는 공식 파트너로부터 받은 구매 견적서를 소비자가로 환산하는 방식(소비자에게 판매할 목적으로 구매한 제품만 인정하며, 시설 운영용 제품·대관료·레슨비는 제외)",
          ),
        }
      : c,
  );

  const paddlePlan = input.paddlePlan?.trim();
  const articles: ContractArticle[] = [
    {
      title: "제1조 (목적과 계약 기간)",
      clauses: [
        { text: `본 계약은 2027년부터 적용되는 새로운 조건의 브랜드 파트너십 재계약으로, JOOLA가 브랜드 파트너에게 ${tierName} 등급에 따른 지원을 제공하고, 브랜드 파트너가 시설에서 JOOLA 브랜드를 노출·홍보하는 조건을 정합니다.` },
        { text: "계약 기간은 양 당사자가 모두 서명한 날(이하 \"계약일\")부터 1년입니다." },
        { text: "브랜드 파트너가 JOOLA와 이전에 체결한 브랜드 파트너십 계약의 지원 조건은 계약일부터 본 계약의 조건으로 대체됩니다. 다만 이미 지급받은 지급품에는 영향이 없습니다." },
        { text: "브랜드 파트너는 계약 기간 동안 해당 시설을 운영합니다." },
      ],
    },
    renewalClause,
    {
      title: "제3조 (JOOLA의 지원)",
      clauses: [
        { text: `본 계약의 등급은 브랜드 파트너가 재계약 신청서에 답변한 내용을 JOOLA가 확인하여 정한 ${tierName}이며, 시설의 코트 수는 ${courts}면입니다.` },
        { text: `패들 후원: JOOLA는 등급에 따라 다음 수량의 패들을 후원합니다. ${tierName}: ${renewalPaddleQuantityText(tier)}.` },
        { text: `후원 패들의 종류(모델)는 JOOLA가 지정하며, ${renewalPaddleMixText()}의 비율을 기준으로 합니다. 수량이 나누어떨어지지 않으면 JOOLA가 이 비율에 가깝게 조정합니다. JOOLA의 모든 신제품이 후원 대상은 아닙니다.` },
        {
          text: paddlePlan
            ? `이번 재계약에서 JOOLA가 지정한 후원 패들의 구체적인 모델은 다음과 같습니다: ${paddlePlan}`
            : "구체적인 모델은 JOOLA가 재고 상황에 맞추어 지정하여 계약일 이후 이메일 등으로 알려 드립니다.",
        },
        { text: "시타(데모)용 패들은 이용자 시타(체험)에, 디스플레이용 패들은 시설 안 진열에 사용하며, 후원 패들은 판매하지 않습니다." },
        { text: "본 계약의 후원은 크레딧(금액) 지급이 아니라 등급에 따른 패들 후원 방식입니다." },
        { text: "재계약에는 기본 지급품(공, 볼캐디, 배리어 등)의 추가 지급이 포함되지 않습니다. 이미 지급받은 지급품의 소유권은 브랜드 파트너에게 있습니다." },
        { text: "지급품의 분실·파손에 대한 추가 지급, 보증, 교환은 하지 않습니다. 더 필요한 패들은 구매하셔야 합니다." },
      ],
    },
    {
      title: "제4조 (네트)",
      clauses: [
        { text: "재계약으로 네트를 추가로 무상 지급하지 않습니다." },
        { text: `추가로 필요한 JOOLA 네트는 구매하실 수 있습니다. 프로네트는 1개당 ${won(PRONET_PRICE)}, 시미트리 네트는 1개당 ${won(SYMMETRY_NET_PRICE)}이며 모두 부가세를 포함한 금액입니다.` },
      ],
    },
    ...shared,
  ];

  return {
    version: RENEWAL_CONTRACT_TEMPLATE_VERSION,
    title: "JOOLA 브랜드 파트너십 재계약서",
    preamble:
      `본 계약서("계약")는 ${JOOLA_COMPANY.nameKo}(${JOOLA_COMPANY.nameEn})(사업자등록번호 ${JOOLA_COMPANY.businessNumber}, 소재지 ${JOOLA_COMPANY.address})(이하 "JOOLA")와 ` +
      `${input.facilityName}(사업자등록번호 ${input.businessNumber}, 소재지 ${input.address}, 대표자 ${input.representativeName})(이하 "브랜드 파트너") 간에 다음과 같이 체결합니다.`,
    articles,
  };
}
