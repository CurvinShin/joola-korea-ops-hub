-- =========================================================================
-- 0113: 나스포(KR14) DASH 주문 KR14-2701 다시 만들기 (2026-12-28)
--
-- 0110은 실제로는 실행되지 않았다(KR14 주문이 하나도 없음). 이 파일이 0110을 대신한다.
-- DASH 상품은 처음부터 최종 값으로 넣는다: 패들 / Champion / 소비자가 69,000 / 딜러 고정가 38,600.
--   600477 (상품코드 07860) Bolt Blue  재고 85 / 주문 85개
--   600478 (상품코드 07861) Crash Aqua 재고 90 / 주문 90개
-- 주문: 주문일 2027-01-10, 입금 확인 대기(draft, 재고차감 전), 공급가액 6,755,000원,
--       견적서 합계금액(부가세 포함) 7,430,500원을 확정총액으로 넣고 주문번호도 '확정'으로 한다.
--       (견적서 KR14-2701은 0112에서 이미 매출 테이블에 들어갔다.)
-- 안전장치: 주문 만들기는 DO 블록 하나(=전부 성공하거나 전부 취소)이고, KR14-2701 주문이 이미 있으면 중단한다.
--           상품 등록은 여러 번 실행해도 안전하다.
-- =========================================================================

insert into products (sku, ezadmin_code, name, category, subcategory, product_type,
                      unit_price, fixed_dealer_price, demo_purchase_allowed, discontinued)
values
  ('600477', '07860', 'JOOLA Dash Pickleball Paddle - Bolt Blue',  '패들', 'Champion', 'hardgoods', 69000, 38600, true, false),
  ('600478', '07861', 'JOOLA Dash Pickleball Paddle - Crash Aqua', '패들', 'Champion', 'hardgoods', 69000, 38600, true, false)
on conflict (sku) do update
set ezadmin_code = excluded.ezadmin_code,
    category = excluded.category,
    subcategory = excluded.subcategory,
    product_type = excluded.product_type,
    unit_price = excluded.unit_price,
    fixed_dealer_price = excluded.fixed_dealer_price,
    discontinued = false;

insert into inventory (product_id, current_stock)
select p.id, v.qty
from (values ('600477', 85), ('600478', 90)) as v(sku, qty)
join products p on p.sku = v.sku
on conflict (product_id) do nothing;

update inventory i
set current_stock = v.qty, updated_at = now()
from (values ('600477', 85), ('600478', 90)) as v(sku, qty), products p
where p.sku = v.sku and i.product_id = p.id and i.current_stock = 0;

delete from catalog_gaps
where substring(regexp_replace(source_name, '^율라코리아', '') from '^[0-9]+') in ('600477', '600478');

do $$
declare
  did uuid;
  oid uuid;
  n_items int;
begin
  select id into did from dealers where kr_code = 'KR14';
  if did is null then
    raise exception 'KR14 딜러를 찾을 수 없습니다. 중단합니다.';
  end if;
  if exists (select 1 from dealer_orders where order_number = 'KR14-2701') then
    raise exception '주문번호 KR14-2701 이 이미 있습니다. 중단합니다. 만들지 않았습니다.';
  end if;

  insert into dealer_orders (dealer_id, order_date, status, total_amount, order_type, order_number,
                             order_number_confirmed, confirmed_total_amount, notes)
  values (did, date '2027-01-10', 'draft', 0, 'regular', 'KR14-2701',
          true, 7430500, 'DASH 패들 입고분 175개 전량 출고 (Bolt Blue 85, Crash Aqua 90)')
  returning id into oid;

  insert into dealer_order_items (order_id, product_id, quantity, unit_price, is_demo)
  select oid, p.id, v.qty, 38600, false
  from (values ('600477', 85), ('600478', 90)) as v(sku, qty)
  join products p on p.sku = v.sku;

  select count(*) into n_items from dealer_order_items where order_id = oid;
  if n_items <> 2 then
    raise exception '넣은 품목이 %줄입니다(2줄이어야 함). 전체를 취소합니다.', n_items;
  end if;

  update dealer_orders
  set total_amount = (select sum(quantity * unit_price) from dealer_order_items where order_id = oid)
  where id = oid;

  -- 2027년 주문번호 순번이 겹치지 않게 KR14의 다음 순번을 2로 맞춘다
  update dealers set last_seq_year = '27', next_seq = 2
  where id = did and (last_seq_year is distinct from '27' or coalesce(next_seq, 1) < 2);
end $$;

-- 검산 1) 주문 1건: 품목 2줄 / 총수량 175 / 공급가액 6,755,000 / 확정총액 7,430,500 / 번호 확정 true
select d.kr_code, d.name, o.order_number, o.order_number_confirmed, o.order_date, o.status, o.stock_deducted,
       o.total_amount, o.confirmed_total_amount,
       (select count(*) from dealer_order_items i where i.order_id = o.id) as 품목수,
       (select sum(quantity) from dealer_order_items i where i.order_id = o.id) as 총수량
from dealer_orders o join dealers d on d.id = o.dealer_id
where o.order_number = 'KR14-2701';

-- 검산 2) DASH 2종 — Champion / 69000 / 38600 / 재고 85, 90
select p.sku, p.ezadmin_code as 상품코드, p.subcategory, p.unit_price, p.fixed_dealer_price, coalesce(i.current_stock, 0) as 재고
from products p left join inventory i on i.product_id = p.id
where p.sku in ('600477', '600478') order by p.sku;
