-- 2026-12-23 신세계홀세일(KR09)의 "가장 마지막 주문" 품목을 견적서 KR09-2701 의 8개 품목으로 통째로 교체한다.
-- 금액은 비워 둔다: 품목 단가 0원, 주문 합계 0원, 확정총액 비움 → 나중에 직접 입력한다.
--   (단가 칸이 비워 둘 수 없는 칸이라 0원으로 넣는다.)
-- 안전장치: 전체가 DO 블록 하나(=한 번에 성공하거나 전부 취소)로 실행된다.
--   · 가장 마지막 주문(주문일, 생성시각 최신)이 "입금 전(draft)이고 재고 차감 전"이 아니면 중단한다.
--   · 넣은 품목이 8줄이 아니면(상품 목록에 없는 SKU가 있으면) 전체를 취소한다.
--   · 바꾸기 전 품목·주문 헤더는 dealer_order_items_bak_20261223 / dealer_orders_bak_20261223 에 복사해 둔다.
-- 주문번호·상태·배송비 칸은 건드리지 않는다.

do $$
declare
  oid uuid;
  onum text;
  odate date;
  ostatus order_status;
  odeducted boolean;
  n_items int;
begin
  select o.id, o.order_number, o.order_date, o.status, o.stock_deducted
    into oid, onum, odate, ostatus, odeducted
  from dealer_orders o join dealers d on d.id = o.dealer_id
  where d.kr_code = 'KR09'
  order by o.order_date desc, o.created_at desc
  limit 1;

  if oid is null then
    raise exception 'KR09 의 주문이 없습니다. 중단합니다.';
  end if;
  if ostatus <> 'draft' or odeducted then
    raise exception 'KR09 마지막 주문(주문번호 %, 주문일 %)은 상태가 %, 재고차감 %입니다. 입금 전(draft)·재고차감 전이 아니라서 중단합니다. 바꾸지 않았습니다.', onum, odate, ostatus, odeducted;
  end if;

  -- 백업 (바꾸기 전 모습)
  create table if not exists dealer_order_items_bak_20261223 as
    select i.*, now() as backed_up_at from dealer_order_items i where false;
  create table if not exists dealer_orders_bak_20261223 as
    select o.*, now() as backed_up_at from dealer_orders o where false;
  alter table dealer_order_items_bak_20261223 enable row level security;
  alter table dealer_orders_bak_20261223 enable row level security;

  insert into dealer_order_items_bak_20261223
    select i.*, now() from dealer_order_items i
    where i.order_id = oid
      and not exists (select 1 from dealer_order_items_bak_20261223 b where b.order_id = i.order_id);
  insert into dealer_orders_bak_20261223
    select o.*, now() from dealer_orders o
    where o.id = oid
      and not exists (select 1 from dealer_orders_bak_20261223 b where b.id = o.id);

  -- 기존 품목 전부 삭제 후 견적서 KR09-2701 품목으로 교체 (단가 0원)
  delete from dealer_order_items where order_id = oid;

  insert into dealer_order_items (order_id, product_id, quantity, unit_price, is_demo)
  select oid, p.id, v.qty, 0, false
  from (values
    ('600274',   5),
    ('600276',   1),
    ('17338',  100),
    ('17341',   95),
    ('14575',  100),
    ('14567',   50),
    ('15220',  378),
    ('604672',  10)
  ) as v(sku, qty)
  join products p on p.sku = v.sku;

  select count(*) into n_items from dealer_order_items where order_id = oid;
  if n_items <> 8 then
    raise exception '넣은 품목이 %줄입니다(8줄이어야 함). 상품 목록에 없는 SKU가 있는 것 같아 전체를 취소합니다.', n_items;
  end if;

  -- 금액은 비워 둔다
  update dealer_orders set total_amount = 0, confirmed_total_amount = null where id = oid;
end $$;

-- 검산) 바뀐 주문: 품목 8줄, 총수량 739 이어야 함
select d.kr_code, d.name, o.order_number, o.order_date, o.status,
       (select count(*) from dealer_order_items i where i.order_id = o.id) as 품목수,
       (select sum(quantity) from dealer_order_items i where i.order_id = o.id) as 총수량,
       o.total_amount, o.confirmed_total_amount
from dealer_orders o join dealers d on d.id = o.dealer_id
where d.kr_code = 'KR09'
order by o.order_date desc, o.created_at desc
limit 1;
