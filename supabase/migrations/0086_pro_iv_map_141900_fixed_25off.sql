-- =========================================================================
-- 0086: PRO IV 18종 — 소비자가 141,900원 + 딜러 고정 25% 할인가 (2026-11-24)
--
-- PRO IV는 단종되어 한국에서는 남은 물량을 이 가격으로 계속 판매한다.
--  · 소비자가(MAP, products.unit_price, 부가세 포함): 141,900원
--  · 딜러가(products.fixed_dealer_price, 부가세 미포함): 96,700원
--      = 141,900 ÷ 1.1 = 129,000 → 25% 할인 = 96,750 → 앱 계산식과 같게 100원 단위 96,700
--    딜러 등급(35% / 30%)과 무관하게 모든 딜러에게 같은 고정 25% 할인가를 쓴다
--    (0018에서 PRO IV 고정가 176,600원을 쓰던 방식과 같다. 0077에서 풀었던 것을 다시 건다).
--  · 데모구매가는 고정가와 무관하게 앱이 소비자가에서 계산한다(변경 없음).
--  · 이미 만들어진 주문의 단가는 바뀌지 않는다.
--
-- 대상 18종: SS25 Global 12종(300807·300810·300813·300816·300819·300822·300825·
--            300828·300831·300834·300837·300840) + Asia Colorway(DTC) 6종
--            (600015·600016·600147·600153·600159·600160)
--
-- 되돌리려면:
--   update products p set unit_price = b.unit_price, fixed_dealer_price = b.fixed_dealer_price
--   from products_price_backup_20261124_pro_iv b where b.sku = p.sku;
-- =========================================================================

create table if not exists products_price_backup_20261124_pro_iv as
  select sku, name, unit_price, fixed_dealer_price, now() as backed_up_at
  from products
  where sku in ('300807','300810','300813','300816','300819','300822',
                '300825','300828','300831','300834','300837','300840',
                '600015','600016','600147','600153','600159','600160');
alter table products_price_backup_20261124_pro_iv enable row level security;

update products
set unit_price = 141900,
    fixed_dealer_price = 96700
where sku in ('300807','300810','300813','300816','300819','300822',
              '300825','300828','300831','300834','300837','300840',
              '600015','600016','600147','600153','600159','600160');

-- 검산 — 이름에 PRO IV(IV)가 들어간 모든 상품을 보여준다.
-- 18건 모두 unit_price 141900 / fixed_dealer_price 96700 이어야 정상이고,
-- 가격이 다른 행이 있으면 위 SKU 목록에서 빠진 PRO IV 상품이니 알려 주세요.
select sku, name, unit_price, fixed_dealer_price, discontinued
from products
where sku in ('300807','300810','300813','300816','300819','300822',
              '300825','300828','300831','300834','300837','300840',
              '600015','600016','600147','600153','600159','600160')
   or name ~* '\mIV\M'
order by (unit_price = 141900 and fixed_dealer_price = 96700), sku;
