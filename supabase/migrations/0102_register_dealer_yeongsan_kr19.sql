-- =========================================================================
-- 0102: 딜러 등록 — 영산 스포츠 (KR19), 할인율 35% (2026-12-15)
--
-- 분류는 일반 딜러(standard), 상태는 활성(active).
-- 담당자·연락처·주소는 허브 딜러 수정 화면에서 직접 입력한다.
-- 이미 kr_code가 KR19인 딜러가 있으면 아무것도 하지 않는다(여러 번 실행해도 안전).
--
-- 되돌리려면 (주문·견적이 아직 없을 때):
--   delete from dealers where kr_code = 'KR19';
-- =========================================================================

insert into dealers (name, classification, status, kr_code, discount_rate)
select '영산 스포츠', 'standard', 'active', 'KR19', 35
where not exists (select 1 from dealers where kr_code = 'KR19');

-- 검산 — 1건, 영산 스포츠 / KR19 / standard / active / 35 이면 정상입니다.
select id, name, kr_code, classification, status, discount_rate
from dealers
where kr_code = 'KR19';
