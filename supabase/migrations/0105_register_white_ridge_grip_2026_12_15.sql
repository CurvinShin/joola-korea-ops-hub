-- =========================================================================
-- 0105: 18558 JOOLA Replacement White Ridge Grip 등록 (2026-12-15)
--
-- 상품코드 05384 / 소비자가 21,900원 / 재고 53 (이지어드민 2026-12-15 정상재고)
-- 분류(액세서리·그립)와 데모구매 설정은 같은 계열의 18234(Gray Feel-Tec Pure Grip)를 따라간다.
-- 이미 같은 SKU가 있으면 건너뛴다(여러 번 실행해도 안전).
--
-- 되돌리려면 (주문이 아직 없을 때):
--   delete from inventory where product_id in (select id from products where sku = '18558');
--   delete from products where sku = '18558';
-- =========================================================================

insert into products (sku, ezadmin_code, name, category, subcategory, product_type,
                      unit_price, fixed_dealer_price, demo_purchase_allowed, discontinued)
select '18558', '05384', 'JOOLA Replacement White Ridge Grip', t.category, t.subcategory, t.product_type,
       21900, t.fixed_dealer_price, t.demo_purchase_allowed, false
from products t
where t.sku = '18234'
on conflict (sku) do nothing;

insert into inventory (product_id, current_stock)
select p.id, 53 from products p where p.sku = '18558'
on conflict (product_id) do nothing;

update inventory i
set current_stock = 53, updated_at = now()
from products p
where p.sku = '18558' and i.product_id = p.id and i.current_stock = 0;

delete from catalog_gaps
where substring(regexp_replace(source_name, '^율라코리아', '') from '^[0-9]+') = '18558';

-- 검산 — 1건, 액세서리 / 그립 / 21900 / 재고 53 이면 정상입니다.
select p.sku, p.ezadmin_code as 상품코드, p.name, p.category, p.subcategory,
       p.unit_price, p.fixed_dealer_price, coalesce(i.current_stock, 0) as 재고
from products p
left join inventory i on i.product_id = p.id
where p.sku = '18558';
