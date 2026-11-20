"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { priceCartItemsForDealer, validateCartInput } from "@/lib/utils/dealer-cart-pricing";
import { mergeDraftOrders, type MergeOrdersResult } from "@/lib/utils/order-merge";

type PlaceOrderResult = { ok: true; message: string } | { ok: false; message: string };

/**
 * 로그인한 딜러 본인 기준으로 dealerId를 알아내서 priceCartItemsForDealer를
 * 부른다. 새 주문 생성(placeDealerCartOrder)과 딜러 자신의 draft 주문 수정
 * (updateDealerCartOrder)이 이 함수를 함께 쓴다. 실제 가격 계산 로직 자체는
 * lib/utils/dealer-cart-pricing.ts에 있어서, 관리자가 딜러 주문을 대신
 * 고치는 액션(dealer-order-admin.ts)도 그 파일에서 그대로 가져다 쓴다 —
 * "use server" 파일에 두면 모든 export가 서버 액션(async 함수)이어야
 * 한다는 Next.js 제약 때문에, 순수 유틸은 별도 파일로 뺐다.
 */
async function priceDealerCartItems(
  supabase: ReturnType<typeof createClient>,
  items: { productId: string; quantity: number; isDemo: boolean }[],
  opts?: { excludeOrderIds?: string[] }
) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, message: "로그인이 필요합니다." };

  const { data: profile } = await supabase.from("profiles").select("dealer_id").eq("id", user.id).single();
  if (!profile?.dealer_id) {
    return { ok: false as const, message: "계정에 연결된 딜러 정보가 없습니다. 관리자에게 문의해주세요." };
  }

  return priceCartItemsForDealer(supabase, profile.dealer_id, items, opts);
}

/**
 * Called from the cart review modal when a dealer taps "주문 확정". One
 * `dealer_orders` row is created for the whole cart (status "draft"), with
 * one `dealer_order_items` row per line — matching how a real 견적서 groups
 * many products (regular and demo lines side by side) into one document.
 *
 * Deliberately does NOT touch `inventory` here: stock is only decremented
 * once an admin confirms payment on /dealer-orders (see
 * confirmDealerOrderPayment in dealer-order-admin.ts). Ordering past
 * available stock is allowed on purpose — a shortfall becomes a backorder
 * signal (negative current_stock) rather than a blocked confirmation,
 * matching how 이지어드민 already treats backorders (auto re-orders on next
 * import, but doesn't always happen, so this app needs to keep it visible
 * too).
 */
export async function placeDealerCartOrder(
  items: { productId: string; quantity: number; isDemo: boolean }[]
): Promise<PlaceOrderResult> {
  const inputError = validateCartInput(items);
  if (inputError) return { ok: false, message: inputError };

  const supabase = createClient();
  const priced = await priceDealerCartItems(supabase, items);
  if (!priced.ok) return priced;

  // 딜러별/연도별 순번으로 주문 번호를 미리 발급 (예: KR05-2630). dealers 행을
  // for update로 잠그는 DB 함수라 동시 주문에도 번호가 겹치지 않는다. 번호
  // 발급이 실패해도(예: kr_code 미설정) 주문 자체는 계속 생성되도록 order_number
  // 는 null로 두고 진행한다.
  const { data: orderNumber, error: orderNumberError } = await supabase.rpc("assign_dealer_order_number", {
    p_dealer_id: priced.dealerId,
  });
  if (orderNumberError) {
    console.error("assign_dealer_order_number failed", orderNumberError);
  }

  const { data: order, error: orderError } = await supabase
    .from("dealer_orders")
    .insert({
      dealer_id: priced.dealerId,
      status: "draft",
      order_type: priced.allDemo ? "demo" : "regular",
      total_amount: priced.subtotal,
      auto_shipping_boxes: priced.autoShippingBoxes,
      auto_shipping_fee: priced.autoShippingFee,
      order_number: orderNumber ?? null,
    })
    .select("id")
    .single();
  if (orderError || !order) {
    return { ok: false, message: `주문 생성에 실패했습니다: ${orderError?.message ?? ""}` };
  }

  const { error: itemsError } = await supabase.from("dealer_order_items").insert(
    priced.rows.map((r) => ({
      order_id: order.id,
      product_id: r.product_id,
      quantity: r.quantity,
      unit_price: r.unit_price,
      is_demo: r.is_demo,
    }))
  );
  if (itemsError) {
    return { ok: false, message: `주문 상품 등록에 실패했습니다: ${itemsError.message}` };
  }

  // 주문이 접수됐으니 서버에 자동 저장해 둔 장바구니는 비운다(0085). 실패해도
  // 주문 결과에는 영향이 없다 — 화면의 장바구니가 비워지면 자동 저장이 한 번 더
  // 지운다.
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) await supabase.from("dealer_saved_carts").delete().eq("user_id", user.id);
  } catch (e) {
    console.error("saved cart clear failed", e);
  }

  revalidatePath("/order");
  return {
    ok: true,
    message: "주문이 접수되었습니다. 담당자가 재고와 배송비를 확인한 뒤 최종 견적서를 보내드릴게요.",
  };
}

/**
 * 딜러가 이미 넣은 자기 주문을 고친다 — 담당자가 아직 손대지 않은
 * (status="draft") 주문에 한해서만 허용된다(RLS에서도 0025 마이그레이션으로
 * 다시 한 번 막아둠). 품목을 통째로 다시 계산해서 교체하고, 주문번호·상태·
 * 생성일은 그대로 둔다 — 새 번호를 다시 발급받지 않는다.
 */
export async function updateDealerCartOrder(
  orderId: string,
  items: { productId: string; quantity: number; isDemo: boolean }[]
): Promise<PlaceOrderResult> {
  const inputError = validateCartInput(items);
  if (inputError) return { ok: false, message: inputError };

  const supabase = createClient();
  const priced = await priceDealerCartItems(supabase, items, { excludeOrderIds: [orderId] });
  if (!priced.ok) return priced;

  const { data: existing, error: existingError } = await supabase
    .from("dealer_orders")
    .select("id, dealer_id, status")
    .eq("id", orderId)
    .maybeSingle();
  if (existingError || !existing) {
    return { ok: false, message: "주문을 찾을 수 없습니다." };
  }
  if (existing.dealer_id !== priced.dealerId) {
    return { ok: false, message: "본인 주문만 수정할 수 있습니다." };
  }
  if (existing.status !== "draft") {
    return { ok: false, message: "담당자가 이미 확인 중인 주문은 수정할 수 없습니다. 관리자에게 문의해주세요." };
  }

  const { error: deleteError } = await supabase.from("dealer_order_items").delete().eq("order_id", orderId);
  if (deleteError) {
    return { ok: false, message: `기존 주문 상품 삭제 실패: ${deleteError.message}` };
  }

  const { error: itemsError } = await supabase.from("dealer_order_items").insert(
    priced.rows.map((r) => ({
      order_id: orderId,
      product_id: r.product_id,
      quantity: r.quantity,
      unit_price: r.unit_price,
      is_demo: r.is_demo,
    }))
  );
  if (itemsError) {
    return { ok: false, message: `주문 상품 등록에 실패했습니다: ${itemsError.message}` };
  }

  const { error: updateError } = await supabase
    .from("dealer_orders")
    .update({
      order_type: priced.allDemo ? "demo" : "regular",
      total_amount: priced.subtotal,
      auto_shipping_boxes: priced.autoShippingBoxes,
      auto_shipping_fee: priced.autoShippingFee,
    })
    .eq("id", orderId);
  if (updateError) {
    return { ok: false, message: `주문 수정에 실패했습니다: ${updateError.message}` };
  }

  revalidatePath("/order");
  return { ok: true, message: "주문이 수정되었습니다." };
}

/**
 * 딜러 본인이 자기 draft 주문 여러 건을 하나로 합친다 — "내 주문 내역"에서
 * 체크박스로 고른 주문들을 넘긴다. 실제 합치기 로직은 order-merge.ts에
 * 있고(관리자용 mergeDealerOrdersAdmin과 공유), 여기서는 로그인한 딜러
 * 본인 소유 주문끼리만 합칠 수 있도록 dealerId를 한 번 더 확인만 한다.
 */
export async function mergeDealerDraftOrders(orderIds: string[]): Promise<MergeOrdersResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "로그인이 필요합니다." };

  const { data: profile } = await supabase.from("profiles").select("dealer_id").eq("id", user.id).single();
  if (!profile?.dealer_id) {
    return { ok: false, message: "계정에 연결된 딜러 정보가 없습니다. 관리자에게 문의해주세요." };
  }

  const result = await mergeDraftOrders(supabase, orderIds, { requireDealerId: profile.dealer_id });
  if (result.ok) {
    revalidatePath("/order");
  }
  return result;
}

/**
 * 딜러 본인이 입금 확인 전(draft) 주문을 완전히 삭제한다.
 * 견적서 번호는 되돌리지 않는다(번호가 건너뛰어도 그대로 둠).
 * RLS(dealer_orders_delete)도 본인 draft만 허용하지만, 서버에서 한 번 더 확인한다.
 */
export async function deleteMyDealerOrder(orderId: string): Promise<PlaceOrderResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "로그인이 필요합니다." };

  const { data: profile } = await supabase.from("profiles").select("dealer_id").eq("id", user.id).single();
  if (!profile?.dealer_id) {
    return { ok: false, message: "계정에 연결된 딜러 정보가 없습니다. 관리자에게 문의해주세요." };
  }

  const { data: existing } = await supabase
    .from("dealer_orders")
    .select("id, dealer_id, status")
    .eq("id", orderId)
    .single();
  if (!existing || existing.dealer_id !== profile.dealer_id) {
    return { ok: false, message: "주문을 찾을 수 없습니다." };
  }
  if (existing.status !== "draft") {
    return { ok: false, message: "입금 확인이 끝난 주문은 직접 삭제할 수 없습니다. 담당자에게 문의해주세요." };
  }

  const { error } = await supabase.from("dealer_orders").delete().eq("id", orderId);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/order");
  return { ok: true, message: "주문을 삭제했습니다." };
}
