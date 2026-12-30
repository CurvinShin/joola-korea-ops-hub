import { describe, expect, it, vi, beforeEach } from "vitest";
import * as XLSX from "xlsx";

// 주문서 엑셀 다운로드 API 점검: 입금 확인 전(draft) 주문도 받아지는지, 내용·합계가 맞는지, 권한/없는 주문 처리.
let user: { id: string } | null = { id: "u1" };
let orderRow: unknown = null;

vi.mock("@/lib/supabase/server", () => ({
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user } }) },
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: orderRow, error: null }) }),
      }),
    }),
  }),
}));

import { GET } from "./route";

const draftOrder = {
  id: "o1",
  order_date: "2027-01-10",
  status: "draft",
  order_type: "regular",
  order_number: "KR14-2701",
  auto_shipping_fee: 0,
  manual_shipping_fee: null,
  confirmed_total_amount: 7430500,
  dealers: { name: "나스포" },
  dealer_order_items: [
    { quantity: 85, unit_price: 38600, is_demo: false, products: { sku: "600477", ezadmin_code: "07860", name: "600477. JOOLA Dash Pickleball Paddle - Bolt Blue", unit_price: 69000 } },
    { quantity: 90, unit_price: 38600, is_demo: false, products: { sku: "600478", ezadmin_code: "07861", name: "JOOLA Dash Pickleball Paddle - Crash Aqua", unit_price: 69000 } },
  ],
};

async function sheetRows(res: Response) {
  const wb = XLSX.read(Buffer.from(await res.arrayBuffer()), { type: "buffer" });
  expect(wb.SheetNames).toEqual(["주문서"]);
  return XLSX.utils.sheet_to_json<(string | number)[]>(wb.Sheets["주문서"], { header: 1 });
}

describe("GET /dealer-orders/[id]/export", () => {
  beforeEach(() => {
    user = { id: "u1" };
    orderRow = draftOrder;
  });

  it("입금 확인 대기(draft) 주문도 엑셀로 받아진다 (파일명·형식·내용·합계)", async () => {
    const res = await GET(new Request("http://x"), { params: { id: "o1" } });
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("spreadsheetml.sheet");
    const cd = res.headers.get("Content-Disposition") ?? "";
    expect(decodeURIComponent(cd)).toContain("주문서_KR14-2701_나스포.xlsx");

    const rows = await sheetRows(res);
    const flat = rows.map((r) => (r ?? []).join("|"));
    expect(flat.some((l) => l.startsWith("상태|입금 확인 대기"))).toBe(true);
    const header = rows.findIndex((r) => r?.[0] === "순번");
    expect(rows[header + 1].slice(0, 6)).toEqual([1, "600477", "07860", "JOOLA Dash Pickleball Paddle - Bolt Blue", "일반", 85]);
    expect(rows[header + 1][8]).toBe(85 * 38600);
    const total = rows.find((r) => String(r?.[3]).startsWith("상품 합계"))!;
    expect(total[5]).toBe(175);
    expect(total[8]).toBe(6755000);
    expect(total[10]).toBe(7430500);
    const confirmed = rows.find((r) => String(r?.[3]).startsWith("확정총액"))!;
    expect(confirmed[10]).toBe(7430500);
  });

  it("로그인하지 않았으면 401, 조회되지 않는 주문(권한 없음 포함)은 404", async () => {
    user = null;
    expect((await GET(new Request("http://x"), { params: { id: "o1" } })).status).toBe(401);
    user = { id: "u1" };
    orderRow = null;
    expect((await GET(new Request("http://x"), { params: { id: "zzz" } })).status).toBe(404);
  });
});
