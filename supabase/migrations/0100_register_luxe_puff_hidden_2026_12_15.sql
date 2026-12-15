-- =========================================================================
-- 0100: JOOLA LUXE PUFF 가방 3종 — 딜러에게 숨긴 채 먼저 등록 (2026-12-15)
--
-- 2027-01-10부터 딜러에게 신제품으로 노출 예정. 가격은 지사장님 확인 후 따로 입력한다.
-- 허브에서 딜러에게 숨기는 방법은 '단종(discontinued)' 처리뿐이라,
-- 지금은 단종 상태로 등록하고 1월 10일에 해제한다. (관리자 화면에는 '단종'으로 보임)
--
--   604677 JOOLA LUXE PUFF BAG                   상품코드 07984  재고 24
--   604678 JOOLA LUXE PUFF OVERNIGHT BAG         상품코드 07985  재고 24
--   604679 JOOLA LUXE PUFF TOUR PICKLEBALL BAG   상품코드 07986  재고 24
--
-- 분류는 Tour Elite 가방(600333)을 따라간다. 가격(unit_price)은 비워 둔다.
-- new_arrival_batch도 비워 둔다. 미리 미래 날짜를 넣으면 관리자 신제품 고정이 이전 신제품을 밀어내기 때문.
--
-- 되돌리려면 (주문이 아직 없을 때):
--   delete from inventory where product_id in (select id from products where sku in ('604677','604678','604679'));
--   delete from products where sku in ('604677','604678','604679');
-- =========================================================================

insert into products (sku, ezadmin_code, name, category, subcategory, product_type,
                      unit_price, demo_purchase_allowed, discontinued)
select v.sku, v.code, v.name, t.category, t.subcategory, t.product_type,
       null, t.demo_purchase_allowed, true
from (values
  ('604677', '07984', 'JOOLA LUXE PUFF BAG'),
  ('604678', '07985', 'JOOLA LUXE PUFF OVERNIGHT BAG'),
  ('604679', '07986', 'JOOLA LUXE PUFF TOUR PICKLEBALL BAG')
) as v(sku, code, name)
join products t on t.sku = '600333'
on conflict (sku) do nothing;

insert into inventory (product_id, current_stock)
select p.id, 24
from products p
where p.sku in ('604677','604678','604679')
on conflict (product_id) do nothing;

delete from catalog_gaps
where substring(regexp_replace(source_name, '^율라코리아', '') from '^[0-9]+')
      in ('604677','604678','604679');

-- 검산 — 3건, discontinued = true, 재고 24, 가격 비어 있음이면 정상입니다.
select p.sku, p.ezadmin_code as 상품코드, p.name, p.category, p.discontinued,
       p.unit_price, p.new_arrival_batch, coalesce(i.current_stock, 0) as 재고
from products p
left join inventory i on i.product_id = p.id
where p.sku in ('604677','604678','604679')
order by p.sku;

-- =========================================================================
-- [2027-01-10에 실행] 딜러에게 공개 + 신제품 표시
-- (가격은 그 전에 허브 상품 수정 화면에서 입력해 두세요. 비어 있으면 딜러에게 0원으로 보입니다.)
--
--   update products
--   set discontinued = false, new_arrival_batch = '2027-01-10'
--   where sku in ('604677','604678','604679');
--
-- 다시 숨기려면:
--   update products set discontinued = true where sku in ('604677','604678','604679');
-- =========================================================================
