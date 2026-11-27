-- =========================================================================
-- 0088: PRO IV 18종 데모구매 할인율 55% (상품별 데모 할인율 컬럼 추가) (2026-11-27)
--
-- PRO IV는 정상 가격이 이미 크게 내려가서(소비자가 141,900원, 딜러 고정 25% 할인) 데모는
-- 일부러 팔지 않으려고 가격표(11.27)에서 데모가를 소비자가의 45%로 올렸다.
-- 지금까지 Hub의 데모구매는 모든 상품이 소비자가 65% 할인이라 가격표와 달랐다.
--  · products.demo_discount_percent: 이 상품만의 데모구매 할인율(%). 비어 있으면 기본 65%.
--  · PRO IV 18종은 55% → 데모가 = 141,900 ÷ 1.1 × 0.45 → 100원 단위 58,000원
--    (가격표 데모 63,855원은 부가세 포함 값이라 부가세 빼면 약 58,050원).
--  · 다른 상품은 바뀌지 않는다. 이미 만들어진 주문의 단가도 바뀌지 않는다.
--  · dealer_catalog 뷰에 컬럼을 하나 더 노출한다(0045와 같은 정의 + 맨 끝에 한 컬럼).
-- 되돌리려면: update products set demo_discount_percent = null where demo_discount_percent = 55;
-- =========================================================================

alter table products
  add column if not exists demo_discount_percent numeric
  check (demo_discount_percent is null or (demo_discount_percent >= 0 and demo_discount_percent <= 100));

update products
set demo_discount_percent = 55
where sku in ('300807','300810','300813','300816','300819','300822',
              '300825','300828','300831','300834','300837','300840',
              '600015','600016','600147','600153','600159','600160');

create or replace view dealer_catalog as
  select
    p.id as product_id,
    p.sku,
    p.name,
    p.category,
    p.image_url,
    p.unit_price,
    greatest(coalesce(i.current_stock, 0) - coalesce(i.reserved_stock, 0), 0) as available_stock,
    p.product_type,
    p.fixed_dealer_price,
    p.subcategory,
    p.demo_purchase_allowed,
    p.new_arrival_batch,
    p.demo_discount_percent
  from products p
  left join inventory i on i.product_id = p.id
  where p.discontinued = false;

grant select on dealer_catalog to authenticated;

-- 검산 — 18건이 모두 55로 나와야 정상이고, 다른 상품은 나오지 않아야 합니다.
select sku, name, unit_price, fixed_dealer_price, demo_discount_percent
from products
where demo_discount_percent is not null
order by sku;
