"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { importPaddleGift } from "@/lib/actions/paddle-history";
import { extractItems, guessColumns, type ColumnGuess, type ExtractResult } from "@/lib/paddle/parse-sheet";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select } from "@/components/ui/Input";

export const PURPOSE_LABELS: Record<string, string> = {
  opening: "오픈 기념",
  demo: "데모",
  replacement: "교체·보충",
  event: "행사",
  other: "기타",
};

const MAX_FILE_BYTES = 5 * 1024 * 1024;

type Loaded = { matrix: unknown[][]; guess: ColumnGuess };

/**
 * 패들 발송 엑셀을 올려 지급 이력으로 저장한다.
 * 엑셀은 이 브라우저 안에서만 읽는다. 서버로는 고른 두 열(품목·수량)만 간다.
 */
export function PaddleUploadForm({ facilities }: { facilities: { id: string; name: string }[] }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [productCol, setProductCol] = useState(-1);
  const [qtyCol, setQtyCol] = useState(-1);
  const [facilityId, setFacilityId] = useState("");
  const [recipient, setRecipient] = useState("");
  const [shippedOn, setShippedOn] = useState(() => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10));
  const [purpose, setPurpose] = useState("other");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const result: ExtractResult | null =
    loaded && productCol >= 0 && qtyCol >= 0 ? extractItems(loaded.matrix, loaded.guess.headerRow, productCol, qtyCol) : null;

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setMessage(null);
    setLoaded(null);
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) return setMessage({ ok: false, text: "파일이 너무 큽니다(5MB 이하)." });
    try {
      const XLSX = await import("xlsx");
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
      // 머리글(상품명·수량)이 보이는 첫 시트를 고른다. 없으면 첫 시트.
      let chosen: Loaded | null = null;
      for (const name of wb.SheetNames) {
        const matrix = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], { header: 1, defval: "", blankrows: false });
        const guess = guessColumns(matrix);
        if (!chosen) chosen = { matrix, guess };
        if (guess.productCol >= 0 && guess.qtyCol >= 0) {
          chosen = { matrix, guess };
          break;
        }
      }
      if (!chosen || chosen.matrix.length === 0) return setMessage({ ok: false, text: "엑셀에서 읽을 내용이 없습니다." });
      setLoaded(chosen);
      setProductCol(chosen.guess.productCol);
      setQtyCol(chosen.guess.qtyCol);
    } catch {
      setMessage({
        ok: false,
        text: "파일을 읽지 못했습니다. 비밀번호가 걸려 있다면 해제한 뒤 올려 주세요. (.xlsx, .xls, .csv만 가능)",
      });
    }
  }

  function reset() {
    setLoaded(null);
    setProductCol(-1);
    setQtyCol(-1);
    setNotes("");
    if (fileRef.current) fileRef.current.value = "";
  }

  function submit() {
    if (!result || result.items.length === 0) return;
    setMessage(null);
    startTransition(async () => {
      const res = await importPaddleGift({
        shipped_on: shippedOn,
        facility_id: facilityId || null,
        recipient_name: facilityId ? "" : recipient,
        purpose,
        notes,
        items: result.items.map((i) => ({ product_name: i.product_name, qty: i.qty })),
      });
      setMessage({ ok: res.ok, text: res.message });
      if (res.ok) {
        reset();
        router.refresh();
      }
    });
  }

  const headers = loaded?.guess.headers ?? [];
  const colLabel = (i: number) => `${i + 1}번째 열${headers[i] ? ` — ${headers[i].slice(0, 20)}` : ""}`;
  const canSubmit = !!result && result.items.length > 0 && (facilityId || recipient.trim()) && !pending;

  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
        엑셀은 이 컴퓨터의 브라우저 안에서만 읽습니다. 서버에는 <b>품목 이름과 수량</b>만 올라가고, 수취인 이름·연락처·주소 열은 보내지도 저장하지도 않습니다.
        엑셀 파일 자체와 파일 이름도 저장하지 않습니다.
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div>
          <Label htmlFor="pg_date">발송일</Label>
          <Input id="pg_date" type="date" value={shippedOn} onChange={(e) => setShippedOn(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="pg_facility">받는 곳 (시설)</Label>
          <Select id="pg_facility" value={facilityId} onChange={(e) => setFacilityId(e.target.value)}>
            <option value="">시설이 아님 (직접 입력)</option>
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="pg_recipient">받는 곳 직접 입력 (단체명)</Label>
          <Input
            id="pg_recipient"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            disabled={!!facilityId}
            placeholder="개인 이름은 적지 않기"
          />
        </div>
        <div>
          <Label htmlFor="pg_purpose">목적</Label>
          <Select id="pg_purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
            {Object.entries(PURPOSE_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="pg_notes">메모 (선택, 이름·연락처·주소는 적지 않기)</Label>
        <Input id="pg_notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={onPick} />
        <Button type="button" variant="secondary" size="sm" onClick={() => fileRef.current?.click()} disabled={pending}>
          발송 엑셀 고르기
        </Button>
        <span className="text-xs text-slate-400">.xlsx · .xls · .csv, 5MB 이하</span>
      </div>

      {loaded && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="pg_pcol">품목(상품명) 열</Label>
              <Select id="pg_pcol" value={productCol} onChange={(e) => setProductCol(Number(e.target.value))}>
                <option value={-1}>열을 골라주세요</option>
                {headers.map((_, i) => (
                  <option key={i} value={i}>
                    {colLabel(i)}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="pg_qcol">수량 열</Label>
              <Select id="pg_qcol" value={qtyCol} onChange={(e) => setQtyCol(Number(e.target.value))}>
                <option value={-1}>열을 골라주세요</option>
                {headers.map((_, i) => (
                  <option key={i} value={i}>
                    {colLabel(i)}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <p className="text-xs text-slate-500">열 이름에 주소·연락처·이름이 보이면 고르지 마세요. 고른 두 열 외에는 읽지 않습니다.</p>

          {result && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-800">
                미리보기: {result.items.length}개 품목, 총 {result.items.reduce((s, i) => s + i.qty, 0)}개
              </p>
              {result.items.length > 0 && (
                <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-200">
                  <table className="w-full text-sm">
                    <tbody>
                      {result.items.map((i) => (
                        <tr key={i.product_name} className="border-b border-slate-100 last:border-0">
                          <td className="px-3 py-1.5 text-slate-800">{i.product_name}</td>
                          <td className="px-3 py-1.5 text-right text-slate-600">{i.qty}개</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {result.skipped.length > 0 && (
                <p className="text-xs text-amber-700">
                  읽지 못한 줄 {result.skipped.length}개: {result.skipped.slice(0, 5).map((s) => `${s.row}번째 줄(${s.reason})`).join(", ")}
                  {result.skipped.length > 5 ? " …" : ""}
                </p>
              )}
              {result.truncated && <p className="text-xs text-amber-700">품목이 너무 많아 일부만 읽었습니다. 엑셀을 나눠서 올려 주세요.</p>}
            </div>
          )}

          <div className="flex gap-2">
            <Button type="button" onClick={submit} disabled={!canSubmit}>
              {pending ? "저장 중…" : "지급 이력으로 저장"}
            </Button>
            <Button type="button" variant="ghost" onClick={reset} disabled={pending}>
              취소
            </Button>
          </div>
        </div>
      )}

      {message && <p className={message.ok ? "text-sm text-green-700" : "text-sm text-red-600"}>{message.text}</p>}
    </div>
  );
}
