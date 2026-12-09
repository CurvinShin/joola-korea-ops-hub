-- =========================================================================
-- 0092: 601072 Perseus Double Vision 16mm Rally Rocket (DTC) 상품 이미지 연결 (2026-12-09)
--
-- public/products/601072.webp 파일을 상품 이미지로 연결한다 (0022와 같은 방식).
-- 이 SQL은 이미지 파일이 배포(git push → 배포 완료)된 뒤에 실행해도, 먼저 실행해도 된다.
-- 되돌리려면: update products set image_url = null where sku = '601072';
-- =========================================================================

update products
set image_url = '/products/601072.webp'
where sku = '601072';

-- 검산 — 1건이 나오고 image_url이 /products/601072.webp 이면 정상입니다.
select sku, name, image_url from products where sku = '601072';
