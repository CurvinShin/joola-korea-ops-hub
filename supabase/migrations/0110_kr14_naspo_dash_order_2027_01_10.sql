-- 나스포(KR14) 2027-01-10 DASH 패들 주문 1건을 새로 만든다 (입고된 재고 175개 전량 출고).
-- 먼저 허브에 없던 DASH 상품 2개를 등록한다(1차 실행에서 상품이 없어 0줄로 중단됐음, 아무것도 바뀌지 않았음).
--   07860 / 600477 JOOLA Dash Pickleball Paddle - Bolt Blue   재고 85
--   07861 / 600478 JOOLA Dash Pickleball Paddle - Crash Aqua  재고 90   (이지어드민 2026-12-23 정상재고)
--   분류(category, product_type)는 패들 상품 600121을 따라간다. 딜러 고정가는 견적서 KR14-2601의 38,600원.
--   소비자가(unit_price)와 등급(subcategory)은 모르므로 비워 둔다 → 허브 상품 화면에서 채운다.
--   600477 JOOLA Dash Pickleball Paddle - Bolt Blue   85개
--   600478 JOOLA Dash Pickleball Paddle - Crash Aqua  90개
--   단가는 지난 견적서 KR14-2601 의 공급가 38,600원을 넣었다 (바뀌면 허브에서 수정). 합계 6,755,000원(공급가액).
-- 주문은 입금 전(draft), 재고차감 전으로 만든다 → 허브에서 평소처럼 "입금 확인"을 하면 재고가 차감된다.
-- 주문번호는 KR14-2701(2027년 1번째)로 넣었고 "임시 번호"(order_number_confirmed=false)다. 실제 견적서 번호와 다르면 허브에서 맞춘다.
-- 이 파일은 dealer_quotes(영업 > 매출 화면의 월별 매출)에는 넣지 않는다 — 견적서 합계금액(부가세·배송비 포함)을 알려주시면 따로 넣는다.
-- 안전장치: 주문 만들기는 DO 블록 하나(=한 번에 성공하거나 전부 취소)로 실행된다. 상품 등록은 여러 번 실행해도 안전하다.
--   · KR14-2701 주문번호가 이미 있으면 중단한다(중복 방지).
--   · 품목이 2줄이 아니면(상품 목록에 없는 SKU) 전체를 취소한다.

-- 1) DASH 상품 등록 (이미 같은 SKU가 있으면 건너뜀)
insert into products (sku, ezadmin_code, name, category, product_type,
                      unit_price, fixed_dealer_price, discontinued)
select v.sku, v.code, v.name, t.category, t.product_type, null, 38600, false
from (values
  ('600477', '07860', 'JOOLA Dash Pickleball Paddle - Bolt Blue'),
  ('600478', '07861', 'JOOLA Dash Pickleball Paddle - Crash Aqua')
) as v(sku, code, name)
join products t on t.sku = '600121'
on conflict (sku) do nothing;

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

-- 2) 주문 만들기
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

  insert into dealer_orders (dealer_id, order_date, status, total_amount, order_type, order_number, order_number_confirmed, notes)
  values (did, date '2027-01-10', 'draft', 0, 'regular', 'KR14-2701', false, 'DASH 패들 입고분 175개 전량 출고 (Bolt Blue 85, Crash Aqua 90)')
  returning id into oid;

  insert into dealer_order_items (order_id, product_id, quantity, unit_price, is_demo)
  select oid, p.id, v.qty, 38600, false
  from (values ('600477', 85), ('600478', 90)) as v(sku, qty)
  join products p on p.sku = v.sku;

  select count(*) into n_items from dealer_order_items where order_id = oid;
  if n_items <> 2 then
    raise exception '넣은 품목이 %줄입니다(2줄이어야 함). 상품 목록에 없는 SKU가 있는 것 같아 전체를 취소합니다.', n_items;
  end if;

  update dealer_orders
  set total_amount = (select sum(quantity * unit_price) from dealer_order_items where order_id = oid)
  where id = oid;

  -- 2027년 주문번호 순번이 겹치지 않게 KR14의 다음 순번을 2로 맞춘다(2027년 첫 주문을 이미 썼으므로)
  update dealers set last_seq_year = '27', next_seq = 2
  where id = did and (last_seq_year is distinct from '27' or coalesce(next_seq, 1) < 2);
end $$;

-- 검산) 주문 1건: 품목 2줄, 총수량 175, 공급가액 6,755,000
select d.kr_code, d.name, o.order_number, o.order_date, o.status, o.stock_deducted, o.total_amount,
       (select count(*) from dealer_order_items i where i.order_id = o.id) as 품목수,
       (select sum(quantity) from dealer_order_items i where i.order_id = o.id) as 총수량
from dealer_orders o join dealers d on d.id = o.dealer_id
where o.order_number = 'KR14-2701';
