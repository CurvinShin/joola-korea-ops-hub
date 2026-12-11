-- 0097: 재계약 신청서 — 기존 브랜드 파트너 신청서(partner_applications)를 '재계약'에도 쓴다.
--
-- 재계약 신청도 신청서 → 승인 → 계약서 → 전자서명 흐름이 같아서 테이블을 새로 만들지 않고
-- 종류(application_type)와 재계약 연도(renewal_year)만 추가한다.
--   - 기존 행은 모두 'new'(신규 신청)로 남는다.
--   - 재계약 신청서는 승인할 때 새 시설을 만들지 않고, 이미 있는 시설(facility_id)에 연결한다.
--
-- 먼저 0095_facility_renewals.sql 이 실행되어 있어야 한다(재계약 관리 표와 연결됨).
-- 실행: Supabase 대시보드 → SQL Editor 에 붙여넣고 Run. 여러 번 실행해도 안전하다.

alter table partner_applications
  add column if not exists application_type text not null default 'new',
  add column if not exists renewal_year integer;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'partner_applications_application_type_check'
  ) then
    alter table partner_applications
      add constraint partner_applications_application_type_check
      check (application_type in ('new', 'renewal'));
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'partner_applications_renewal_year_check'
  ) then
    alter table partner_applications
      add constraint partner_applications_renewal_year_check
      check (renewal_year is null or (renewal_year between 2026 and 2100));
  end if;
end $$;

create index if not exists partner_applications_type_idx
  on partner_applications (application_type, status, created_at desc);

-- 0095를 이미 실행해서 2027년 안내문이 처음 문구(만료 30일 전·3월/5월/8월 안내) 그대로 들어 있다면,
-- 새 조건(1년 계약·크레딧 대신 코트 등급별 데모 패들 후원)에 맞춘 문구로 바꾼다.
-- 허브에서 직접 고친 안내문은 건드리지 않는다(처음 문구에만 있는 '3월, 5월, 8월'이 남아 있을 때만 바꾼다).
update renewal_messages
set subject = '[JOOLA Korea] 2027년 브랜드 파트너 후원 방식 변경 및 재계약 안내',
    body = $msg$안녕하세요, {시설명} 대표님.
JOOLA Korea입니다. 올 한 해 JOOLA와 함께해 주셔서 진심으로 감사드립니다.

2027년부터 브랜드 파트너 계약 조건이 아래와 같이 달라집니다. 변경된 조건에 동의하시면 아래 링크에서 그대로 신청서를 작성해 주시면 됩니다. 2026년 하반기에 계약하신 시설을 포함해 모든 브랜드 파트너 시설에 같은 내용으로 안내드립니다.

1. 달라지는 내용
- 계약 기간은 서명일부터 1년이며, 자동으로 갱신되지 않습니다.
- 크레딧을 지급하던 방식이 코트 등급에 따른 데모 패들 차등 후원으로 바뀝니다.
- 이미 계약하신 시설에는 기본 지급품(공, 볼캐디, 배리어 등)을 추가로 지급하지 않습니다. 대신 같은 등급으로 처음 계약하는 시설보다 더 많은 수량의 데모 패들을 후원합니다.
- 후원 패들의 종류와 수량은 JOOLA가 지정합니다. 모든 신제품이 대상은 아니며, 이용자 시타(체험)용으로 사용해 주세요.

2. 신청 방법
아래 링크에서 시설 정보와 운영 현황 질문에 답해 주세요. 답변으로 시설의 코트 등급이 정해지며, 제출하시면 예상 등급이 바로 나옵니다.
{재계약 신청 링크}
신청 기한: {기한}까지

3. 승인과 계약서
JOOLA가 내용을 확인해 등급을 확정하고 승인하면, 같은 링크에서 재계약서를 확인하실 수 있습니다. 사업자 대표님께서 전자서명을 해 주시면 JOOLA 대표 서명 후 재계약이 체결되고, 서명본 PDF를 내려받으실 수 있습니다.

현재 계약은 {기존 계약 만료일}까지입니다. 재계약서에 서명하시면 서명한 날부터 1년간 새 조건이 적용됩니다.

궁금하신 점은 아래 연락처로 편하게 문의해 주세요.
앞으로도 잘 부탁드립니다. 감사합니다.
JOOLA Korea
{담당자 이름·연락처}$msg$,
    updated_at = now()
where renewal_year = 2027 and channel = 'email' and body like '%3월, 5월, 8월%';

update renewal_messages
set body = $msg$안녕하세요, {시설명} 대표님. JOOLA Korea입니다.
2027년부터 브랜드 파트너 조건이 바뀝니다(1년 계약, 크레딧 대신 코트 등급별 데모 패들 후원). 변경된 조건에 동의하시면 아래 링크에서 신청서를 작성해 주세요. {기한}까지 부탁드립니다.
{재계약 신청 링크}
자세한 내용은 이메일로도 보내 드렸습니다. 감사합니다.$msg$,
    updated_at = now()
where renewal_year = 2027 and channel = 'kakao' and body like '%계약 만료 30일 전까지 아래 링크로 신청해 주세요%';

-- 되돌리기(필요할 때만 실행):
--   drop index if exists partner_applications_type_idx;
--   alter table partner_applications drop constraint if exists partner_applications_application_type_check;
--   alter table partner_applications drop constraint if exists partner_applications_renewal_year_check;
--   alter table partner_applications drop column if exists renewal_year, drop column if exists application_type;
