import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { deletePaddleGiftBatch } from "@/lib/actions/paddle-history";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Table, Thead, Tr, Th, Td } from "@/components/ui/Table";
import { PaddleUploadForm, PURPOSE_LABELS } from "@/components/paddle/PaddleUploadForm";

export const dynamic = "force-dynamic";

type Item = { id: string; line_no: number; sku: string | null; product_name: string; qty: number };
type Batch = {
  id: string;
  shipped_on: string;
  recipient_name: string;
  facility_id: string | null;
  purpose: string;
  notes: string | null;
  item_count: number;
  total_qty: number;
  paddle_gift_items: Item[];
};

export default async function PaddleHistoryPage({ searchParams }: { searchParams: { q?: string } }) {
  const supabase = createClient();
  const [{ data: batchesRaw, error }, { data: facilitiesRaw }] = await Promise.all([
    supabase
      .from("paddle_gift_batches")
      .select("id, shipped_on, recipient_name, facility_id, purpose, notes, item_count, total_qty, paddle_gift_items(id, line_no, sku, product_name, qty)")
      .order("shipped_on", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.from("facilities").select("id, name").order("name"),
  ]);

  const all = ((batchesRaw ?? []) as unknown as Batch[]).map((b) => ({
    ...b,
    paddle_gift_items: [...(b.paddle_gift_items ?? [])].sort((x, y) => x.line_no - y.line_no),
  }));
  const facilities = (facilitiesRaw ?? []) as { id: string; name: string }[];

  const q = (searchParams.q ?? "").trim().toLowerCase();
  const rows = q
    ? all.filter(
        (b) =>
          b.recipient_name.toLowerCase().includes(q) || b.paddle_gift_items.some((i) => i.product_name.toLowerCase().includes(q))
      )
    : all;

  const month = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 7);
  const qtyOf = (xs: Batch[]) => xs.reduce((s, b) => s + b.total_qty, 0);

  // 받는 곳별 누적
  const byRecipient = new Map<string, { times: number; qty: number; last: string }>();
  for (const b of all) {
    const cur = byRecipient.get(b.recipient_name) ?? { times: 0, qty: 0, last: "" };
    cur.times += 1;
    cur.qty += b.total_qty;
    if (b.shipped_on > cur.last) cur.last = b.shipped_on;
    byRecipient.set(b.recipient_name, cur);
  }
  const recipients = Array.from(byRecipient.entries()).sort((a, b) => b[1].last.localeCompare(a[1].last));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">패들 지급 이력</h1>
        <p className="text-sm text-slate-500">
          패들을 보낼 때 만든 발송 엑셀을 올리면 ‘누가 · 어떤 패들을 · 언제 받았는지’가 남습니다. 받는 곳별로 누적해서 볼 수 있습니다.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent>
            <p className="text-xs text-slate-500">누적 발송</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{all.length}회</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-xs text-slate-500">누적 수량</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{qtyOf(all)}개</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-xs text-slate-500">이번 달 수량</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{qtyOf(all.filter((b) => b.shipped_on.startsWith(month)))}개</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-xs text-slate-500">받은 곳</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{byRecipient.size}곳</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>발송 엑셀 올리기</CardTitle>
          <Badge tone="slate">관리자만 저장</Badge>
        </CardHeader>
        <CardContent>
          <PaddleUploadForm facilities={facilities} />
        </CardContent>
      </Card>

      {recipients.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>받는 곳별 누적</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <Thead>
                <Tr>
                  <Th>받는 곳</Th>
                  <Th>발송 횟수</Th>
                  <Th>누적 수량</Th>
                  <Th>마지막 발송일</Th>
                  <Th></Th>
                </Tr>
              </Thead>
              <tbody>
                {recipients.map(([name, v]) => (
                  <Tr key={name}>
                    <Td className="font-medium text-slate-900">{name}</Td>
                    <Td>{v.times}회</Td>
                    <Td>{v.qty}개</Td>
                    <Td>{v.last}</Td>
                    <Td className="text-right">
                      <Link href={`/paddle-history?q=${encodeURIComponent(name)}`} className="text-brand-600 hover:underline">
                        이력 보기
                      </Link>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>발송 기록 {rows.length}건</CardTitle>
          <form action="/paddle-history" method="get" className="flex items-center gap-2">
            <input
              name="q"
              defaultValue={searchParams.q ?? ""}
              placeholder="받는 곳 · 패들 이름 검색"
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <button className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50">검색</button>
            {q && (
              <Link href="/paddle-history" className="text-xs text-slate-500 hover:underline">
                전체 보기
              </Link>
            )}
          </form>
        </CardHeader>
        <CardContent className="p-0">
          {error && <p className="p-5 text-sm text-red-600">{error.message}</p>}
          {rows.length > 0 ? (
            <ul className="divide-y divide-slate-100">
              {rows.map((b) => (
                <li key={b.id} className="px-5 py-3">
                  <details>
                    <summary className="flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                      <span className="w-24 text-slate-500">{b.shipped_on}</span>
                      <span className="font-medium text-slate-900">{b.recipient_name}</span>
                      <Badge tone="slate">{PURPOSE_LABELS[b.purpose] ?? b.purpose}</Badge>
                      <span className="text-slate-600">
                        {b.item_count}개 품목 · 총 {b.total_qty}개
                      </span>
                    </summary>
                    <div className="mt-3 space-y-2 pl-1">
                      <table className="w-full max-w-xl text-sm">
                        <tbody>
                          {b.paddle_gift_items.map((i) => (
                            <tr key={i.id} className="border-b border-slate-50">
                              <td className="py-1 pr-3 text-slate-800">{i.product_name}</td>
                              <td className="py-1 text-right text-slate-600">{i.qty}개</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {b.notes && <p className="text-xs text-slate-500">메모: {b.notes}</p>}
                      <form action={deletePaddleGiftBatch.bind(null, b.id)}>
                        <ConfirmButton
                          variant="ghost"
                          size="sm"
                          message={`${b.shipped_on} ${b.recipient_name} 발송 기록을 삭제할까요?\n잘못 올린 기록을 지우는 용도이며, 지우면 이 기록의 품목도 함께 사라집니다. (같은 엑셀을 다시 올릴 수 있습니다)`}
                        >
                          이 기록 삭제
                        </ConfirmButton>
                      </form>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-8 text-center text-sm text-slate-400">기록이 없습니다.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
