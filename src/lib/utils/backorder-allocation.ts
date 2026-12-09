// 백오더(재고 마이너스) 품목이 "누구에게" 못 나가고 있는지 계산한다.
//
// 딜러 주문은 입금 확인 시점에 재고를 차감하므로(0008), 재고가 모자란 채로 확정된 주문이
// 있으면 재고가 마이너스가 된다. 먼저 입금 확인된 주문이 재고를 가져간 것으로 보고,
// 부족분(마이너스 수량)은 "가장 나중에 입금 확인된 주문부터" 거꾸로 채워 나간다.
// (먼저 주문한 딜러가 먼저 받는 순서와 같다.)
//
// 아직 출고되지 않은 확정 주문(status = confirmed)만 대상이다. 합쳐서도 부족분을 다 설명하지
// 못하면(스마트스토어 판매·직접 출고 등으로 내려간 경우) 남은 수량을 unexplainedQty로 돌려준다.

export interface BackorderOrderLine {
  orderId: string;
  orderNumber: string | null;
  dealerName: string;
  quantity: number;
  isDemo: boolean;
  // 입금 확인 시각(없으면 주문 생성 시각). ISO 문자열.
  confirmedAt: string;
}

export interface BackorderShare {
  orderId: string;
  orderNumber: string | null;
  dealerName: string;
  /** 그 주문의 이 제품 주문 수량(데모 포함) */
  orderedQty: number;
  /** 그 중 재고가 모자라 아직 못 나가는 수량 */
  shortQty: number;
  hasDemo: boolean;
  confirmedAt: string;
}

export interface BackorderAllocation {
  shares: BackorderShare[];
  /** 확정 주문으로 설명되지 않는 부족 수량 */
  unexplainedQty: number;
}

export function allocateBackorder(shortage: number, lines: BackorderOrderLine[]): BackorderAllocation {
  if (shortage <= 0) return { shares: [], unexplainedQty: 0 };

  // 같은 주문에 정상·데모 줄이 따로 있으면 한 주문으로 합친다.
  const byOrder = new Map<string, BackorderShare>();
  for (const l of lines) {
    if (l.quantity <= 0) continue;
    const cur = byOrder.get(l.orderId);
    if (cur) {
      cur.orderedQty += l.quantity;
      cur.hasDemo = cur.hasDemo || l.isDemo;
    } else {
      byOrder.set(l.orderId, {
        orderId: l.orderId,
        orderNumber: l.orderNumber,
        dealerName: l.dealerName,
        orderedQty: l.quantity,
        shortQty: 0,
        hasDemo: l.isDemo,
        confirmedAt: l.confirmedAt,
      });
    }
  }

  // 가장 나중에 입금 확인된 주문부터. 시각이 같으면 주문 id로 순서를 고정한다.
  const newestFirst = [...byOrder.values()].sort(
    (a, b) => b.confirmedAt.localeCompare(a.confirmedAt) || a.orderId.localeCompare(b.orderId)
  );

  let remaining = shortage;
  const shares: BackorderShare[] = [];
  for (const o of newestFirst) {
    if (remaining <= 0) break;
    const take = Math.min(o.orderedQty, remaining);
    shares.push({ ...o, shortQty: take });
    remaining -= take;
  }

  // 화면에는 먼저 주문한(먼저 받아야 하는) 순서로 보여준다.
  shares.sort((a, b) => a.confirmedAt.localeCompare(b.confirmedAt) || a.orderId.localeCompare(b.orderId));
  return { shares, unexplainedQty: remaining };
}
