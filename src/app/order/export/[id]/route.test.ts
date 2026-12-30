import { describe, expect, it, vi } from "vitest";

// 딜러 화면 경로(/order/export/[id]) — 딜러 계정은 /order 아래만 접근 가능(middleware)해서 같은 내용을 이 경로로도 연다.
vi.mock("@/lib/supabase/server", () => ({
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user: { id: "dealer-user" } } }) },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: {
              id: "o1",
              order_date: "2026-12-30",
              status: "draft",
              order_type: "regular",
              order_number: null,
              auto_shipping_fee: 5500,
              manual_shipping_fee: null,
              confirmed_total_amount: null,
              dealers: { name: "딜러A" },
              dealer_order_items: [
                { quantity: 1, unit_price: 100000, is_demo: false, products: { sku: "1", ezadmin_code: "00001", name: "X", unit_price: 200000 } },
              ],
            },
            error: null,
          }),
        }),
      }),
    }),
  }),
}));

import { GET } from "./route";

describe("GET /order/export/[id] (딜러)", () => {
  it("입금 확인 대기(draft) 주문 엑셀이 내려온다", async () => {
    const res = await GET(new Request("http://x"), { params: { id: "o1" } });
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("spreadsheetml.sheet");
    expect(decodeURIComponent(res.headers.get("Content-Disposition") ?? "")).toContain("주문서_2026-12-30_딜러A.xlsx");
    expect((await res.arrayBuffer()).byteLength).toBeGreaterThan(1000);
  });
});
