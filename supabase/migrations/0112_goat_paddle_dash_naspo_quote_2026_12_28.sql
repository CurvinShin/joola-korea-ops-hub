-- =========================================================================
-- 0112: (1) Goat 패들 602767 을 확실히 등록/바로잡기  (2) DASH 2종 등급·소비자가  (3) 나스포 KR14-2701 견적서 (2026-12-28)
--
-- (1) 0111은 "분류를 600372 등 기존 상품에서 복사"하는 방식이라, 따라갈 상품이 허브에 없으면 아무 줄도 만들지 않고 조용히 끝난다.
--     (딜러 주문서에 안 보이는 원인으로 의심됨) 이번에는 분류를 직접 넣고, 이미 있으면 같은 값으로 고친다.
--       602767 / 상품코드 07973 / 패들 / Pro / 소비자가 469,000 / 데모구매 불가 / 재고 36 / 사진 /products/602767.webp
-- (2) DASH(600477, 600478): 등급 Champion, 소비자가 69,000원. (딜러 고정 공급가 38,600원은 그대로)
-- (3) 나스포 KR14-2701(2027-01-10) 견적서 합계금액 7,430,500원(부가세 포함)을 매출 테이블에 넣고,
--     주문번호를 '확정'으로 바꾼다. 같은 주문번호가 이미 있으면 건너뛴다.
--     결제조건은 모르므로 비워 둔다(허브 견적서 목록에서 필요하면 채운다).
-- =========================================================================

-- (1) Goat 패들
insert into products (sku, ezadmin_code, name, category, subcategory, product_type,
                      unit_price, fixed_dealer_price, demo_purchase_allowed, discontinued, image_url)
values ('602767', '07973',
        'JOOLA Perseus Pro V Ben Johns Sky Blue 16mm Pickleball Paddle 2027 Year Of The Goat Limited Edition (DTC)',
        '패들', 'Pro', 'hardgoods', 469000, null, false, false, '/products/602767.webp')
on conflict (sku) do update
set ezadmin_code = excluded.ezadmin_code,
    name = excluded.name,
    category = excluded.category,
    subcategory = excluded.subcategory,
    product_type = excluded.product_type,
    unit_price = excluded.unit_price,
    demo_purchase_allowed = false,
    discontinued = false,
    image_url = excluded.image_url;

insert into inventory (product_id, current_stock)
select p.id, 36 from products p where p.sku = '602767'
on conflict (product_id) do nothing;

update inventory i
set current_stock = 36, updated_at = now()
from products p
where p.sku = '602767' and i.product_id = p.id and i.current_stock = 0;

-- (2) DASH 등급·소비자가
update products
set subcategory = 'Champion', unit_price = 69000
where sku in ('600477', '600478');

-- (3) 나스포 견적서
insert into dealer_quotes (kr_code, order_no, quote_date, amount, payment_terms, source_file)
select 'KR14', 'KR14-2701', date '2027-01-10', 7430500, null, 'KR14-2701 견적서.pdf'
where not exists (select 1 from dealer_quotes q where q.order_no = 'KR14-2701');

update dealer_orders set order_number_confirmed = true where order_number = 'KR14-2701';

-- 검산 1) Goat 패들 — 패들 / Pro / 469000 / 데모 false / 재고 36 / 이미지 경로
select p.sku, p.ezadmin_code as 상품코드, p.category, p.subcategory, p.product_type, p.unit_price,
       p.demo_purchase_allowed, p.discontinued, p.image_url, coalesce(i.current_stock, 0) as 재고
from products p left join inventory i on i.product_id = p.id
where p.sku = '602767';

-- 검산 2) DASH 2종 — Champion / 69000 / 고정가 38600
select sku, name, subcategory, unit_price, fixed_dealer_price from products where sku in ('600477', '600478') order by sku;

-- 검산 3) 나스포 견적서 1줄 (7430500) + 주문번호 확정 true
select q.order_no, q.quote_date, q.amount, o.order_number_confirmed
from dealer_quotes q left join dealer_orders o on o.order_number = q.order_no
where q.order_no = 'KR14-2701';
