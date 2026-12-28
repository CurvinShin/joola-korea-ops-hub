import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { createClient } from "@/lib/supabase/server";
import { dealerOrderStatusLabel, dealerOrderTypeLabel } from "@/lib/utils/labels";
import { buildOrderExportRows, type ExportOrder } from "@/lib/utils/order-export";

export const dynamic = "force-dynamic";

/**
 * 딜러 주문 1건을 엑셀로 내려받는다. 주문 상태와 상관없이(입금 확인·확정 전 draft 포함) 받을 수 있다 —
 * 회사에 승인 보고를 먼저 하고 그 뒤에 확정하기 위해서다. 읽기 전용이라 주문은 바뀌지 않는다.
 * 권한은 DB(RLS)에 맡긴다: 직원은 모든 주문, 딜러는 본인 주문만 조회된다. 조회가 안 되면 404.
 */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const { data, error } = await supabase
    .from("dealer_orders")
    .select(
      "id, order_date, status, order_type, order_number, auto_shipping_fee, manual_shipping_fee, confirmed_total_amount, dealers(name), dealer_order_items(quantity, unit_price, is_demo, products(sku, ezadmin_code, name, unit_price))"
    )
    .eq("id", params.id)
    .maybeSingle();
  if (error) return new NextResponse(error.message, { status: 500 });
  if (!data) return new NextResponse("Not found", { status: 404 });

  const row = data as any;
  const order: ExportOrder = {
    dealerName: row.dealers?.name ?? "",
    orderNumber: row.order_number ?? null,
    orderDate: row.order_date,
    statusLabel: dealerOrderStatusLabel[row.status] ?? row.status,
    orderTypeLabel: dealerOrderTypeLabel[row.order_type] ?? row.order_type,
    shippingFee: Number(row.auto_shipping_fee ?? 0) + Number(row.manual_shipping_fee ?? 0),
    confirmedTotal: row.confirmed_total_amount != null ? Number(row.confirmed_total_amount) : null,
    items: ((row.dealer_order_items ?? []) as any[]).map((it) => ({
      sku: it.products?.sku ?? "",
      ezadminCode: it.products?.ezadmin_code ?? null,
      name: String(it.products?.name ?? "").replace(/^\s*\d+\.?\s+/, ""),
      quantity: Number(it.quantity),
      unitPrice: Number(it.unit_price),
      msrp: it.products?.unit_price != null ? Number(it.products.unit_price) : null,
      isDemo: !!it.is_demo,
    })),
  };

  const ws = XLSX.utils.aoa_to_sheet(buildOrderExportRows(order));
  ws["!cols"] = [{ wch: 6 }, { wch: 10 }, { wch: 9 }, { wch: 60 }, { wch: 7 }, { wch: 7 }, { wch: 12 }, { wch: 18 }, { wch: 14 }, { wch: 12 }, { wch: 15 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "주문서");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;

  const label = [row.order_number ?? row.order_date, order.dealerName].filter(Boolean).join("_").replace(/[\\/:*?"<>|]/g, "");
  const filename = `주문서_${label}.xlsx`;
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "no-store",
    },
  });
}
