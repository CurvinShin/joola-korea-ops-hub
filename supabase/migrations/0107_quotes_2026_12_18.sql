-- 2026년 11월 17일 ~ 12월 18일 견적일자 견적서 28건 추가 반영 (0081 이후 새로 나온 건) + 딜러 구매액 합계 최신화(기준일 2026-12-18).
--   KR05 3건 · KR09 10건 · KR10 7건 · KR11 2건 · KR13 6건 (견적서 폴더 '2. 견적서/2. 2026년'의 파일 기준)
-- 합계금액은 부가세 포함 92,364,734원 (11월 분 26,588,804원 + 12월 분 65,775,930원).
-- 딜러별: KR05 636,570, KR09 51,597,700, KR10 24,023,494, KR11 1,238,710, KR13 14,868,260
-- 금액은 견적서의 '합계금액'(부가세·배송비 포함) 그대로이고, quote_date는 견적서의 '견적일자'를 따랐다(0081과 동일).
-- 품목(dealer_quote_items)은 이 파일에 넣지 않았다. 딜러 구매액 순위에는 필요 없고, 품목 분석이 필요하면 따로 넣는다.
-- 이미 DB에 들어가 있는 건은 order_no 기준으로 건너뛰므로 여러 번 실행해도 중복되지 않는다.
-- 이번 달 구매액(mtd)은 2026년 12월 견적일자 기준이다.

insert into dealer_quotes (kr_code, order_no, quote_date, amount, payment_terms, source_file)
select v.kr_code, v.order_no, v.quote_date::date, v.amount, v.payment_terms, v.source_file
from (values
  ('KR05', 'KR05-2633', '2026-11-18', 218460, '선결제', 'KR05-2633 견적서(11월 18일 출고, BF PRO V).pdf'),
  ('KR05', 'KR05-2634', '2026-12-01', 199870, '선결제', 'KR05-2634 견적서(12월 1일 출고, 3S Dual).pdf'),
  ('KR05', 'KR05-2635', '2026-12-16', 218240, '선결제', 'KR05-2635 견적서(12월 16일 출고, PRO IV hyperion).pdf'),
  ('KR09', 'KR09-2632', '2026-11-17', 2561020, '선결제', 'KR09-2632 견적서(11월 18일 출고, BF패들).pdf'),
  ('KR09', 'KR09-2633', '2026-11-20', 310310, '선결제', 'KR09-2633 견적서(11월 23일 출고, Rally pop 패들).pdf'),
  ('KR09', 'KR09-2634', '2026-11-25', 8754790, '선결제', 'KR09-2634 견적서(11월 25일 출고, 시미트리네트, 비전시리즈 등).pdf'),
  ('KR09', 'KR09-2635', '2026-11-30', 1527460, '선결제', 'KR09-2635 견적서(11월 30일 출고, 패들커버).pdf'),
  ('KR09', 'KR09-2636', '2026-12-04', 4621100, '선결제', 'KR09-2636 견적서(12월 4일 출고, Hyperion Vision, POWER FX).pdf'),
  ('KR09', 'KR09-2637', '2026-12-11', 311960, '선결제', 'KR09-2637 견적서(12월 11일 출고, 양말).pdf'),
  ('KR09', 'KR09-2638', '2026-12-15', 1588400, '선결제', 'KR09-2638 견적서(12월 15일 출고, 랠리더블비전, 히트비전 등).pdf'),
  ('KR09', 'KR09-2639', '2026-12-16', 1410420, '선결제', 'KR09-2639 견적서(12월 16일 출고, 랠리더블비전, 데모포함).pdf'),
  ('KR09', 'KR09-2640', '2026-12-17', 25179000, '선결제', 'KR09-2640 견적서(12월 18일 출고 예정, 네트, 하이페리온 비전).pdf'),
  ('KR09', 'KR09-2641', '2026-12-17', 5333240, '선결제', 'KR09-2641 견적서(12월 18일 출고 예정, 랠리로켓 더블비전).pdf'),
  ('KR10', 'KR10-2664', '2026-11-17', 3962090, '선결제', 'KR10-2664 견적서 11월 17일 출고(BF패들).pdf'),
  ('KR10', 'KR10-2665', '2026-11-19', 4003890, '선결제', 'KR10-2665 견적서 11월 19일 출고(패들, 모자, 네트).pdf'),
  ('KR10', 'KR10-2666', '2026-11-23', 2099504, '선결제', 'KR10-2666 견적서 11월 23일 출고(3S, 이센션패들, 볼캐디 등).pdf'),
  ('KR10', 'KR10-2667', '2026-12-08', 5162630, '선결제', 'KR10-2667 견적서 12월 8일 출고(볼, 신발, 프로 V 등).pdf.pdf'),
  ('KR10', 'KR10-2668', '2026-12-11', 4506700, '선결제', 'KR10-2668 견적서 12월 11일 출고(프로 IV 패들 등).pdf'),
  ('KR10', 'KR10-2669', '2026-12-15', 3467640, '선결제', 'KR10-2669 견적서 12월 15일 출고(율라크리스마스 제품 주문 등).pdf'),
  ('KR10', 'KR10-2670', '2026-12-17', 821040, '선결제', 'KR10-2670 견적서 12월 17일 출고(원그립, PRO IV).pdf'),
  ('KR11', 'KR11-2613', '2026-11-24', 275880, '선결제', 'KR11-2613 견적서(11월 24일 출고, Drawstring bag).pdf'),
  ('KR11', 'KR11-2614', '2026-12-17', 962830, '선결제', 'KR11-2614 견적서(12월 17일 출고, PRO IV Colorway).pdf'),
  ('KR13', 'KR13-2618', '2026-11-17', 522500, '선결제', 'KR13-2618 견적서(11월 17일 출고, Vision 시리즈).pdf'),
  ('KR13', 'KR13-2619', '2026-11-17', 2352900, '선결제', 'KR13-2619 견적서(11월 17일 출고, BF패들).pdf'),
  ('KR13', 'KR13-2620', '2026-12-03', 3188900, '선결제', 'KR13-2620 견적서(12월 4일 출고, Vision 패들).pdf'),
  ('KR13', 'KR13-2621', '2026-12-11', 3808860, '선결제', 'KR13-2621 견적서(12월 11일 출고, 프로모션 패들 등).pdf'),
  ('KR13', 'KR13-2622', '2026-12-15', 1148400, '선결제', 'KR13-2622 견적서(12월 15일 출고, 히트비전 패들).pdf'),
  ('KR13', 'KR13-2623', '2026-12-18', 3846700, '선결제', 'KR13-2623 견적서(12월 18일 출고, 3S DUAL, 랠리로켓 더블비전).pdf')
) as v(kr_code, order_no, quote_date, amount, payment_terms, source_file)
where not exists (select 1 from dealer_quotes q where q.order_no = v.order_no);

-- =========================================================================
-- 딜러 페이지 "구매액 합계(견적서 기준)"와 다음 견적서 번호 최신화 (기준일 2026-12-18)
--   올해 구매액   = 2026년 견적일자인 dealer_quotes 합계금액(부가세·배송비 포함)
--   이번달 구매액 = 그중 2026년 12월 견적일자인 것
--   next_seq      = 올해 가장 큰 견적서 번호 + 1 (앱에서 이미 더 큰 번호를 발급했으면 그 값을 유지, 절대 뒤로 가지 않음)
-- 견적서가 한 건이라도 있는 딜러만 바꾸고, 바꾸기 전 값은 백업 테이블에 남긴다. (되돌리기: 맨 아래 주석)
-- =========================================================================
create table if not exists dealers_quote_totals_backup_20261218 as
select kr_code, ytd_quote_amount, mtd_quote_amount, quote_amount_as_of, next_seq, last_seq_year
from dealers;

update dealers d
set ytd_quote_amount = t.ytd,
    mtd_quote_amount = t.mtd,
    quote_amount_as_of = '2026-12-18'
from (
  select kr_code,
         sum(amount) filter (where quote_date >= '2026-01-01' and quote_date < '2027-01-01') as ytd,
         coalesce(sum(amount) filter (where quote_date >= '2026-12-01' and quote_date < '2027-01-01'), 0) as mtd
  from dealer_quotes
  group by kr_code
) t
where t.kr_code = d.kr_code and t.ytd is not null;

update dealers d
set next_seq = case when d.last_seq_year = '26' then greatest(d.next_seq, m.max_seq + 1) else m.max_seq + 1 end,
    last_seq_year = '26'
from (
  select kr_code, max(substring(order_no from '^KR[0-9]+-26([0-9]+)$')::int) as max_seq
  from dealer_quotes
  where order_no ~ '^KR[0-9]+-26[0-9]+$'
  group by kr_code
) m
where m.kr_code = d.kr_code;

-- 검산 1 — 새 견적서 28건이 모두 들어갔는지: 28 이면 정상 (합계는 92,364,734)
select count(*) as inserted_quotes, sum(amount) as total
from dealer_quotes
where order_no in ('KR05-2633', 'KR05-2634', 'KR05-2635', 'KR09-2632', 'KR09-2633', 'KR09-2634', 'KR09-2635', 'KR09-2636', 'KR09-2637', 'KR09-2638', 'KR09-2639', 'KR09-2640', 'KR09-2641', 'KR10-2664', 'KR10-2665', 'KR10-2666', 'KR10-2667', 'KR10-2668', 'KR10-2669', 'KR10-2670', 'KR11-2613', 'KR11-2614', 'KR13-2618', 'KR13-2619', 'KR13-2620', 'KR13-2621', 'KR13-2622', 'KR13-2623');

-- 검산 2 — 딜러별 이전 값과 비교
select d.kr_code, d.name,
       b.ytd_quote_amount as ytd_before, d.ytd_quote_amount as ytd_after,
       b.mtd_quote_amount as mtd_before, d.mtd_quote_amount as mtd_after,
       b.next_seq as seq_before, d.next_seq as seq_after
from dealers d
join dealers_quote_totals_backup_20261218 b on b.kr_code = d.kr_code
where d.kr_code is not null
order by d.ytd_quote_amount desc nulls last;

-- 되돌리기(필요할 때만 실행):
--   update dealers d set ytd_quote_amount = b.ytd_quote_amount, mtd_quote_amount = b.mtd_quote_amount,
--          quote_amount_as_of = b.quote_amount_as_of, next_seq = b.next_seq, last_seq_year = b.last_seq_year
--   from dealers_quote_totals_backup_20261218 b where b.kr_code = d.kr_code;
--   delete from dealer_quotes where order_no in ('KR05-2633', 'KR05-2634', 'KR05-2635', 'KR09-2632', 'KR09-2633', 'KR09-2634', 'KR09-2635', 'KR09-2636', 'KR09-2637', 'KR09-2638', 'KR09-2639', 'KR09-2640', 'KR09-2641', 'KR10-2664', 'KR10-2665', 'KR10-2666', 'KR10-2667', 'KR10-2668', 'KR10-2669', 'KR10-2670', 'KR11-2613', 'KR11-2614', 'KR13-2618', 'KR13-2619', 'KR13-2620', 'KR13-2621', 'KR13-2622', 'KR13-2623') and quote_date >= '2026-11-13';
