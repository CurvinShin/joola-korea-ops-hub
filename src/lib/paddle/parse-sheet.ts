// 패들 발송 엑셀에서 "품목 이름"과 "수량"만 뽑아내는 순수 함수 모음.
// 브라우저에서 돌아간다(파일은 서버로 올라가지 않는다). 수취인·연락처·주소 열은 아예 읽지 않는다.

export const MAX_ITEMS = 300;
export const MAX_QTY = 9999;

const PRODUCT_ALIASES = ["상품명", "품목", "품목명", "모델", "모델명", "제품명", "제품", "상품", "product", "item", "productname", "itemname"];
const QTY_ALIASES = ["수량", "주문수량", "출고수량", "발송수량", "개수", "qty", "quantity"];

const norm = (v: unknown) => String(v ?? "").trim().toLowerCase().replace(/\s+/g, "");

export interface ColumnGuess {
  headerRow: number; // 머리글이 있는 줄(0부터)
  headers: string[];
  productCol: number; // 못 찾으면 -1
  qtyCol: number; // 못 찾으면 -1
}

/** 위쪽 줄들에서 "상품명/수량" 같은 머리글이 있는 줄을 찾는다. 못 찾으면 첫 비어 있지 않은 줄을 머리글로 본다. */
export function guessColumns(matrix: unknown[][], scanRows = 15): ColumnGuess {
  let firstNonEmpty = -1;
  for (let r = 0; r < Math.min(matrix.length, scanRows); r++) {
    const row = matrix[r] ?? [];
    if (firstNonEmpty < 0 && row.some((c) => String(c ?? "").trim() !== "")) firstNonEmpty = r;
    const cells = row.map(norm);
    const productCol = cells.findIndex((c) => PRODUCT_ALIASES.includes(c));
    const qtyCol = cells.findIndex((c) => QTY_ALIASES.includes(c));
    if (productCol >= 0 && qtyCol >= 0) {
      return { headerRow: r, headers: row.map((c) => String(c ?? "").trim()), productCol, qtyCol };
    }
  }
  const r = Math.max(firstNonEmpty, 0);
  return { headerRow: r, headers: (matrix[r] ?? []).map((c) => String(c ?? "").trim()), productCol: -1, qtyCol: -1 };
}

/** 우리 SKU = 상품명 맨 앞 5~6자리 숫자(예: "604672 Pro IV 16mm" → "604672"). 없으면 null. */
export function parseSku(name: string): string | null {
  const m = /^\s*(\d{5,6})(?!\d)/.exec(name);
  return m ? m[1] : null;
}

export interface ParsedItem {
  product_name: string;
  sku: string | null;
  qty: number;
}

export interface ExtractResult {
  items: ParsedItem[];
  /** 읽지 못한 줄(엑셀 줄 번호 기준, 1부터) — 비어 있는 줄은 세지 않는다. */
  skipped: { row: number; reason: string }[];
  truncated: boolean;
}

const TOTAL_ROW = /^(합계|총계|소계|total|sum)/i;

function toQty(v: unknown): number | null {
  if (typeof v === "number") return Number.isInteger(v) ? v : null;
  const s = String(v ?? "").replace(/,/g, "").trim();
  if (!/^\d+$/.test(s)) return null;
  return Number(s);
}

/** 선택한 두 열만 읽는다. 같은 품목 이름은 수량을 합친다. */
export function extractItems(matrix: unknown[][], headerRow: number, productCol: number, qtyCol: number): ExtractResult {
  const merged = new Map<string, ParsedItem>();
  const skipped: ExtractResult["skipped"] = [];
  let truncated = false;

  for (let r = headerRow + 1; r < matrix.length; r++) {
    const row = matrix[r] ?? [];
    const name = String(row[productCol] ?? "").trim().replace(/\s+/g, " ");
    const rawQty = row[qtyCol];
    const qtyEmpty = String(rawQty ?? "").trim() === "";
    if (!name && qtyEmpty) continue; // 빈 줄
    if (TOTAL_ROW.test(name)) continue;
    if (!name) {
      skipped.push({ row: r + 1, reason: "품목 이름이 없습니다" });
      continue;
    }
    const qty = toQty(rawQty);
    if (qty == null || qty < 1) {
      skipped.push({ row: r + 1, reason: "수량이 1 이상의 정수가 아닙니다" });
      continue;
    }
    if (qty > MAX_QTY) {
      skipped.push({ row: r + 1, reason: `수량이 ${MAX_QTY}개를 넘습니다` });
      continue;
    }
    const key = name.toLowerCase();
    const cur = merged.get(key);
    if (cur) {
      cur.qty += qty;
    } else {
      if (merged.size >= MAX_ITEMS) {
        truncated = true;
        continue;
      }
      merged.set(key, { product_name: name.slice(0, 200), sku: parseSku(name), qty });
    }
  }
  return { items: Array.from(merged.values()), skipped, truncated };
}

/** 같은 발송이 두 번 올라가는 것을 막는 지문의 재료(순서와 대소문자는 무시). */
export function fingerprintSource(recipient: string, shippedOn: string, items: { product_name: string; qty: number }[]): string {
  const lines = items.map((i) => `${i.product_name.trim().toLowerCase()}\t${i.qty}`).sort();
  return [recipient.trim().toLowerCase(), shippedOn, ...lines].join("\n");
}
