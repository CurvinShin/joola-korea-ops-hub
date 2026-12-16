-- =========================================================================
-- 0106: LUXE PUFF 가방 3종 소비자가 입력 (2026-12-15)
--
--   604677 JOOLA LUXE PUFF BAG (벨트백)                 69,000원
--   604678 JOOLA LUXE PUFF OVERNIGHT BAG (토트백)      169,000원
--   604679 JOOLA LUXE PUFF TOUR PICKLEBALL BAG (투어 엘리트) 279,000원
--
-- 아직 딜러에게는 숨겨진(단종) 상태 그대로다. 2027-01-10 공개 SQL은 0100 파일 맨 아래에 있다.
-- 되돌리려면: update products set unit_price = null where sku in ('604677','604678','604679');
-- =========================================================================

update products p
set unit_price = v.price
from (values ('604677', 69000), ('604678', 169000), ('604679', 279000)) as v(sku, price)
where p.sku = v.sku;

select sku, name, unit_price, discontinued, new_arrival_batch
from products
where sku in ('604677','604678','604679')
order by sku;
