import { orderExportResponse } from "@/lib/server/order-export-response";

export const dynamic = "force-dynamic";

// 관리자(직원) 화면: 딜러 주문 1건 엑셀 — 상태와 상관없이(확정 전 포함) 받을 수 있다.
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  return orderExportResponse(params.id);
}
