-- =========================================================================
-- 0104: Hyperion Pro IV 16mm 말레이시아·베트남 컬러웨이 사진 연결 (2026-12-15)
--
--   600164 Hyperion Pro IV 16mm - Malaysia Colorway (DTC)
--          ← 말레이시아 판매점(mypickleball.my) 사진. 검정 면 + 파란 테두리.
--   600162 Hyperion Pro IV 16mm - Vietnam Colorway (DTC)
--          ← JOOLA 베트남 공식 유통(joola.com.vn)의 14mm Vietnam Colorway 사진.
--            16mm와 색상 디자인이 같아서 사용. 검정 면 + 노랑→파랑 테두리.
--
-- 이미 image_url이 있는 상품은 건드리지 않는다.
-- 되돌리려면: update products set image_url = null where sku in ('600164','600162');
-- =========================================================================

update products p
set image_url = v.url
from (values
  ('600164', 'https://cdn.store-assets.com/s/1337006/i/93282460.jpeg?width=1024&format=webp'),
  ('600162', 'https://joola.com.vn/images/1392/thumbs/hyperion-pro-iv-14mm-vietnam-colorway-dtc-780x780xcrop.webp')
) as v(sku, url)
where p.sku = v.sku
  and (p.image_url is null or p.image_url = '');

select sku, name, left(image_url, 70) as 사진
from products
where sku in ('600164','600162')
order by sku;
