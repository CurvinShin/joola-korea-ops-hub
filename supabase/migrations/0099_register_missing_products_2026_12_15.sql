-- =========================================================================
-- 0099: 이지어드민 현재고(2026-12-15)에는 있으나 허브에 없던 판매 상품 등록 (2026-12-15)
--
-- 딜러가 주문하려면 허브에 상품과 재고가 있어야 해서, 판매할 상품부터 등록한다.
--
--   600122 Perseus 3S Dual 16mm (DTC)                 재고 100  (600121의 DTC 박스 버전)
--   600164 Hyperion Pro IV 16mm - Malaysia (DTC)      재고 48
--   600162 Hyperion Pro IV 16mm - Vietnam (DTC)       재고 48
--   600992 Slogan Luggage Tag (Royal Blue) - OSFA     재고 3
--   600991 Slogan Luggage Tag (Crash Teal) - OSFA     재고 0
--
-- 가격·분류·데모구매 설정은 같은 계열의 기존 상품을 그대로 따라간다.
--   600122 ← 600121 (소비자가 141,900 / 딜러 고정가 96,700 / 데모 할인 55%)
--   600164·600162 ← 600160 (Hyperion Pro IV 16mm Asia DTC, 같은 가격 구조)
--   600991·600992 ← 600989 (Slogan Luggage Tag, 18,900원)
--
-- 600122(3S Dual)는 600121을 따라가되 등급만 Pro로 등록한다. (600121은 허브에서 Edge로 되어 있음 → 0101에서 바로잡음)
-- 이미 같은 SKU가 있으면 건너뛴다. 600121(재고 1)은 그대로 둔다.
-- 되돌리려면 (주문이 아직 없을 때):
--   delete from inventory where product_id in (select id from products where sku in
--     ('600122','600164','600162','600991','600992'));
--   delete from products where sku in ('600122','600164','600162','600991','600992');
-- =========================================================================

insert into products (sku, ezadmin_code, name, category, subcategory, product_type,
                      unit_price, fixed_dealer_price, demo_discount_percent,
                      demo_purchase_allowed, discontinued)
select v.sku, v.code, v.name, t.category,
       case when v.sku = '600122' then 'Pro' else t.subcategory end,  -- 3S Dual은 프로급(Pro)
       t.product_type,
       t.unit_price, t.fixed_dealer_price, t.demo_discount_percent,
       t.demo_purchase_allowed, false
from (values
  ('600122', '08188', 'Perseus 3S Dual 16mm (DTC)',                          '600121'),
  ('600164', '08191', 'Hyperion Pro IV 16mm - Malaysia Colorway (DTC)',      '600160'),
  ('600162', '08190', 'Hyperion Pro IV 16mm - Vietnam Colorway (DTC)',       '600160'),
  ('600992', '06083', 'JOOLA Slogan Luggage Tag (Royal Blue) - OSFA',        '600989'),
  ('600991', '06082', 'JOOLA Slogan Luggage Tag (Crash Teal) - OSFA',        '600989')
) as v(sku, code, name, tpl)
join products t on t.sku = v.tpl
on conflict (sku) do nothing;

-- 재고 수량 (이지어드민 2026-12-15 정상재고)
insert into inventory (product_id, current_stock)
select p.id, v.qty
from (values ('600122',100),('600164',48),('600162',48),('600992',3),('600991',0)) as v(sku, qty)
join products p on p.sku = v.sku
on conflict (product_id) do nothing;

update inventory i
set current_stock = v.qty, updated_at = now()
from (values ('600122',100),('600164',48),('600162',48),('600992',3),('600991',0)) as v(sku, qty),
     products p
where p.sku = v.sku and i.product_id = p.id and i.current_stock = 0 and v.qty > 0;

-- 미매칭 목록(catalog_gaps)에 남아 있던 같은 상품 행 정리
delete from catalog_gaps
where substring(regexp_replace(source_name, '^율라코리아', '') from '^[0-9]+')
      in ('600122','600164','600162','600991','600992');

-- 검산 — 5건이 나오고 가격·재고가 아래 기대값과 같아야 정상입니다.
--   600122 141900 / 96700 / 55 / 재고 100,  600164·600162 141900 / 96700 / 55 / 재고 48,
--   600992 18900 / 재고 3,  600991 18900 / 재고 0
select p.sku, p.ezadmin_code as 상품코드, p.name, p.category, p.subcategory,
       p.unit_price, p.fixed_dealer_price, p.demo_discount_percent,
       coalesce(i.current_stock, 0) as 재고
from products p
left join inventory i on i.product_id = p.id
where p.sku in ('600122','600164','600162','600992','600991')
order by p.sku;
