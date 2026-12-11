-- =========================================================================
-- 0095: 브랜드 파트너(시설) 재계약 관리 + 안내문 보관
--
-- 배경: 브랜드 파트너 계약은 1년 단위이고 자동 갱신되지 않는다(가이드 10장).
-- 재계약 안내를 보냈는지, 신청이 들어왔는지, 새 계약서를 받았는지를 시설별로 한곳에서
-- 보고, 안내 메일·메시지 문구를 허브에 써 두고 복사해서 보낼 수 있게 한다.
--
-- 1) facility_renewals — 시설 × 재계약 연도 1행. 상태는 아래 순서로 진행하고, 언제든 되돌릴 수 있다.
--    not_started(안내 전) → notified(안내 완료) → applied(신청 접수)
--    → contract_submitted(계약서 제출) → completed(재계약 완료) | declined(재계약 안 함)
-- 2) renewal_messages — 연도·채널(email/kakao)별 안내 문구. {시설명}은 복사할 때 시설 이름으로 바뀐다.
--
-- 개인정보: 이름·연락처·주소·계좌 칸이 없다. 시설 단위의 진행 상황과 메모만 둔다.
-- RLS: 직원(is_staff)은 읽기, 쓰기는 관리자(can_write)만.
-- 새 테이블만 추가하는 변경이라 기존 데이터에 영향이 없고, 여러 번 실행해도 안전하다.
-- =========================================================================

create table if not exists facility_renewals (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references facilities (id) on delete cascade,
  renewal_year integer not null check (renewal_year between 2026 and 2100),
  status text not null default 'not_started'
    check (status in ('not_started', 'notified', 'applied', 'contract_submitted', 'completed', 'declined')),
  notified_on date,
  notified_via text check (notified_via in ('email', 'kakao', 'phone', 'other')),
  applied_on date,
  contract_submitted_on date,
  new_term_start date,
  new_term_end date,
  memo text,
  updated_by uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (facility_id, renewal_year)
);

create index if not exists facility_renewals_year_status_idx on facility_renewals (renewal_year, status);

alter table facility_renewals enable row level security;

drop policy if exists facility_renewals_select on facility_renewals;
create policy facility_renewals_select on facility_renewals for select using (is_staff());
drop policy if exists facility_renewals_insert on facility_renewals;
create policy facility_renewals_insert on facility_renewals for insert with check (can_write());
drop policy if exists facility_renewals_update on facility_renewals;
create policy facility_renewals_update on facility_renewals for update using (can_write()) with check (can_write());
drop policy if exists facility_renewals_delete on facility_renewals;
create policy facility_renewals_delete on facility_renewals for delete using (can_write());

create table if not exists renewal_messages (
  id uuid primary key default gen_random_uuid(),
  renewal_year integer not null check (renewal_year between 2026 and 2100),
  channel text not null check (channel in ('email', 'kakao')),
  subject text,
  body text not null default '',
  updated_by uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (renewal_year, channel)
);

alter table renewal_messages enable row level security;

drop policy if exists renewal_messages_select on renewal_messages;
create policy renewal_messages_select on renewal_messages for select using (is_staff());
drop policy if exists renewal_messages_insert on renewal_messages;
create policy renewal_messages_insert on renewal_messages for insert with check (can_write());
drop policy if exists renewal_messages_update on renewal_messages;
create policy renewal_messages_update on renewal_messages for update using (can_write()) with check (can_write());
drop policy if exists renewal_messages_delete on renewal_messages;
create policy renewal_messages_delete on renewal_messages for delete using (can_write());

-- 2027년 안내문 첫 문구(허브 "재계약 관리" 화면에서 언제든 고칠 수 있다).
-- {시설명}·{재계약 신청 링크}·{기존 계약 만료일}은 복사할 때 자동으로 바뀌고,
-- {기한}과 {담당자 이름·연락처}는 보내기 전에 직접 채운다.
insert into renewal_messages (renewal_year, channel, subject, body) values
(2027, 'email', '[JOOLA Korea] 2027년 브랜드 파트너 후원 방식 변경 및 재계약 안내',
$msg$안녕하세요, {시설명} 대표님.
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
{담당자 이름·연락처}$msg$),
(2027, 'kakao', null,
$msg$안녕하세요, {시설명} 대표님. JOOLA Korea입니다.
2027년부터 브랜드 파트너 조건이 바뀝니다(1년 계약, 크레딧 대신 코트 등급별 데모 패들 후원). 변경된 조건에 동의하시면 아래 링크에서 신청서를 작성해 주세요. {기한}까지 부탁드립니다.
{재계약 신청 링크}
자세한 내용은 이메일로도 보내 드렸습니다. 감사합니다.$msg$)
on conflict (renewal_year, channel) do nothing;

-- ---------------------------------------------------------------------
-- 되돌리기(필요할 때만 직접 실행. 입력한 재계약 기록과 안내문이 모두 지워진다)
-- ---------------------------------------------------------------------
-- drop table if exists renewal_messages;
-- drop table if exists facility_renewals;
