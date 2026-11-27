"use client";

import { useState, type ChangeEvent } from "react";
import { useCart } from "@/components/order/CartContext";
import { Button } from "@/components/ui/Button";
import { calcDealerUnitPrice } from "@/lib/utils/pricing";
import { promoUnitPrice, type DealerPromo } from "@/lib/utils/promo-pricing";
import type { DealerCatalogRow } from "@/lib/types/database.types";

const currency = (n: number) =>
  new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW", maximumFractionDigits: 0 }).format(n);

export function OrderRow({
  product,
  discountRate,
  promo,
  isNew = false,
}: {
  product: DealerCatalogRow;
  discountRate: number;
  promo?: DealerPromo;
  isNew?: boolean;
}) {
  const { addItem, open } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [quantityText, setQuantityText] = useState("1");
  const [isDemo, setIsDemo] = useState(false);
  const [added, setAdded] = useState(false);
  const demoAllowed = product.demo_purchase_allowed;

  const isDemoPurchase = demoAllowed && isDemo;
  // 프로모션은 정상구매에만 적용 — 데모구매를 체크하면 기존 데모 가격으로 돌아간다.
  const activePromo = promo && !isDemoPurchase ? promo : undefined;
  const mapPrice = activePromo ? activePromo.promoPrice : Number(product.unit_price ?? 0);
  const unitPrice = activePromo
    ? promoUnitPrice(activePromo)
    : calcDealerUnitPrice({
        mapPrice: Number(product.unit_price ?? 0),
        productType: product.product_type,
        discountRatePercent: discountRate,
        isDemo: isDemoPurchase,
        fixedDealerPrice: product.fixed_dealer_price,
        demoDiscountPercent: product.demo_discount_percent ?? null,
      });
  const subtotal = unitPrice * quantity;
  // 소비자가가 등록되지 않은 상품은 0원으로 보이며 주문되지 않도록 막는다.
  const priceMissing = !activePromo && product.unit_price == null && (isDemoPurchase || product.fixed_dealer_price == null);
  const outOfStock = product.available_stock <= 0;

  function clampQuantity(next: number) {
    return Math.max(next, 1);
  }

  function applyQuantity(next: number) {
    const clamped = clampQuantity(next);
    setQuantity(clamped);
    setQuantityText(String(clamped));
  }

  function handleQuantityTextChange(e: ChangeEvent<HTMLInputElement>) {
    const digitsOnly = e.target.value.replace(/[^0-9]/g, "");
    setQuantityText(digitsOnly);
    if (digitsOnly !== "") {
      setQuantity(clampQuantity(Number(digitsOnly)));
    }
  }

  function handleQuantityTextBlur() {
    applyQuantity(quantityText === "" ? 1 : Number(quantityText));
  }

  function handleAddToCart() {
    addItem(product, quantity, demoAllowed && isDemo);
    setAdded(true);
    applyQuantity(1);
    setIsDemo(false);
    setTimeout(() => setAdded(false), 1500);
  }

  return (
    <div className="flex flex-col gap-3 border-b border-slate-100 py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        {product.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="h-14 w-14 rounded-lg border border-slate-200 object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[11px] text-slate-400">
            사진 없음
          </div>
        )}
        <div>
          <p className="text-sm font-medium text-slate-900">
            {product.name}
            {isNew && (
              <span className="ml-1.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                신제품
              </span>
            )}
            {activePromo && (
              <span className="ml-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                프로모션
                {activePromo.remainingQty != null && ` · 남은 ${activePromo.remainingQty}개`}
              </span>
            )}
          </p>
          <p className="text-xs text-slate-400">{product.sku}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {outOfStock ? (
              <>
                <span className="text-red-600">재고 없음 (백오더 주문 가능)</span>
                <a
                  href={`/order/import-requests?product=${product.product_id}`}
                  className="ml-2 text-brand-600 underline hover:text-brand-700"
                >
                  수입 요청하기
                </a>
              </>
            ) : (
              <>가용 재고 {product.available_stock}개</>
            )}
          </p>
          {demoAllowed ? (
            <div className="mt-1">
              <label className="flex items-center gap-1.5 text-xs text-slate-500">
                <input type="checkbox" checked={isDemo} onChange={(e) => setIsDemo(e.target.checked)} />
                데모구매 (소비자가 {product.demo_discount_percent ?? 65}% 할인)
              </label>
              <p className="mt-0.5 text-[11px] text-slate-400">
                같은 카테고리 정상구매 10개당 1개까지만 데모구매 가능합니다.
              </p>
            </div>
          ) : (
            <p className="mt-1 text-xs text-slate-400">
              이 상품은 데모구매 불가 (별도 데모 전용 SKU 이용)
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-xs text-slate-400">
            {activePromo ? "행사 소비자가" : "소비자가"} {currency(mapPrice)}
          </p>
          {priceMissing ? (
            <p className="text-sm font-semibold text-red-600">가격 미등록 · 문의 필요</p>
          ) : (
            <p className="text-sm font-semibold text-slate-900">공급가 {currency(unitPrice)}</p>
          )}
        </div>

        <div className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-1.5 py-1">
          <button
            type="button"
            className="h-6 w-6 rounded text-slate-500 hover:bg-slate-100"
            onClick={() => applyQuantity(quantity - 1)}
          >
            −
          </button>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            aria-label="수량"
            value={quantityText}
            onChange={handleQuantityTextChange}
            onBlur={handleQuantityTextBlur}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            className="w-10 rounded border border-transparent bg-transparent text-center text-sm focus:border-slate-300 focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            className="h-6 w-6 rounded text-slate-500 hover:bg-slate-100"
            onClick={() => applyQuantity(quantity + 1)}
          >
            +
          </button>
        </div>

        <div className="w-28 text-right">
          <p className="text-[10px] text-slate-400">공급가 합계</p>
          <p className="text-sm font-semibold text-brand-700">{currency(subtotal)}</p>
        </div>

        <Button size="sm" variant={added ? "secondary" : "primary"} onClick={handleAddToCart} disabled={priceMissing}>
          {added ? "담았습니다 ✓" : "담기"}
        </Button>
      </div>
      {added && (
        <button type="button" onClick={open} className="text-xs text-brand-600 hover:underline sm:ml-auto">
          장바구니 보기 →
        </button>
      )}
    </div>
  );
}
