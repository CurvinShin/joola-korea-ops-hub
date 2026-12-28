// 딜러 주문 1건을 엑셀(행·열)로 내보내기 위한 표 만들기. 회사에 승인 보고할 때 바로 쓰도록
// 주문 확정(입금 확인) 전에도 같은 모양으로 받을 수 있다. 금액은 모두 원 단위.
//  - 공급단가·공급가액은 부가세 제외, 세액은 공급가액의 10%, 합계는 부가세 포함.
//  - 배송비는 허브에 부가세 포함 금액으로 저장돼 있어 공급가액/세액으로 나눠 보여준다(주문 상세 화면과 동일).

export type ExportOrderItem = {
  sku: string;
  ezadminCode: string | null;
  name: string;
  quantity: number;
  unitPrice: number; // 공급단가 (부가세 제외)
  msrp: number | null; // 소비자가
  isDemo: boolean;
};

export type ExportOrder = {
  dealerName: string;
  orderNumber: string | null;
  orderDate: string;
  statusLabel: string;
  orderTypeLabel: string;
  shippingFee: number; // 부가세 포함
  confirmedTotal: number | null;
  items: ExportOrderItem[];
};

export type OrderExportTotals = {
  totalQty: number;
  itemsSupply: number;
  itemsVat: number;
  shippingFee: number;
  shippingSupply: number;
  shippingVat: number;
  estimatedTotal: number;
  grandTotal: number;
  isConfirmedTotal: boolean;
};

export function calcOrderExportTotals(o: ExportOrder): OrderExportTotals {
  const totalQty = o.items.reduce((s, it) => s + it.quantity, 0);
  const itemsSupply = o.items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
  const itemsVat = o.items.reduce((s, it) => s + Math.round(it.unitPrice * it.quantity * 0.1), 0);
  const shippingSupply = Math.round(o.shippingFee / 1.1);
  const shippingVat = o.shippingFee - shippingSupply;
  const estimatedTotal = itemsSupply + itemsVat + o.shippingFee;
  const isConfirmedTotal = o.confirmedTotal != null;
  return {
    totalQty,
    itemsSupply,
    itemsVat,
    shippingFee: o.shippingFee,
    shippingSupply,
    shippingVat,
    estimatedTotal,
    grandTotal: isConfirmedTotal ? Number(o.confirmedTotal) : estimatedTotal,
    isConfirmedTotal,
  };
}

/** 엑셀 시트 한 장 분량의 2차원 배열 (맨 위 요약 → 품목표 → 합계). */
export function buildOrderExportRows(o: ExportOrder): (string | number | null)[][] {
  const t = calcOrderExportTotals(o);
  const rows: (string | number | null)[][] = [
    ["주문서"],
    ["딜러", o.dealerName],
    ["주문번호", o.orderNumber ?? "(미발급)"],
    ["주문일", o.orderDate],
    ["구분", o.orderTypeLabel],
    ["상태", o.statusLabel],
    [],
    ["순번", "SKU", "상품코드", "상품명", "구분", "수량", "소비자가", "공급단가(VAT 제외)", "공급가액", "세액(10%)", "합계(VAT 포함)"],
  ];
  o.items.forEach((it, i) => {
    const supply = it.unitPrice * it.quantity;
    const vat = Math.round(supply * 0.1);
    rows.push([
      i + 1,
      it.sku,
      it.ezadminCode ?? "",
      it.name,
      it.isDemo ? "데모" : "일반",
      it.quantity,
      it.msrp,
      it.unitPrice,
      supply,
      vat,
      supply + vat,
    ]);
  });
  rows.push([]);
  rows.push(["", "", "", "상품 합계", "", t.totalQty, null, null, t.itemsSupply, t.itemsVat, t.itemsSupply + t.itemsVat]);
  rows.push(["", "", "", "배송비(VAT 포함 금액을 나눠 표시)", "", null, null, null, t.shippingSupply, t.shippingVat, t.shippingFee]);
  rows.push(["", "", "", "예상 합계 (상품 + 배송비)", "", null, null, null, t.itemsSupply + t.shippingSupply, t.itemsVat + t.shippingVat, t.estimatedTotal]);
  if (t.isConfirmedTotal) {
    rows.push(["", "", "", "확정총액 (입금 확인 시 입력, VAT 포함)", "", null, null, null, null, null, t.grandTotal]);
  }
  return rows;
}
