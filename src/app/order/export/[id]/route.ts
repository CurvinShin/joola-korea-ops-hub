import { orderExportResponse } from "@/lib/server/order-export-response";

export const dynamic = "force-dynamic";

// 딜러 화면(/order 아래라서 딜러 계정도 접근 가능): 본인이 넣은 주문 1건 엑셀 — 확정 전에도 받을 수 있다.
// 본인 주문만 조회되는 것은 DB(RLS)가 보장한다.
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  return orderExportResponse(params.id);
}
