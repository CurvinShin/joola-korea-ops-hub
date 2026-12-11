// 재계약 신청 페이지 맨 위에 보여 주는 "2027년 달라지는 재계약 조건" 안내.
// 내용을 고치면 lib/actions/partner-renewals.ts의 RENEWAL_NOTICE_VERSION(확정일)도 같이 올린다.
// 재계약서 문구(lib/partner/contract-template-renewal.ts)와 서로 맞아야 한다.

type Block = { title: string; items: string[] };

const BLOCKS: Block[] = [
  {
    title: "1. 계약 기간",
    items: [
      "재계약의 계약 기간은 양 당사자가 서명한 날부터 1년이며, 자동으로 갱신되지 않습니다.",
      "계약 기간이 끝나기 전에 다시 갱신 신청을 해 주셔야 합니다.",
    ],
  },
  {
    title: "2. 후원 방식이 달라집니다",
    items: [
      "크레딧을 지급하던 방식에서, 코트 등급에 따라 데모 패들을 차등 후원하는 방식으로 바뀝니다.",
      "후원하는 패들의 종류와 수량은 JOOLA가 지정합니다. JOOLA의 모든 신제품이 후원 대상은 아니며, 후원 패들은 이용자 시타(체험)용으로 사용합니다.",
    ],
  },
  {
    title: "3. 코트 등급은 아래 질문의 답변으로 정해집니다",
    items: [
      "이 페이지의 질문에 답하시면 코트 등급(Pro / Edge / Champion Court)이 자동으로 계산되어 바로 보입니다.",
      "제출하신 내용은 JOOLA KOREA가 다시 확인한 뒤 최종 등급을 확정합니다. 확인 결과에 따라 예상 등급과 달라질 수 있습니다.",
    ],
  },
  {
    title: "4. 기존 파트너 시설의 조건",
    items: [
      "같은 등급이라면 처음 계약하는 시설보다 더 많은 수량의 데모 패들을 후원합니다.",
      "이미 지급받으신 기본 지급품(공, 볼캐디, 배리어 등)에 더해 기본 지급품을 추가로 지급하지는 않습니다.",
    ],
  },
  {
    title: "5. 진행 순서",
    items: [
      "① 이 페이지를 작성해 제출합니다. 제출하면 예상 코트 등급이 바로 나옵니다.",
      "② JOOLA KOREA가 내용을 확인하고 승인하면, 결과 확인 링크에 재계약서가 열립니다.",
      "③ 재계약서를 읽어 보시고 대표자께서 전자서명을 하시면, JOOLA KOREA 대표 서명 후 재계약이 체결됩니다.",
    ],
  },
];

export function RenewalNotice() {
  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
      <h2 className="text-base font-semibold text-slate-900">2027년부터 달라지는 재계약 조건</h2>
      {BLOCKS.map((b) => (
        <div key={b.title} className="space-y-1">
          <h3 className="font-medium text-slate-900">{b.title}</h3>
          <ul className="list-disc space-y-1 pl-5">
            {b.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
