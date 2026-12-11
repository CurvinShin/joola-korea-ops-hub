-- =========================================================================
-- 0096: 패들 지급 이력 (누가 · 어떤 패들을 · 언제 받았는지)
--
-- 배경: 패들을 보낼 때마다 만들던 발송 엑셀을 허브에 올리면 "받는 곳별 지급 이력"이 남게 한다.
--
-- 개인정보 원칙(중요):
--   · 엑셀은 브라우저 안에서만 읽는다. 서버로는 "품목 이름·수량"만 올라가고,
--     수취인 이름·연락처·주소가 들어 있는 열은 서버로 보내지도, 저장하지도 않는다.
--   · 원본 엑셀 파일과 파일 이름도 저장하지 않는다(파일 이름에 사람 이름이 들어 있는 경우가 있다).
--   · 받는 곳은 직접 고른 시설 또는 직접 적은 단체명(업무상 호칭)만 둔다.
--
-- paddle_gift_batches : 한 번의 발송(날짜 + 받는 곳)
-- paddle_gift_items   : 그 발송에 들어 있던 품목과 수량
-- fingerprint         : (받는 곳 + 날짜 + 품목·수량)의 지문. 같은 내용이 두 번 올라가는 것을 막는다.
--
-- RLS: 직원(is_staff)은 읽기, 쓰기는 관리자(can_write)만. 새 테이블만 추가하므로 안전하다.
-- =========================================================================

create table if not exists paddle_gift_batches (
  id uuid primary key default gen_random_uuid(),
  shipped_on date not null,
  recipient_name text not null,
  facility_id uuid references facilities (id) on delete set null,
  purpose text not null default 'other'
    check (purpose in ('opening', 'demo', 'replacement', 'event', 'other')),
  notes text,
  fingerprint text not null unique,
  item_count integer not null default 0,
  total_qty integer not null default 0,
  created_by uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists paddle_gift_batches_shipped_on_idx on paddle_gift_batches (shipped_on desc);
create index if not exists paddle_gift_batches_facility_idx on paddle_gift_batches (facility_id);

create table if not exists paddle_gift_items (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references paddle_gift_batches (id) on delete cascade,
  line_no integer not null,
  sku text,
  product_name text not null,
  qty integer not null check (qty > 0),
  created_at timestamptz not null default now()
);

create index if not exists paddle_gift_items_batch_idx on paddle_gift_items (batch_id, line_no);
create index if not exists paddle_gift_items_sku_idx on paddle_gift_items (sku);

alter table paddle_gift_batches enable row level security;
alter table paddle_gift_items enable row level security;

drop policy if exists paddle_gift_batches_select on paddle_gift_batches;
create policy paddle_gift_batches_select on paddle_gift_batches for select using (is_staff());
drop policy if exists paddle_gift_batches_insert on paddle_gift_batches;
create policy paddle_gift_batches_insert on paddle_gift_batches for insert with check (can_write());
drop policy if exists paddle_gift_batches_update on paddle_gift_batches;
create policy paddle_gift_batches_update on paddle_gift_batches for update using (can_write()) with check (can_write());
drop policy if exists paddle_gift_batches_delete on paddle_gift_batches;
create policy paddle_gift_batches_delete on paddle_gift_batches for delete using (can_write());

drop policy if exists paddle_gift_items_select on paddle_gift_items;
create policy paddle_gift_items_select on paddle_gift_items for select using (is_staff());
drop policy if exists paddle_gift_items_insert on paddle_gift_items;
create policy paddle_gift_items_insert on paddle_gift_items for insert with check (can_write());
drop policy if exists paddle_gift_items_update on paddle_gift_items;
create policy paddle_gift_items_update on paddle_gift_items for update using (can_write()) with check (can_write());
drop policy if exists paddle_gift_items_delete on paddle_gift_items;
create policy paddle_gift_items_delete on paddle_gift_items for delete using (can_write());

-- ---------------------------------------------------------------------
-- 되돌리기(필요할 때만 직접 실행. 올려 둔 지급 이력이 모두 지워진다)
-- ---------------------------------------------------------------------
-- drop table if exists paddle_gift_items;
-- drop table if exists paddle_gift_batches;
