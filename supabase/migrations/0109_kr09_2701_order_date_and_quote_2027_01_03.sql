-- 신세계홀세일(KR09-2701, 견적일자 2027-01-03) 건을 2027년 1월 건으로 옮긴다.
--   1) 0108에서 품목을 바꾼 주문(주문번호 KR09-2701, 8줄/739개; 이미 확정·재고차감된 상태여도 주문일만 바꾸므로 상관없다)의 주문일을 2027-01-03 으로 바꾼다.
--   2) 영업 > 매출 화면은 주문(dealer_orders)이 아니라 견적서(dealer_quotes)의 견적일자·합계금액으로 월별 매출을 계산한다.
--      그래서 KR09-2701 견적서(합계금액 21,080,730원, 부가세 포함, 선결제)를 견적일자 2027-01-03 으로 넣는다.
--      이미 같은 주문번호가 있으면 건너뛴다(여러 번 실행해도 중복되지 않음).
-- 안전장치: 전체가 DO 블록 하나(=한 번에 성공하거나 전부 취소)로 실행된다.
--   · 대상 주문이 정확히 1건(주문번호 KR09-2701, 8줄, 총 739개)이 아니면 중단한다.
-- 바꾸기 전 주문 헤더(주문일 포함)는 0108에서 만든 dealer_orders_bak_20261223 에 이미 들어 있다.
-- 주문번호·상태·금액·배송비는 건드리지 않는다.

do $$
declare
  ids uuid[];
begin
  select array_agg(o.id) into ids
  from dealer_orders o join dealers d on d.id = o.dealer_id
  where d.kr_code = 'KR09'
    and o.order_number = 'KR09-2701'
    and (select count(*) from dealer_order_items i where i.order_id = o.id) = 8
    and (select sum(i.quantity) from dealer_order_items i where i.order_id = o.id) = 739;

  if coalesce(array_length(ids, 1), 0) <> 1 then
    raise exception '대상 주문이 %건입니다(1건이어야 함). 중단합니다. 바꾸지 않았습니다.', coalesce(array_length(ids, 1), 0);
  end if;

  update dealer_orders set order_date = date '2027-01-03' where id = ids[1];

  insert into dealer_quotes (kr_code, order_no, quote_date, amount, payment_terms, source_file)
  select 'KR09', 'KR09-2701', date '2027-01-03', 21080730, '선결제',
         'KR09-2701 견적서(12월 23일 출고, 클리어런스 제품, 가방, 키체인, 모자 등 수정1).pdf'
  where not exists (select 1 from dealer_quotes q where q.order_no = 'KR09-2701');
end $$;

-- 검산 1) 주문 (주문일 2027-01-03, 품목 8줄, 739개)
select d.kr_code, o.order_number, o.order_date, o.status, o.stock_deducted, o.confirmed_total_amount,
       (select count(*) from dealer_order_items i where i.order_id = o.id) as 품목수,
       (select sum(quantity) from dealer_order_items i where i.order_id = o.id) as 총수량
from dealer_orders o join dealers d on d.id = o.dealer_id
where d.kr_code = 'KR09' and o.order_number = 'KR09-2701';

-- 검산 2) 견적서 (2027-01-03, 21,080,730 한 줄만 나와야 함)
select kr_code, order_no, quote_date, amount, payment_terms from dealer_quotes where order_no = 'KR09-2701';
