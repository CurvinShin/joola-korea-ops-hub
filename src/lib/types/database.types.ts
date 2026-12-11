/**
 * Hand-written types for the tables/views the MVP UI actually queries.
 *
 * This file is a stand-in for the real thing. Once your Supabase project
 * exists, regenerate it from the live schema so it always matches reality:
 *
 *   npx supabase gen types typescript --project-id <your-project-ref> > src/lib/types/database.types.ts
 *
 * See README.md "Keeping types in sync" for details.
 */

export type AppRole = "admin" | "sales" | "marketing" | "ecommerce" | "viewer" | "dealer";
export type DealerStatus = "active" | "pending" | "inactive" | "terminated";
export type DealerClassification = "flagship" | "standard" | "online_only" | "distributor";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type TaskStatus = "open" | "in_progress" | "blocked" | "done";
export type TaskCategory =
  | "dealer"
  | "inventory"
  | "sales"
  | "purchase_order"
  | "event"
  | "facility"
  | "ambassador"
  | "marketing"
  | "general";
export type ShippingStatus = "not_shipped" | "in_transit" | "arrived_port" | "cleared_customs" | "delivered";
export type CustomsStatus = "not_started" | "in_progress" | "cleared" | "held";
export type PartnershipStatus = "prospect" | "in_discussion" | "active" | "ended";
// 브랜드 파트너(시설) 티어 — 계산 규칙은 lib/partner/tier.ts.
export type FacilityTier = "pro" | "edge" | "champion";
export type PartnerApplicationStatus = "pending" | "approved" | "rejected";
// South Korea's 17 first-level administrative divisions (시/도), used to
// place each facility on the region map. English keys map to Korean short
// names in lib/utils/labels.ts (krRegionLabel).
export type KrRegion =
  | "seoul"
  | "incheon"
  | "gyeonggi"
  | "gangwon"
  | "chungbuk"
  | "chungnam"
  | "daejeon"
  | "sejong"
  | "jeonbuk"
  | "jeonnam"
  | "gwangju"
  | "gyeongbuk"
  | "daegu"
  | "gyeongnam"
  | "busan"
  | "ulsan"
  | "jeju";

export type AmbassadorType = "player" | "ambassador" | "influencer" | "junior" | "creator";
export type ContractStatus = "prospect" | "negotiating" | "active" | "expired" | "ended";

export interface Profile {
  id: string;
  full_name: string | null;
  role: AppRole;
  dealer_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Dealer {
  id: string;
  name: string;
  classification: DealerClassification;
  status: DealerStatus;
  contact_name: string | null;
  contact_email: string | null;
  cc_emails: string[];
  contact_phone: string | null;
  region: string | null;
  contract_start: string | null;
  contract_end: string | null;
  discount_rate: number;
  moq_target: number;
  outstanding_issues: string | null;
  notes: string | null;
  address: string | null;
  ship_recipient: string | null;
  payment_terms: string | null;
  kr_code: string | null;
  next_seq: number;
  last_seq_year: string | null;
  ytd_quote_amount: number | null;
  mtd_quote_amount: number | null;
  quote_amount_as_of: string | null;
  // JOOLA HQ APAC 딜러 세그멘테이션 (Category/Sub Category/Sub Detail).
  // 화면상 "구분" 표시는 이 세 필드 기준 — see lib/utils/dealerSegments.ts.
  segment_category: string | null;
  segment_subcategory: string | null;
  segment_detail: string | null;
  created_at: string;
  updated_at: string;
}

export type ProductType = "hardgoods" | "apparel";

export interface Product {
  id: string;
  // 우리(JOOLA Korea) 고유 번호 — 이지어드민 상품명 맨 앞 5~6자리. 화면에서는 "SKU".
  sku: string;
  // 이지어드민(3PL)에 상품을 등록할 때 발생한 코드(5자리 문자열). 화면에서는 "상품코드".
  ezadmin_code: string | null;
  name: string;
  category: string | null;
  image_url: string | null;
  unit_cost: number | null;
  unit_price: number | null;
  product_type: ProductType;
  // Flat dealer supply price that overrides the hardgoods/apparel formula
  // for regular orders (e.g. team socks sold at an agreed flat price).
  // Demo purchases ignore this and always use the 65%-off-MSRP formula.
  fixed_dealer_price: number | null;
  // 이 상품만의 데모구매 할인율(%, 0088). null이면 기본 65%. 예: 단종된 PRO IV는 55.
  demo_discount_percent?: number | null;
  // Some paddles ship with a separate dedicated "demo" SKU from JOOLA
  // instead of relying on the app's own demo-purchase checkbox (e.g. a
  // regular retail SKU + a "(Demo)" SKU at the same MAP price). For those,
  // set this to false on BOTH SKUs so a dealer can't double up: check the
  // demo box on the retail SKU, or check it again on the SKU that's
  // already priced as a demo. Defaults to true for every other product.
  demo_purchase_allowed: boolean;
  discontinued: boolean;
  created_at: string;
  updated_at: string;
}

export interface InventoryStatusRow {
  product_id: string;
  sku: string;
  name: string;
  category: string | null;
  subcategory: string | null;
  image_url: string | null;
  discontinued: boolean;
  current_stock: number;
  reserved_stock: number;
  available_stock: number;
  incoming_qty: number;
  eta: string | null;
  low_stock_threshold: number;
  is_low_stock: boolean;
  product_type: ProductType;
  fixed_dealer_price: number | null;
  demo_purchase_allowed: boolean;
  // Set to a date to pin this product in the "신제품" section at the top of
  // /inventory. Only products whose new_arrival_batch equals the MOST
  // RECENT such date across all products are shown — so the next batch of
  // new products automatically retires the previous one, no manual cleanup.
  new_arrival_batch: string | null;
  // 이지어드민 상품코드 (products.ezadmin_code). 화면 용어는 "상품코드".
  ezadmin_code: string | null;
  // 소비자가(MAP, products.unit_price). inventory_status 뷰에는 없고, /inventory 페이지가
  // products에서 따로 읽어 붙인다 — 35%·30% 딜러가 표시용.
  unit_price?: number | null;
}

// Row shape of the `dealer_catalog` view — what a dealer-portal login is
// allowed to see: list price + available stock, never our unit_cost.
export interface DealerCatalogRow {
  product_id: string;
  sku: string;
  name: string;
  category: string | null;
  subcategory: string | null;
  image_url: string | null;
  unit_price: number | null;
  available_stock: number;
  product_type: ProductType;
  fixed_dealer_price: number | null;
  demo_purchase_allowed: boolean;
  // 이 상품만의 데모구매 할인율(%, 0088). null이면 기본 65%. 0088 적용 전에는 undefined일 수 있다.
  demo_discount_percent?: number | null;
  // 신제품으로 등록된 날짜(0045). 없으면 null — 0045 적용 전에는 undefined일 수 있다.
  new_arrival_batch?: string | null;
}

export interface DealerOrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  is_demo: boolean;
}

export interface EventRow {
  id: string;
  name: string;
  event_date: string;
  location: string | null;
  organizer: string | null;
  budget: number | null;
  expected_participants: number | null;
  actual_participants: number | null;
  onsite_sales: number | null;
  sponsorship_details: string | null;
  notes: string | null;
  post_event_report: string | null;
  actual_cost: number | null;
  result_links: string | null;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  related_dealer_id: string | null;
  related_event_id: string | null;
  related_product_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type DealerOrderType = "regular" | "demo";

export interface DealerOrder {
  id: string;
  dealer_id: string;
  order_date: string;
  status: "draft" | "confirmed" | "shipped" | "delivered" | "cancelled";
  order_type: DealerOrderType;
  synced_to_accounting: boolean;
  total_amount: number;
  stock_deducted: boolean;
  auto_shipping_boxes: number;
  auto_shipping_fee: number;
  manual_shipping_fee: number | null;
  confirmed_total_amount: number | null;
  order_number: string | null;
  // 경리나라 실제 견적서 번호와 맞춰 확정했는지(0079). false면 자동 발급된 임시 번호.
  order_number_confirmed: boolean;
  payment_confirmed_at: string | null;
  payment_confirmed_by: string | null;
  shipped_at: string | null;
  notes: string | null;
  created_at: string;
}

// Row shape used by the admin "딜러 주문" review page — a dealer_orders row
// with its dealer name and line items embedded via Supabase's FK joins.
export interface DealerOrderAdminRow {
  id: string;
  dealer_id: string;
  order_date: string;
  created_at: string;
  status: "draft" | "confirmed" | "shipped" | "delivered" | "cancelled";
  order_type: DealerOrderType;
  synced_to_accounting: boolean;
  total_amount: number;
  auto_shipping_boxes: number;
  auto_shipping_fee: number;
  manual_shipping_fee: number | null;
  confirmed_total_amount: number | null;
  order_number: string | null;
  // 경리나라 실제 견적서 번호와 맞춰 확정했는지(0079). false면 자동 발급된 임시 번호.
  order_number_confirmed: boolean;
  stock_deducted: boolean;
  shipped_at: string | null;
  dealers: {
    name: string;
    address: string | null;
    ship_recipient: string | null;
    payment_terms: string | null;
    contact_phone: string | null;
    contact_email: string | null;
    cc_emails: string[] | null;
  } | null;
  dealer_order_items: {
    product_id: string;
    quantity: number;
    unit_price: number;
    is_demo: boolean;
    products: { name: string; sku: string; category: string | null } | null;
  }[];
}

// A stock item from the periodic 실사 (physical count) snapshot that could
// not be matched to a joola_catalog_prices.json entry (no brand SKU match,
// or no price/type on file) — so it was never turned into a `products` row.
// Surfaced on an admin-only "카탈로그 미매칭 재고" page so gaps can be filled
// in over time without losing track of what's still missing.
export interface CatalogGap {
  id: string;
  source_sku: string | null;
  source_name: string;
  qty: number;
  note: string | null;
  created_at: string;
}

export interface InventorySnapshot {
  id: string;
  filename: string;
  snapshot_at: string;
  uploaded_by: string | null;
  total_rows: number;
  matched_count: number;
  gap_updated_count: number;
  gap_new_count: number;
  created_at: string;
}

// Row shape of `dealer_quotes` — one row per 견적서 PDF (see migration 0014),
// used to show a per-quote breakdown (order no · date · amount · 결제조건)
// underneath the aggregate ytd/mtd_quote_amount numbers on `dealers.*`.
export interface DealerQuote {
  id: string;
  kr_code: string;
  order_no: string;
  quote_date: string;
  amount: number;
  payment_terms: string | null;
  source_file: string;
  created_at: string;
}

export type SalesChannel = "dealer" | "ecommerce" | "event";

// Row shape of `sales_transactions` — currently only used for the monthly
// 스마트스토어 정산(channel="ecommerce") entries on the /영업 page. Dealer
// revenue on that page comes straight from `dealer_quotes` instead (already
// has the real per-quote amounts), so this row shape stays minimal.
export interface SalesTransaction {
  id: string;
  channel: SalesChannel;
  sale_date: string;
  product_id: string | null;
  dealer_id: string | null;
  event_id: string | null;
  amount: number;
  quantity: number | null;
  source: string | null;
  created_at: string;
}

export interface Facility {
  id: string;
  name: string;
  location: string | null;
  address: string | null;
  region: KrRegion | null;
  representative_name: string | null;
  instagram_handle: string | null;
  courts_count: number | null;
  partnership_status: PartnershipStatus;
  tier: FacilityTier | null;
  branding_installed: boolean;
  demo_paddles_provided: boolean;
  product_display: boolean;
  sponsorship_details: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  // 계약서 서명본 보관 기록(0069). 허브 전자서명 상태는 partner_contracts에서 따로 읽는다.
  contract_pdf_kept: boolean;
  contract_signed_on: string | null;
  contract_file_note: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PartnerApplicationAttachment {
  kind: "court_photo" | "business_license" | "sns_capture";
  path: string;
  name: string;
}

// 로그인 없는 브랜드 파트너 신청서(0054). 거절되면 개인정보·첨부는 지워지고
// (pii_purged_at) 시설명·지역·점수·거절 사유만 남는다.
export interface PartnerApplication {
  id: string;
  status: PartnerApplicationStatus;
  facility_name: string;
  region: KrRegion;
  address: string | null;
  business_number: string | null;
  business_type: string | null;
  representative_name: string | null;
  representative_phone: string | null;
  applicant_name: string | null;
  applicant_phone: string | null;
  email: string | null;
  bank_name: string | null;
  account_holder: string | null;
  // AES-256-GCM 암호문(lib/partner/crypto.ts). 화면에는 복호화해서 관리자에게만 보인다.
  account_number_enc: string | null;
  courts_count: number;
  venue_suitable: boolean;
  sales_capability: "wholesale" | "retail" | "none";
  demo_package_intent: boolean;
  answers: Record<string, boolean>;
  sns_id: string | null;
  dupr_id: string | null;
  attachments: PartnerApplicationAttachment[];
  expected_score: number;
  expected_tier: FacilityTier | null;
  potential_tier: FacilityTier | null;
  review_reasons: string[];
  final_tier: FacilityTier | null;
  decision_message: string | null;
  decided_by: string | null;
  decided_at: string | null;
  facility_id: string | null;
  // 0097: 신규 신청('new')과 재계약 신청('renewal')을 구분한다. 재계약은 renewal_year(예: 2027)가 채워진다.
  application_type: "new" | "renewal";
  renewal_year: number | null;
  consent_at: string;
  pii_purged_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Ambassador {
  id: string;
  name: string;
  type: AmbassadorType;
  contract_status: ContractStatus;
  contract_start: string | null;
  contract_end: string | null;
  compensation: string | null;
  equipment_support: string | null;
  kpi: string | null;
  social_media_handle: string | null;
  content_obligations: string | null;
  performance_notes: string | null;
  email: string | null;
  phone: string | null;
  main_paddle: string | null;
  dupr_rating: number | null;
  birth_date: string | null;
  gender: string | null;
  affiliation: string | null;
  shipping_address: string | null;
  created_at: string;
  updated_at: string;
}

export interface PurchaseOrder {
  id: string;
  po_number: string;
  supplier: string;
  order_date: string;
  eta: string | null;
  shipping_status: ShippingStatus;
  customs_status: CustomsStatus;
  received: boolean;
  total_cost: number;
  notes: string | null;
  created_at: string;
}

// 기간 한정 프로모션(예: 블랙프라이데이) — 딜러 등급과 무관한 고정 소비자가
// +할인율을 정해진 기간에만 적용하고, 같은 promo_group을 공유하는 상품들
// 전체에 딜러당 구매 수량 한도를 둘 수 있다. 0035 마이그레이션 참고.
export interface ProductPromotion {
  id: string;
  name: string;
  promo_group: string;
  promo_price: number;
  discount_rate_percent: number;
  max_qty_per_dealer: number | null;
  starts_on: string;
  ends_on: string;
  // 딜러 주문 마감일(0055). null이면 ends_on까지 주문 가능.
  dealer_order_until: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductPromotionItem {
  promotion_id: string;
  product_id: string;
}

export type NoticeTargetMode = "all" | "specific";

// 딜러 포털(/order) 상단 공지사항. 0036 마이그레이션 참고.
export interface SiteNotice {
  id: string;
  title: string;
  body: string;
  target_mode: NoticeTargetMode;
  publish_on: string;
  expires_on: string | null;
  active: boolean;
  promotion_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface NoticeDealerTarget {
  notice_id: string;
  dealer_id: string;
}

export interface NoticeAcknowledgment {
  notice_id: string;
  dealer_id: string;
  acknowledged_at: string;
}

// Note: there is deliberately no `Database` wrapper type here. supabase-js's
// query-builder generics need an exact shape (Row/Insert/Update/Relationships
// for every table) to infer `.from("table").select()` results — a hand-typed
// approximation resolves to `never` and produces confusing errors instead of
// useful ones. The Supabase clients in lib/supabase are untyped for now;
// use the row types above to type your own component props and variables,
// and swap in the real generated Database type (see README "Keeping types in
// sync") once your Supabase project exists.

export type SupportCategory = "partnership" | "event_support" | "influencer" | "athlete" | "other";
export type SupportStatus = "pending" | "shipped";

export interface SupportShipmentRow {
  id: string;
  shipped_on: string;
  category: SupportCategory;
  recipient_name: string;
  event_id: string | null;
  items: string;
  value_krw: number | null;
  status: SupportStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type ClaimKind = "refund" | "exchange" | "claim";
export type ClaimChannel = "dealer" | "smartstore" | "direct" | "other";
export type ClaimStatus = "open" | "waiting" | "done";

export interface RefundClaimRow {
  id: string;
  opened_on: string;
  kind: ClaimKind;
  channel: ClaimChannel;
  counterparty: string;
  dealer_id: string | null;
  product_summary: string | null;
  amount_krw: number | null;
  status: ClaimStatus;
  next_action: string | null;
  resolved_on: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
