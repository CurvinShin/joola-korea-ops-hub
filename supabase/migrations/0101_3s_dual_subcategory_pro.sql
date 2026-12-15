-- =========================================================================
-- 0101: 3S Dual 패들 5종 등급을 Edge → Pro로 바로잡기 (2026-12-15)
--
-- 3S Dual은 프로급 패들인데 허브에는 Edge로 들어가 있었다.
--   600119 Perseus 3S Dual 14mm, 600121 Perseus 3S Dual 16mm,
--   600123 Magnus 3S Dual 14mm, 600127 Scorpeus 3S Dual 14mm, 600135 Hyperion 3S Dual 16mm
-- (신규 600122는 0099에서 처음부터 Pro로 등록)
--
-- 되돌리려면:
--   update products set subcategory = 'Edge'
--   where sku in ('600119','600121','600123','600127','600135');
-- =========================================================================

update products
set subcategory = 'Pro'
where sku in ('600119','600121','600123','600127','600135','600122')
  and category = '패들';

-- 검산 — 6건 모두 Pro여야 정상입니다.
select sku, name, category, subcategory from products
where sku in ('600119','600121','600122','600123','600127','600135')
order by sku;
