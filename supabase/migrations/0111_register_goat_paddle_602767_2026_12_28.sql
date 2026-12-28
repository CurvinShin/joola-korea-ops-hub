-- =========================================================================
-- 0111: 602767 JOOLA Perseus Pro V Ben Johns Sky Blue 16mm - 2027 Year Of The Goat Limited Edition (DTC) 등록 (2026-12-28)
--
-- 상품코드 07973 / 소비자가 469,000원 / 재고 36 (이지어드민 2026-12-23 정상재고)
-- 데모구매 불가(demo_purchase_allowed = false).
-- 딜러 공급가는 따로 고정하지 않고(fixed_dealer_price 비움) 소비자가에서 딜러 등급별 비율로 계산되게 한다.
--   → 특정 가격으로 고정하려면 허브 상품 수정 화면의 '딜러 고정 공급가'에 넣는다.
-- 분류(category / subcategory / product_type)는 같은 Perseus 띠 패들 600372(2026 Year Of The Horse)를 따라간다.
--   600372 가 허브에 없으면 이름에 'Perseus Pro'가 들어간 패들 중 하나를 따라가고, 검산 화면에서 확인한다.
-- 제품 사진: public/products/602767.webp (git push → 배포 후 보인다. 먼저 실행해도 된다).
-- 이미 같은 SKU가 있으면 건너뛴다(여러 번 실행해도 안전).
--
-- 되돌리려면 (주문이 아직 없을 때):
--   delete from inventory where product_id in (select id from products where sku = '602767');
--   delete from products where sku = '602767';
-- =========================================================================

insert into products (sku, ezadmin_code, name, category, subcategory, product_type,
                      unit_price, fixed_dealer_price, demo_purchase_allowed, discontinued, image_url)
select '602767', '07973',
       'JOOLA Perseus Pro V Ben Johns Sky Blue 16mm Pickleball Paddle 2027 Year Of The Goat Limited Edition (DTC)',
       t.category, t.subcategory, t.product_type,
       469000, null, false, false, '/products/602767.webp'
from products t
where t.sku = '600372'
   or t.name ilike '%Perseus Pro%'
order by (t.sku = '600372') desc, t.sku
limit 1
on conflict (sku) do nothing;

insert into inventory (product_id, current_stock)
select p.id, 36 from products p where p.sku = '602767'
on conflict (product_id) do nothing;

update inventory i
set current_stock = 36, updated_at = now()
from products p
where p.sku = '602767' and i.product_id = p.id and i.current_stock = 0;

delete from catalog_gaps
where substring(regexp_replace(source_name, '^율라코리아', '') from '^[0-9]+') = '602767';

-- 검산 — 1건, 패들 / 469000 / 데모 false / 재고 36 / 이미지 /products/602767.webp 이면 정상입니다.
select p.sku, p.ezadmin_code as 상품코드, p.name, p.category, p.subcategory, p.product_type,
       p.unit_price, p.fixed_dealer_price, p.demo_purchase_allowed, p.image_url,
       coalesce(i.current_stock, 0) as 재고
from products p
left join inventory i on i.product_id = p.id
where p.sku = '602767';
