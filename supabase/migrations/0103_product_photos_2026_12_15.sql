-- =========================================================================
-- 0103: 사진이 없던 상품 14개에 제품 사진 주소 연결 (2026-12-15)
--
-- JOOLA 공식 사이트(joola.com)의 제품 사진 주소를 image_url에 연결한다.
-- 사진 파일을 내려받지 않고 주소만 연결하는 방식이다. (허브 상품 수정 화면의 '제품 사진 URL'과 같음)
-- 이미 image_url이 있는 상품은 건드리지 않는다.
--
--   600122            Perseus 3S Dual 16mm (DTC)        ← joola.com 3S Dual 16mm 사진
--   604673            POWER FX Perseus Freeze           ← joola.com POWER FX Freeze 사진
--   600989/600990/600991  Slogan Luggage Tag 검정/레드/틸 ← joola.com Luggage Tag 색상별 사진
--   601457~601463     R4LLy 남성 신발 화이트/블랙-그린 7개 사이즈 ← joola.com 같은 색상 사진 (사이즈 공통)
--
-- 사진을 못 찾은 상품(허브에 계속 '사진 없음'): 600164·600162 Hyperion Pro IV Malaysia/Vietnam 컬러웨이,
--   600992 Slogan Luggage Tag Royal Blue, 600169, 600496, 601955, 601956, 604680
--
-- 되돌리려면:
--   update products set image_url = null where sku in
--     ('600122','604673','600989','600990','600991','601457','601458','601459','601460','601461','601462','601463');
-- =========================================================================

update products p
set image_url = v.url
from (values
  ('600122', 'https://joola.com/cdn/shop/files/3_0051_2R1A6092-93_6657000a-447e-4c94-9c41-094771baf777.jpg?v=1788368011&width=1000'),
  ('604673', 'https://joola.com/cdn/shop/files/604671_604673_WEB_04_a8f6be64-925a-4303-8084-74a7aab0d082.png?v=1796750240&width=1000'),
  ('600989', 'https://joola.com/cdn/shop/files/Joola_Products_Finals_50.jpg?v=1788378530&width=1000'),
  ('600990', 'https://joola.com/cdn/shop/files/Joola_Products_Finals_49.jpg?v=1788378529&width=1000'),
  ('600991', 'https://joola.com/cdn/shop/files/Joola_Products_Finals_48.jpg?v=1788378532&width=1000'),
  ('601457', 'https://joola.com/cdn/shop/files/green_8_44fdae76-664d-4fc6-a6b0-499b6846063a.png?v=1788380310&width=1000'),
  ('601458', 'https://joola.com/cdn/shop/files/green_8_44fdae76-664d-4fc6-a6b0-499b6846063a.png?v=1788380310&width=1000'),
  ('601459', 'https://joola.com/cdn/shop/files/green_8_44fdae76-664d-4fc6-a6b0-499b6846063a.png?v=1788380310&width=1000'),
  ('601460', 'https://joola.com/cdn/shop/files/green_8_44fdae76-664d-4fc6-a6b0-499b6846063a.png?v=1788380310&width=1000'),
  ('601461', 'https://joola.com/cdn/shop/files/green_8_44fdae76-664d-4fc6-a6b0-499b6846063a.png?v=1788380310&width=1000'),
  ('601462', 'https://joola.com/cdn/shop/files/green_8_44fdae76-664d-4fc6-a6b0-499b6846063a.png?v=1788380310&width=1000'),
  ('601463', 'https://joola.com/cdn/shop/files/green_8_44fdae76-664d-4fc6-a6b0-499b6846063a.png?v=1788380310&width=1000')
) as v(sku, url)
where p.sku = v.sku
  and (p.image_url is null or p.image_url = '');

-- 검산 — 12건 모두 image_url이 채워져 있어야 정상입니다.
select sku, name, left(image_url, 60) as 사진
from products
where sku in ('600122','604673','600989','600990','600991','601457','601458','601459','601460','601461','601462','601463')
order by sku;
