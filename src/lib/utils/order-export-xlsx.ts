import * as XLSX from "xlsx";
import { buildOrderExportRows, type ExportOrder } from "@/lib/utils/order-export";

// 주문서 엑셀 통(workbook) 만들기 — 서버(관리자·딜러 주문 내려받기)와 브라우저(주문 전 장바구니 내려받기)가 함께 쓴다.
export function buildOrderWorkbook(order: ExportOrder): XLSX.WorkBook {
  const ws = XLSX.utils.aoa_to_sheet(buildOrderExportRows(order));
  ws["!cols"] = [
    { wch: 6 }, { wch: 10 }, { wch: 9 }, { wch: 60 }, { wch: 7 }, { wch: 7 },
    { wch: 12 }, { wch: 18 }, { wch: 14 }, { wch: 12 }, { wch: 15 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "주문서");
  return wb;
}

export function orderExportFilename(order: Pick<ExportOrder, "orderNumber" | "orderDate" | "dealerName">): string {
  const label = [order.orderNumber ?? order.orderDate, order.dealerName]
    .filter(Boolean)
    .join("_")
    .replace(/[\\/:*?"<>|]/g, "");
  return `주문서_${label}.xlsx`;
}
