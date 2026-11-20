-- =========================================================================
-- 0085: 딜러 장바구니 자동 저장
--
-- 딜러가 /order 에서 담아 둔 장바구니를 서버에 보관한다 — 새로고침하거나 창을
-- 닫거나 다른 기기에서 접속해도 그대로 이어서 담을 수 있게 하기 위함.
--
--  · 로그인 계정(user_id)마다 1개. 품목은 상품 id·수량·데모구매 여부만 저장한다
--    (가격·재고는 저장하지 않는다 — 불러올 때 현재 기준으로 다시 계산).
--  · 본인 행만 읽고 쓸 수 있다(RLS). 주문이 접수되면 앱이 이 행을 지운다.
--  · 다시 실행해도 같은 결과(재실행 안전).
-- =========================================================================

create table if not exists dealer_saved_carts (
  user_id uuid primary key references profiles (id) on delete cascade,
  dealer_id uuid not null references dealers (id) on delete cascade,
  -- [{ "productId": "<uuid>", "quantity": 3, "isDemo": false }, ...]
  items jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table dealer_saved_carts enable row level security;

drop policy if exists dealer_saved_carts_select on dealer_saved_carts;
create policy dealer_saved_carts_select on dealer_saved_carts
  for select using (user_id = auth.uid());

drop policy if exists dealer_saved_carts_insert on dealer_saved_carts;
create policy dealer_saved_carts_insert on dealer_saved_carts
  for insert with check (user_id = auth.uid() and dealer_id = current_dealer_id());

drop policy if exists dealer_saved_carts_update on dealer_saved_carts;
create policy dealer_saved_carts_update on dealer_saved_carts
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid() and dealer_id = current_dealer_id());

drop policy if exists dealer_saved_carts_delete on dealer_saved_carts;
create policy dealer_saved_carts_delete on dealer_saved_carts
  for delete using (user_id = auth.uid());
