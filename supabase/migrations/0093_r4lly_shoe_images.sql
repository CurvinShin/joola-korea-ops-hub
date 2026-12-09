-- =========================================================================
-- 0093: R4LLy 신발(11/2 별도 등록 29종) 상품 사진 연결 (2026-12-09)
--
-- 사진은 JOOLA 공식 쇼핑몰(joola.com)에 올라 있는 색상별 제품 사진을 쓴다 (기존 신발 사진과 같은
-- cdn.shopify.com 주소 방식, 0022·manual/joola_product_image_update.sql과 동일).
--
--   여성 White/Bright Red ............ 601509 601512 601513 601514 601515  (5종)
--   여성 White/Light Pink ............ 601521 601524 601525 601526 601527  (5종)
--   여성 Black/Autumn Orange-South Bay Blue  601533 601536 601537 601538 601539  (5종)
--   남성 White/Midnight Navy ......... 601471 ~ 601477                     (7종)
--
-- 이번에 연결하지 못한 것: 남성 White/Black-Pickleball Green 601457 ~ 601463 (7종) —
--   공식 페이지에서 이 색상의 사진을 찾지 못했다. 사진이 생기면 같은 방식으로 따로 연결한다.
-- 되돌리려면: update products set image_url = null where sku in (...위 22개...);
-- =========================================================================

update products set image_url = v.img from (values
  ('601509', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/red_8_8cd9c026-c27f-4c1b-806d-1a7e745a6762.png?v=1788380327'),
  ('601512', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/red_8_8cd9c026-c27f-4c1b-806d-1a7e745a6762.png?v=1788380327'),
  ('601513', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/red_8_8cd9c026-c27f-4c1b-806d-1a7e745a6762.png?v=1788380327'),
  ('601514', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/red_8_8cd9c026-c27f-4c1b-806d-1a7e745a6762.png?v=1788380327'),
  ('601515', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/red_8_8cd9c026-c27f-4c1b-806d-1a7e745a6762.png?v=1788380327'),
  ('601521', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/Pink_1.png?v=1788382010'),
  ('601524', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/Pink_1.png?v=1788382010'),
  ('601525', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/Pink_1.png?v=1788382010'),
  ('601526', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/Pink_1.png?v=1788382010'),
  ('601527', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/Pink_1.png?v=1788382010'),
  ('601533', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/Black_Oj_1.png?v=1793948030'),
  ('601536', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/Black_Oj_1.png?v=1793948030'),
  ('601537', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/Black_Oj_1.png?v=1793948030'),
  ('601538', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/Black_Oj_1.png?v=1793948030'),
  ('601539', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/Black_Oj_1.png?v=1793948030'),
  ('601471', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/R4LLY_Beauty_2Shoes_3-4_Front_BlueWhite.png?v=1788382136'),
  ('601472', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/R4LLY_Beauty_2Shoes_3-4_Front_BlueWhite.png?v=1788382136'),
  ('601473', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/R4LLY_Beauty_2Shoes_3-4_Front_BlueWhite.png?v=1788382136'),
  ('601474', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/R4LLY_Beauty_2Shoes_3-4_Front_BlueWhite.png?v=1788382136'),
  ('601475', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/R4LLY_Beauty_2Shoes_3-4_Front_BlueWhite.png?v=1788382136'),
  ('601476', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/R4LLY_Beauty_2Shoes_3-4_Front_BlueWhite.png?v=1788382136'),
  ('601477', 'https://cdn.shopify.com/s/files/1/0685/6943/2278/files/R4LLY_Beauty_2Shoes_3-4_Front_BlueWhite.png?v=1788382136')
) as v(sku, img) where products.sku = v.sku;

-- 검산 — 22건이 나오고 image_url이 모두 채워져 있으면 정상입니다.
select count(*) as with_image
from products
where sku in ('601509','601512','601513','601514','601515','601521','601524','601525','601526','601527',
              '601533','601536','601537','601538','601539','601471','601472','601473','601474','601475',
              '601476','601477')
  and image_url like 'https://cdn.shopify.com/%';

-- 아직 사진이 없는 신발(남성 White/Black-Pickleball Green 7종이 나오면 정상)
select sku, name from products
where sku in ('601457','601458','601459','601460','601461','601462','601463','601471','601472','601473',
              '601474','601475','601476','601477','601509','601512','601513','601514','601515','601521',
              '601524','601525','601526','601527','601533','601536','601537','601538','601539')
  and image_url is null
order by sku;
