"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CartProvider, useCart, type CartItem } from "@/components/order/CartContext";
import { CartBar } from "@/components/order/CartBar";
import { CartReviewModal } from "@/components/order/CartReviewModal";
import { CatalogBrowser } from "@/components/order/CatalogBrowser";
import { buildPromoByProduct, type DealerPromo } from "@/lib/utils/promo-pricing";
import type { DealerCatalogRow } from "@/lib/types/database.types";
import { saveDealerCart } from "@/lib/actions/saved-cart";
import { sameSavedCart, sanitizeSavedCartLines, type SavedCartLine } from "@/lib/utils/saved-cart";

export interface EditOrderPrefill {
  id: string;
  label: string;
  items: CartItem[];
}

// /order?edit=<id>로 들어왔을 때 그 주문 내용을 장바구니에 채우고 수정
// 모달을 자동으로 열어준다. CartProvider 안에서만 쓸 수 있어서 별도
// 컴포넌트로 뺐다 — mount 시 한 번만 실행되도록 ref로 막는다.
function EditOrderBootstrap({ editOrder }: { editOrder: EditOrderPrefill }) {
  const { startEditingOrder, open } = useCart();
  const loadedOrderId = useRef<string | null>(null);

  useEffect(() => {
    if (loadedOrderId.current === editOrder.id) return;
    loadedOrderId.current = editOrder.id;
    startEditingOrder(editOrder.id, editOrder.label, editOrder.items);
    open();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editOrder.id]);

  return null;
}

export interface ReorderPrefill {
  id: string;
  items: { productId: string; quantity: number; isDemo: boolean }[];
}

// /order?reorder=<id>로 들어왔을 때 과거 주문의 품목을 "새" 장바구니에 담고 장바구니를
// 연다. 수정 모드(startEditingOrder)와 달리 기존 주문은 건드리지 않는다. 현재 카탈로그에
// 없는 상품(단종 등)은 건너뛰고, 데모구매가 더 이상 불가한 상품은 정상구매로 담는다.
function ReorderBootstrap({ reorder, catalog }: { reorder: ReorderPrefill; catalog: DealerCatalogRow[] }) {
  const { addItem, open } = useCart();
  const loadedId = useRef<string | null>(null);

  useEffect(() => {
    if (loadedId.current === reorder.id) return;
    loadedId.current = reorder.id;
    const byId = new Map(catalog.map((c) => [c.product_id, c]));
    for (const it of reorder.items) {
      const product = byId.get(it.productId);
      if (!product) continue;
      addItem(product, it.quantity, it.isDemo && product.demo_purchase_allowed);
    }
    open();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reorder.id]);

  return null;
}

// 장바구니 자동 저장(0085): 처음 열 때 서버에 저장해 둔 장바구니를 불러와 담고,
// 이후 담은 내용이 바뀔 때마다(0.8초 모아서) 서버에 저장한다. 주문 수정 중(skip)에는
// 장바구니가 그 주문의 품목이라 불러오지도 저장하지도 않는다. 불러오기가 끝나기
// 전(hydrated=false)에는 빈 장바구니로 저장 내용을 덮어쓰지 않도록 저장을 막는다.
function SavedCartSync({
  savedLines,
  catalog,
  skip,
  onRestored,
}: {
  savedLines: SavedCartLine[];
  catalog: DealerCatalogRow[];
  skip: boolean;
  onRestored: (restored: number, dropped: number) => void;
}) {
  const { items, addItem } = useCart();
  const [hydrated, setHydrated] = useState(false);
  const lastSaved = useRef<SavedCartLine[]>(savedLines);
  const pending = useRef<SavedCartLine[] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (skip || hydrated) return;
    const byId = new Map(catalog.map((c) => [c.product_id, c]));
    let restored = 0;
    for (const line of savedLines) {
      const product = byId.get(line.productId);
      if (!product) continue;
      addItem(product, line.quantity, line.isDemo && product.demo_purchase_allowed);
      restored += 1;
    }
    setHydrated(true);
    if (savedLines.length > 0) onRestored(restored, savedLines.length - restored);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip]);

  const flush = useCallback(async () => {
    const lines = pending.current;
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (!lines) return;
    pending.current = null;
    const res = await saveDealerCart(lines);
    if (res.ok) lastSaved.current = lines;
  }, []);

  useEffect(() => {
    if (skip || !hydrated) return;
    const lines = sanitizeSavedCartLines(
      items.map((i) => ({ productId: i.productId, quantity: i.quantity, isDemo: i.isDemo }))
    );
    if (sameSavedCart(lines, lastSaved.current)) {
      pending.current = null;
      return;
    }
    pending.current = lines;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 800);
  }, [items, skip, hydrated, flush]);

  // 탭을 숨기거나 닫기 직전에는 기다리지 않고 바로 저장한다.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden" && pending.current) void flush();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [flush]);

  return null;
}

export function DealerOrderWorkspace({
  catalog,
  discountRate,
  editOrder,
  reorder,
  promos = [],
  savedCart = [],
  dealerName = "",
}: {
  catalog: DealerCatalogRow[];
  discountRate: number;
  dealerName?: string;
  editOrder?: EditOrderPrefill | null;
  reorder?: ReorderPrefill | null;
  promos?: DealerPromo[];
  savedCart?: SavedCartLine[];
}) {
  const promoByProduct = useMemo(() => buildPromoByProduct(promos), [promos]);
  const [restoredNotice, setRestoredNotice] = useState<{ restored: number; dropped: number } | null>(null);
  return (
    <CartProvider discountRate={discountRate} promoByProduct={promoByProduct} dealerName={dealerName}>
      {editOrder && <EditOrderBootstrap editOrder={editOrder} />}
      <SavedCartSync
        savedLines={savedCart}
        catalog={catalog}
        skip={!!editOrder}
        onRestored={(restored, dropped) => setRestoredNotice({ restored, dropped })}
      />
      {!editOrder && reorder && <ReorderBootstrap reorder={reorder} catalog={catalog} />}
      {restoredNotice && restoredNotice.restored > 0 && (
        <div className="mb-3 flex items-start justify-between gap-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          <p>
            저장해 둔 장바구니의 상품 {restoredNotice.restored}개를 불러왔습니다. 가격과 재고는 현재 기준으로 다시
            계산됩니다
            {restoredNotice.dropped > 0 ? ` (현재 판매하지 않는 상품 ${restoredNotice.dropped}개는 제외되었습니다)` : ""}.
            담은 내용은 자동으로 저장됩니다.
          </p>
          <button
            type="button"
            onClick={() => setRestoredNotice(null)}
            className="shrink-0 text-emerald-700 hover:underline"
          >
            닫기
          </button>
        </div>
      )}
      <CartBar />
      <CatalogBrowser catalog={catalog} discountRate={discountRate} promos={promos} />
      <CartReviewModal />
    </CartProvider>
  );
}
