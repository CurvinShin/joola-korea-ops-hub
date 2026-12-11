import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { saveRenewal, stepRenewal, saveRenewalMessage, markRenewalNotified } from "@/lib/actions/renewals";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea } from "@/components/ui/Input";
import { Table, Thead, Tr, Th, Td } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import { CopyField } from "@/components/renewals/CopyField";
import {
  NOTIFY_CHANNEL_LABEL,
  RENEWAL_STATUSES,
  contractExpiry,
  daysUntil,
  isRenewalStatus,
  personalizeMessage,
  renewalDeadline,
  renewalStatusLabel,
  renewalStatusTone,
  stepStatus,
  unfilledPlaceholders,
  type RenewalStatus,
} from "@/lib/partner/renewal";
import { buildRenewLink } from "@/lib/partner/reply-templates";

export const dynamic = "force-dynamic";

type FacilityRow = { id: string; name: string; partnership_status: string; contract_signed_on: string | null };
type RenewalRow = {
  facility_id: string;
  status: string;
  notified_on: string | null;
  notified_via: string | null;
  applied_on: string | null;
  contract_submitted_on: string | null;
  new_term_start: string | null;
  new_term_end: string | null;
  memo: string | null;
};
type MessageRow = { channel: "email" | "kakao"; subject: string | null; body: string };

const todayKst = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

export default async function RenewalsPage({
  searchParams,
}: {
  searchParams: { year?: string; edit?: string; send?: string };
}) {
  const year = Number(searchParams.year) >= 2026 && Number(searchParams.year) <= 2100 ? Number(searchParams.year) : 2027;
  const supabase = createClient();
  // 안내문의 {재계약 신청 링크}를 자동으로 채운다(초대 코드는 서버에서만 읽는다).
  const renewLink = buildRenewLink(process.env.PARTNER_RENEW_INVITE_TOKEN, process.env.PARTNER_APPLY_INVITE_TOKEN);

  const [{ data: facilitiesRaw }, { data: renewalsRaw }, { data: messagesRaw }, { data: filesRaw }] = await Promise.all([
    supabase.from("facilities").select("id, name, partnership_status, contract_signed_on").order("name"),
    supabase.from("facility_renewals").select("*").eq("renewal_year", year),
    supabase.from("renewal_messages").select("channel, subject, body").eq("renewal_year", year),
    supabase.from("facility_contract_files").select("facility_id"),
  ]);

  const renewals = new Map(((renewalsRaw ?? []) as RenewalRow[]).map((r) => [r.facility_id, r]));
  const messages = new Map(((messagesRaw ?? []) as MessageRow[]).map((m) => [m.channel, m]));
  const fileCount = new Map<string, number>();
  for (const f of (filesRaw ?? []) as { facility_id: string }[]) fileCount.set(f.facility_id, (fileCount.get(f.facility_id) ?? 0) + 1);

  // 대상: 현재 활성 파트너 + 이미 이 연도 재계약 기록이 있는 시설
  const targets = ((facilitiesRaw ?? []) as FacilityRow[])
    .filter((f) => f.partnership_status === "active" || renewals.has(f.id))
    .map((f) => {
      const expiry = contractExpiry(f.contract_signed_on);
      return { ...f, expiry, deadline: renewalDeadline(expiry) };
    })
    .sort((a, b) => (a.expiry ?? "9999").localeCompare(b.expiry ?? "9999") || a.name.localeCompare(b.name, "ko"));

  const statusOf = (id: string): RenewalStatus => {
    const s = renewals.get(id)?.status;
    return isRenewalStatus(s) ? s : "not_started";
  };
  const counts = Object.fromEntries(RENEWAL_STATUSES.map((s) => [s, 0])) as Record<RenewalStatus, number>;
  for (const t of targets) counts[statusOf(t.id)] += 1;

  const today = todayKst();
  const editTarget = searchParams.edit ? targets.find((t) => t.id === searchParams.edit) : undefined;
  const sendTarget = searchParams.send ? targets.find((t) => t.id === searchParams.send) : undefined;
  const email = messages.get("email");
  const kakao = messages.get("kakao");
  const here = `/renewals?year=${year}`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{year}년 브랜드 파트너 재계약</h1>
          <p className="text-sm text-slate-500">
            계약은 서명일부터 1년이고 자동 갱신되지 않습니다. 만료 30일 전까지 신청을 받습니다. 안내를 보냈는지, 신청과 계약서가 들어왔는지를 여기서 관리합니다.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-6">
        {RENEWAL_STATUSES.map((s) => (
          <Card key={s}>
            <CardContent>
              <p className="text-xs text-slate-500">{renewalStatusLabel[s]}</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{counts[s]}곳</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>재계약 신청 페이지 링크</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {renewLink ? (
            <CopyField label="시설에 보내는 링크 (로그인 없이 열립니다)" text={renewLink} />
          ) : (
            <p className="text-sm text-red-600">
              초대 코드(PARTNER_APPLY_INVITE_TOKEN)가 설정되어 있지 않아 링크를 만들 수 없습니다.
            </p>
          )}
          <p className="text-xs text-slate-500">
            시설이 작성해 제출하면 ‘브랜드 파트너 신청’ 메뉴에 ‘재계약’ 표시로 들어옵니다. 거기서 등급을 확인해 승인하면
            재계약서가 열리고, 서명이 끝나면 이 표가 자동으로 ‘완료’로 바뀝니다. 아래 ‘안내문 보내기’의 문구에는 이 링크가
            자동으로 들어갑니다.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>시설별 진행 상황 ({targets.length}곳)</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {targets.length > 0 ? (
            <Table>
              <Thead>
                <Tr>
                  <Th>시설</Th>
                  <Th>계약 만료 예정</Th>
                  <Th>신청 마감</Th>
                  <Th>상태</Th>
                  <Th>안내</Th>
                  <Th>계약서 PDF</Th>
                  <Th></Th>
                </Tr>
              </Thead>
              <tbody>
                {targets.map((t) => {
                  const r = renewals.get(t.id);
                  const status = statusOf(t.id);
                  const left = daysUntil(t.deadline, today);
                  const open = status === "not_started" || status === "notified";
                  const prev = stepStatus(status, "prev");
                  const next = stepStatus(status, "next");
                  return (
                    <Tr key={t.id}>
                      <Td className="font-medium text-slate-900">
                        <Link href={`/facilities/${t.id}`} className="hover:underline">
                          {t.name}
                        </Link>
                      </Td>
                      <Td>{t.expiry ?? <span className="text-slate-400">서명일 없음</span>}</Td>
                      <Td>
                        {t.deadline ? (
                          <span className="flex items-center gap-2">
                            {t.deadline}
                            {open && left != null && left < 0 && <Badge tone="red">마감 지남</Badge>}
                            {open && left != null && left >= 0 && left <= 30 && <Badge tone="amber">D-{left}</Badge>}
                          </span>
                        ) : (
                          "—"
                        )}
                      </Td>
                      <Td>
                        <Badge tone={renewalStatusTone[status]}>{renewalStatusLabel[status]}</Badge>
                      </Td>
                      <Td className="text-xs text-slate-600">
                        {r?.notified_on ? `${r.notified_on}${r.notified_via ? ` · ${NOTIFY_CHANNEL_LABEL[r.notified_via] ?? ""}` : ""}` : "—"}
                      </Td>
                      <Td>{fileCount.get(t.id) ? `${fileCount.get(t.id)}개` : "—"}</Td>
                      <Td className="text-right">
                        <div className="flex flex-wrap justify-end gap-3 text-sm">
                          {status === "not_started" || status === "notified" ? (
                            <Link href={`${here}&send=${t.id}`} className="text-brand-600 hover:underline">
                              안내문
                            </Link>
                          ) : null}
                          {prev && (
                            <form action={stepRenewal.bind(null, t.id, year, "prev")}>
                              <button className="text-amber-700 hover:underline">← {renewalStatusLabel[prev]}</button>
                            </form>
                          )}
                          {next && (
                            <form action={stepRenewal.bind(null, t.id, year, "next")}>
                              <button className="text-emerald-700 hover:underline">{renewalStatusLabel[next]} →</button>
                            </form>
                          )}
                          <Link href={`${here}&edit=${t.id}`} className="text-brand-600 hover:underline">
                            수정
                          </Link>
                        </div>
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
          ) : (
            <p className="p-8 text-center text-sm text-slate-400">대상 시설이 없습니다. 시설 화면에서 파트너십 상태를 ‘활성’으로 두었는지 확인해 주세요.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{year}년 재계약 안내문</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-slate-500">
            허브는 메일과 메시지를 자동으로 보내지 않습니다. 여기서 문구를 고쳐 저장해 두고, 시설별 ‘안내문’ 창에서 복사해 직접 보내세요.
            {"{시설명}"}은 복사할 때 시설 이름으로 바뀌고, {"{재계약 신청 링크}"}와 {"{담당자 이름·연락처}"}는 보내기 전에 직접 채워 주세요.
          </p>
          <details className="rounded-lg border border-slate-200 p-3" open={!email}>
            <summary className="cursor-pointer text-sm font-medium text-slate-800">이메일 문구</summary>
            <form action={saveRenewalMessage.bind(null, year, "email")} className="mt-3 space-y-3">
              <div>
                <Label htmlFor="email_subject">제목</Label>
                <Input id="email_subject" name="subject" defaultValue={email?.subject ?? ""} />
              </div>
              <div>
                <Label htmlFor="email_body">본문</Label>
                <Textarea id="email_body" name="body" rows={16} required defaultValue={email?.body ?? ""} />
              </div>
              <Button type="submit" size="sm">
                이메일 문구 저장
              </Button>
            </form>
          </details>
          <details className="rounded-lg border border-slate-200 p-3" open={!kakao}>
            <summary className="cursor-pointer text-sm font-medium text-slate-800">카카오톡·문자 문구</summary>
            <form action={saveRenewalMessage.bind(null, year, "kakao")} className="mt-3 space-y-3">
              <div>
                <Label htmlFor="kakao_body">본문</Label>
                <Textarea id="kakao_body" name="body" rows={6} required defaultValue={kakao?.body ?? ""} />
              </div>
              <Button type="submit" size="sm">
                메시지 문구 저장
              </Button>
            </form>
          </details>
        </CardContent>
      </Card>

      {editTarget && (
        <Modal title={`${editTarget.name} — ${year}년 재계약 기록`} closeHref={here}>
          <form action={saveRenewal.bind(null, editTarget.id, year)} className="space-y-4">
            <div>
              <Label htmlFor="status">상태 (잘못 눌렀으면 여기서 원래 상태로 되돌리세요)</Label>
              <Select id="status" name="status" defaultValue={statusOf(editTarget.id)}>
                {RENEWAL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {renewalStatusLabel[s]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="notified_on">안내한 날</Label>
                <Input id="notified_on" name="notified_on" type="date" defaultValue={renewals.get(editTarget.id)?.notified_on ?? ""} />
              </div>
              <div>
                <Label htmlFor="notified_via">안내 방법</Label>
                <Select id="notified_via" name="notified_via" defaultValue={renewals.get(editTarget.id)?.notified_via ?? ""}>
                  <option value="">선택 안 함</option>
                  {Object.entries(NOTIFY_CHANNEL_LABEL).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="applied_on">신청 받은 날</Label>
                <Input id="applied_on" name="applied_on" type="date" defaultValue={renewals.get(editTarget.id)?.applied_on ?? ""} />
              </div>
              <div>
                <Label htmlFor="contract_submitted_on">계약서 받은 날</Label>
                <Input
                  id="contract_submitted_on"
                  name="contract_submitted_on"
                  type="date"
                  defaultValue={renewals.get(editTarget.id)?.contract_submitted_on ?? ""}
                />
              </div>
              <div>
                <Label htmlFor="new_term_start">새 계약 시작일</Label>
                <Input id="new_term_start" name="new_term_start" type="date" defaultValue={renewals.get(editTarget.id)?.new_term_start ?? ""} />
              </div>
              <div>
                <Label htmlFor="new_term_end">새 계약 종료일</Label>
                <Input id="new_term_end" name="new_term_end" type="date" defaultValue={renewals.get(editTarget.id)?.new_term_end ?? ""} />
              </div>
            </div>
            <div>
              <Label htmlFor="memo">메모 (이름·연락처·주소는 적지 않기)</Label>
              <Textarea id="memo" name="memo" rows={3} defaultValue={renewals.get(editTarget.id)?.memo ?? ""} />
            </div>
            <p className="text-xs text-slate-500">
              서명된 새 계약서 PDF는{" "}
              <Link href={`/facilities/${editTarget.id}`} className="text-brand-700 hover:underline">
                시설 상세 화면의 ‘계약서 PDF’
              </Link>
              에 올려 주세요.
            </p>
            <div className="flex justify-end gap-2">
              <Link href={here} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                취소
              </Link>
              <Button type="submit">저장</Button>
            </div>
          </form>
        </Modal>
      )}

      {sendTarget && (
        <Modal title={`${sendTarget.name} — 안내문 보내기`} closeHref={here} wide>
          {!email && !kakao ? (
            <p className="text-sm text-slate-500">아직 저장된 안내문이 없습니다. 아래 ‘재계약 안내문’에서 먼저 저장해 주세요.</p>
          ) : (
            <div className="space-y-4">
              {email &&
                (() => {
                  const body = personalizeMessage(email.body, sendTarget.name, {
                    "{재계약 신청 링크}": renewLink,
                    "{기존 계약 만료일}": sendTarget.expiry,
                  });
                  const left = unfilledPlaceholders(body);
                  return (
                    <>
                      {left.length > 0 && (
                        <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                          보내기 전에 직접 채울 자리가 있습니다: {left.join(", ")}
                        </p>
                      )}
                      <CopyField label="이메일 제목" text={email.subject ?? ""} />
                      <CopyField label="이메일 본문" text={body} rows={14} />
                    </>
                  );
                })()}
              {kakao && <CopyField label="카카오톡·문자" text={personalizeMessage(kakao.body, sendTarget.name, { "{재계약 신청 링크}": renewLink })} rows={6} />}
              <div className="border-t border-slate-100 pt-4">
                <p className="mb-2 text-xs text-slate-500">
                  직접 보낸 뒤에 눌러 주세요. 안내 완료로 표시하고 오늘 날짜를 남깁니다. 잘못 눌렀으면 목록의 ‘← 안내 전’으로 되돌릴 수 있습니다.
                </p>
                <div className="flex flex-wrap gap-2">
                  <form action={markRenewalNotified.bind(null, sendTarget.id, year, "email")}>
                    <Button type="submit" size="sm">
                      이메일로 보냈어요
                    </Button>
                  </form>
                  <form action={markRenewalNotified.bind(null, sendTarget.id, year, "kakao")}>
                    <Button type="submit" size="sm" variant="secondary">
                      카톡·문자로 보냈어요
                    </Button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
