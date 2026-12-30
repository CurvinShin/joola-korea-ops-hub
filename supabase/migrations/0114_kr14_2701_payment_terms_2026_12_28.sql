-- 0114: 나스포 KR14-2701 견적서 결제조건을 "익월 10일 결제"로 넣는다 (2026-12-28)
-- 값만 바꾸는 SQL이라 여러 번 실행해도 결과가 같다.
update dealer_quotes set payment_terms = '익월 10일 결제' where order_no = 'KR14-2701';

-- 검산 — 1줄, 결제조건이 "익월 10일 결제"로 나오면 정상입니다.
select order_no, quote_date, amount, payment_terms from dealer_quotes where order_no = 'KR14-2701';
