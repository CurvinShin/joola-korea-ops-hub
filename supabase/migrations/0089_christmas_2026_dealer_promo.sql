-- =========================================================================
-- 0089: 2026 크리스마스 딜러 프로모션 + 3S Dual 가격 조정 + 신제품 등록 + HC-40 SKU 변경 (2026-12-07)
--
-- 한 번에 실행해도 되고, 블록별로 나눠서 실행해도 됩니다. 다시 실행해도 안전합니다(재실행 안전).
--
-- 1) HC-40 3팩 SKU 600302 → 600091 (제품은 같음)
--    이지어드민 재고는 600091로 올라오는데 앱 상품은 600302라 재고 최신화 때 매칭이 안 된다.
--    0051(Kosmos SKU 변경)과 같은 방식: 상품 SKU만 바꾼다(재고·주문 연결은 product_id라 그대로).
--    재고 최신화 때 "미매칭"으로 쌓인 600091 행이 있으면 그 수량과 상품코드를 옮기고 그 행을 지운다.
-- 2) 3S Dual 5종 — 소비자가 141,900원 고정 + 딜러 고정 25% 할인가 96,700원 (프로모션 이후에도 유지)
--    0086(PRO IV)과 같은 방식. 데모구매가는 기본 공식(소비자가의 35%)이 그대로 적용된다.
-- 3) 601072 Perseus Double Vision 16mm Rally Rocket (DTC) 신규 등록
--    소비자가 189,000원, 데모구매 가능(데모 할인은 다른 상품과 같은 기본 65%).
-- 4) 크리스마스 프로모션 2건 (딜러당 수량 제한 없음)
--    기간 12/7 ~ 12/31, 딜러 주문 마감일 12/30. 끝나면 자동으로 원래 가격으로 돌아간다(되돌릴 작업 없음).
--      · PRO V 할인: 소비자가 339,000원 → 딜러가 231,100원(25% 고정)
--          601029 Perseus Rally Rocket 16mm / 601067 Kosmos Rally Rocket 16mm
--          601884 Agassi Washed Indigo 14mm / 601885 Agassi Washed Indigo 16mm
--      · Double Vision: 소비자가 169,000원 → 딜러가 115,200원(25% 고정)
--          601072
--    데모구매는 프로모션 대상에서 항상 제외되고 products.unit_price 기준 기본 공식을 쓴다(0035).
--
-- 되돌리기: 맨 아래 [되돌리기] 참고.
-- =========================================================================

-- ---------------------------------------------------------------------
-- 0) 백업 (3S Dual 가격, SKU 변경 대상)
-- ---------------------------------------------------------------------
create table if not exists products_backup_20261207_christmas as
  select sku, name, unit_price, fixed_dealer_price, demo_discount_percent, now() as backed_up_at
  from products
  where sku in ('600119', '600121', '600123', '600127', '600135', '600302', '600091');
alter table products_backup_20261207_christmas enable row level security;

-- ---------------------------------------------------------------------
-- 1) HC-40 SKU 600302 → 600091
-- ---------------------------------------------------------------------
do $$
declare
  v_id uuid;
  v_gap_qty integer;
  v_gap_code text;
begin
  select id into v_id from products where sku = '600302';
  if v_id is null then
    raise notice '600302 상품이 없어 SKU 변경을 건너뜀 (이미 변경됐을 수 있음)';
    return;
  end if;
  if exists (select 1 from products where sku = '600091') then
    raise exception '600091 상품이 이미 있습니다. 중복 확인이 필요해 중단합니다.';
  end if;

  update products set sku = '600091' where id = v_id;

  -- 재고 최신화 때 미매칭 목록에 쌓인 같은 상품(가장 최근 행)의 수량·상품코드
  select qty, source_sku into v_gap_qty, v_gap_code
    from catalog_gaps
   where regexp_replace(source_name, '^율라코리아', '') like '600091 %'
   order by created_at desc
   limit 1;

  if v_gap_qty is not null then
    update inventory set current_stock = v_gap_qty, updated_at = now()
     where product_id = v_id;
    if v_gap_code is not null and v_gap_code <> '' then
      update products set ezadmin_code = v_gap_code where id = v_id;
    end if;
    delete from catalog_gaps
     where regexp_replace(source_name, '^율라코리아', '') like '600091 %';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2) 3S Dual 5종 가격 (프로모션 이후에도 유지)
-- ---------------------------------------------------------------------
update products
set unit_price = 141900,
    fixed_dealer_price = 96700
where sku in ('600119', '600121', '600123', '600127', '600135');

-- (선택) 3S Dual 데모구매가를 PRO IV처럼 높이려면 아래 줄의 주석(--)을 지우고 실행하세요.
--   기본(65%): 45,100원 / 55%: 58,000원
-- update products set demo_discount_percent = 55 where sku in ('600119','600121','600123','600127','600135');

-- ---------------------------------------------------------------------
-- 3) 601072 신규 상품 (같은 계열 Perseus Double Vision 600390의 분류·유형을 따른다)
-- ---------------------------------------------------------------------
insert into products (sku, name, category, subcategory, product_type, unit_price,
                      discontinued, demo_purchase_allowed, new_arrival_batch)
select '601072',
       'JOOLA Perseus Double Vision 16mm Pickleball Paddle - Rally Rocket (DTC)',
       r.category, r.subcategory, coalesce(r.product_type, 'hardgoods'),
       189000,
       false, true, date '2026-12-07'
from (select category, subcategory, product_type from products where sku = '600390' limit 1) r
on conflict (sku) do nothing;

insert into inventory (product_id, current_stock)
select p.id, 0 from products p
where p.sku = '601072'
  and not exists (select 1 from inventory i where i.product_id = p.id)
on conflict (product_id) do nothing;

-- ---------------------------------------------------------------------
-- 4) 크리스마스 프로모션 2건
-- ---------------------------------------------------------------------
insert into product_promotions (name, promo_group, promo_price, discount_rate_percent,
                                max_qty_per_dealer, starts_on, ends_on, dealer_order_until)
select '2026 크리스마스 — PRO V 할인', 'xmas2026_pro_v', 339000, 25, null,
       date '2026-12-07', date '2026-12-31', date '2026-12-30'
where not exists (select 1 from product_promotions where promo_group = 'xmas2026_pro_v');

insert into product_promotions (name, promo_group, promo_price, discount_rate_percent,
                                max_qty_per_dealer, starts_on, ends_on, dealer_order_until)
select '2026 크리스마스 — Double Vision', 'xmas2026_double_vision', 169000, 25, null,
       date '2026-12-07', date '2026-12-31', date '2026-12-30'
where not exists (select 1 from product_promotions where promo_group = 'xmas2026_double_vision');

insert into product_promotion_items (promotion_id, product_id)
select pp.id, p.id
from product_promotions pp
join products p on p.sku in ('601029', '601067', '601884', '601885')
where pp.promo_group = 'xmas2026_pro_v'
on conflict do nothing;

insert into product_promotion_items (promotion_id, product_id)
select pp.id, p.id
from product_promotions pp
join products p on p.sku = '601072'
where pp.promo_group = 'xmas2026_double_vision'
on conflict do nothing;

-- ---------------------------------------------------------------------
-- 5) 검산 (결과 표를 확인하세요)
--   · pro_v_items = 4, double_vision_items = 1 이어야 정상
--   · 3S Dual 5종: 소비자가 141900 / 고정 딜러가 96700
--   · 600091 상품이 1건, 600302 상품은 0건
-- ---------------------------------------------------------------------
select
  (select count(*) from product_promotion_items i join product_promotions pp on pp.id = i.promotion_id
    where pp.promo_group = 'xmas2026_pro_v')            as pro_v_items,
  (select count(*) from product_promotion_items i join product_promotions pp on pp.id = i.promotion_id
    where pp.promo_group = 'xmas2026_double_vision')    as double_vision_items,
  (select count(*) from products where sku = '600091')  as hc40_new_sku,
  (select count(*) from products where sku = '600302')  as hc40_old_sku,
  (select count(*) from products where sku = '601072')  as double_vision_product;

select sku, name, unit_price, fixed_dealer_price
from products
where sku in ('600119', '600121', '600123', '600127', '600135', '600091', '601072')
order by sku;

select name, promo_group, promo_price, discount_rate_percent, starts_on, dealer_order_until, ends_on, active
from product_promotions
where promo_group in ('xmas2026_pro_v', 'xmas2026_double_vision');

-- =========================================================================
-- [되돌리기]
--   -- 3S Dual 가격 원복
--   update products p set unit_price = b.unit_price, fixed_dealer_price = b.fixed_dealer_price,
--          demo_discount_percent = b.demo_discount_percent
--   from products_backup_20261207_christmas b
--   where b.sku = p.sku and b.sku in ('600119','600121','600123','600127','600135');
--   -- HC-40 SKU 원복
--   update products set sku = '600302' where sku = '600091';
--   -- 프로모션 삭제 (items는 함께 지워짐)
--   delete from product_promotions where promo_group in ('xmas2026_pro_v','xmas2026_double_vision');
--   -- 601072 삭제 (주문이 한 건도 없을 때만)
--   delete from inventory where product_id = (select id from products where sku = '601072');
--   delete from products where sku = '601072';
-- =========================================================================
