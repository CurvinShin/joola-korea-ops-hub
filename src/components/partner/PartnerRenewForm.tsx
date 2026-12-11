"use client";

import { useRef, useState, useTransition } from "react";
import { useFormState } from "react-dom";
import Link from "next/link";
import { submitRenewalApplication } from "@/lib/actions/partner-renewals";
import type { SubmitResult } from "@/lib/actions/partner-applications";
import { facilityTierLabel, type TierInput } from "@/lib/partner/tier";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select } from "@/components/ui/Input";
import { krRegionLabel } from "@/lib/utils/labels";
import { Check, Req, Section, TierPreview, readTierInput } from "./PartnerApplyForm";

// 재계약 신청서(로그인 없음). 신규 신청서에서 정산 계좌·증빙 파일·기존 파트너 이력 문항을 뺀 버전이다.
export function PartnerRenewForm({ invite }: { invite: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [tierInput, setTierInput] = useState<TierInput | null>(null);
  const [state, formAction] = useFormState<SubmitResult | null, FormData>(submitRenewalApplication, null);
  const [submitting, startTransition] = useTransition();

  const refresh = () => {
    if (formRef.current) setTierInput(readTierInput(formRef.current));
  };

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  if (state?.ok) {
    return (
      <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-sm text-emerald-900">
        <p className="text-base font-semibold">재계약 신청서가 접수되었습니다.</p>
        <p>
          예상 코트 등급:{" "}
          <span className="font-semibold">{state.expectedTier ? facilityTierLabel[state.expectedTier] : "담당자 검토 필요"}</span> (
          {state.score}점)
        </p>
        <p className="rounded-lg bg-white/70 p-3 text-slate-700">
          제출하신 내용은 JOOLA KOREA가 확인한 뒤 최종 등급을 확정합니다. 확인 결과에 따라 예상 등급과 달라질 수 있습니다.
          승인되면 아래 결과 확인 링크에 재계약서가 열리고, 읽어 보신 뒤 대표자께서 전자서명을 하시면 됩니다.
        </p>
        <div className="space-y-1">
          <p className="font-medium">결과 확인 링크 — 꼭 저장해 두세요</p>
          <p className="text-xs text-emerald-800">이 링크는 다시 보여 드릴 수 없습니다. 북마크하거나 복사해 두세요.</p>
          <Link href={state.statusPath} className="break-all text-brand-700 underline">
            {typeof window !== "undefined" ? `${window.location.origin}${state.statusPath}` : state.statusPath}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} onChange={refresh} className="space-y-5">
      <input type="hidden" name="invite" value={invite} />
      {/* 자동 제출 방지용. 사람에게는 보이지 않는다. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          웹사이트
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <p className="text-xs text-slate-500">
        <span className="text-red-500">*</span> 표시는 반드시 입력해야 하는 항목입니다.
      </p>

      <Section title="시설 정보">
        <div>
          <Label htmlFor="facility_name">
            시설명
            <Req />
          </Label>
          <Input id="facility_name" name="facility_name" required />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="region">
              지역 (시/도)
              <Req />
            </Label>
            <Select id="region" name="region" required defaultValue="">
              <option value="" disabled>
                선택해주세요
              </option>
              {Object.entries(krRegionLabel).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="courts_count">
              대관·경기가 가능한 코트 수
              <Req />
            </Label>
            <Input id="courts_count" name="courts_count" type="number" min={0} max={100} required />
          </div>
        </div>
        <div>
          <Label htmlFor="address">
            주소
            <Req />
          </Label>
          <Input id="address" name="address" required />
        </div>
        <Check name="venue_suitable" label="천장 높이와 코트 앞뒤 공간이 대관·경기를 하기에 충분합니다" />
      </Section>

      <Section title="사업자·연락처 (재계약서에 들어갑니다)">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="business_number">
              사업자등록번호
              <Req />
            </Label>
            <Input
              id="business_number"
              name="business_number"
              inputMode="numeric"
              placeholder="000-00-00000"
              pattern="\d{3}-?\d{2}-?\d{5}"
              title="숫자 10자리(예: 123-45-67890)"
              required
            />
          </div>
          <div>
            <Label htmlFor="business_type">업태·종목</Label>
            <Input id="business_type" name="business_type" />
          </div>
          <div>
            <Label htmlFor="representative_name">
              대표자 이름
              <Req />
            </Label>
            <Input id="representative_name" name="representative_name" required />
          </div>
          <div>
            <Label htmlFor="representative_phone">
              대표자 연락처
              <Req />
            </Label>
            <Input id="representative_phone" name="representative_phone" type="tel" required />
          </div>
          <div>
            <Label htmlFor="applicant_name">신청 담당자 (대표와 다를 때)</Label>
            <Input id="applicant_name" name="applicant_name" />
          </div>
          <div>
            <Label htmlFor="applicant_phone">신청 담당자 연락처</Label>
            <Input id="applicant_phone" name="applicant_phone" type="tel" />
          </div>
        </div>
        <div>
          <Label htmlFor="email">
            이메일
            <Req />
          </Label>
          <Input id="email" name="email" type="email" required />
        </div>
        <p className="text-xs text-slate-500">
          재계약서는 사업자등록증의 대표자께서 서명하셔야 합니다. 대표자 이름은 사업자등록증과 같게 적어 주세요.
        </p>
      </Section>

      <Section title="제품 판매 (필수)">
        {(
          [
            ["wholesale", "도매 가능 — 재고를 두고 연 5천만원 이상 구매 가능(도매 구매에는 별도의 딜러십 계약이 필요합니다)"],
            ["retail", "도소매 — 재고를 두기 어렵고 연 5천만원 미만 구매 예상(JOOLA 딜러 소개)"],
            ["none", "판매 불가 — 사업자에 판매업이 없음"],
          ] as const
        ).map(([value, label]) => (
          <label key={value} className="flex items-start gap-2 text-sm text-slate-700">
            <input type="radio" name="sales_capability" value={value} required className="mt-0.5 h-4 w-4 border-slate-300 text-brand-600" />
            <span>{label}</span>
          </label>
        ))}
      </Section>

      <Section title="운영">
        <Check name="ops_regularLessons" label="정기 레슨·클래스를 운영합니다" />
        <Check name="ops_hostedEvents" label="자체 대회·리그를 열어 본 경험이 있습니다" />
        <Check name="ops_monthlyUsers800" label="월 이용자가 중복 포함 800명 이상입니다(주 200명 이상)" />
        <Check name="ops_salesStaff" label="JOOLA 제품을 공부하고 판매를 맡을 전담 인력이 있습니다" />
      </Section>

      <Section title="접근성·입지">
        <Check name="access_carOnly" label="개인 차량으로만 갈 수 있습니다(대중교통 이용 어려움)" />
        <Check name="access_subway10min" label="지하철역에서 걸어서 10분 이내입니다" />
        <Check name="access_bus5min" label="버스 정류장에서 걸어서 5분 이내입니다" />
        <Check name="access_residential" label="아파트 단지 등 주거지 중심에 있습니다" />
        <Check name="access_parking" label="이용자 주차가 가능합니다" />
      </Section>

      <Section title="소속 코치">
        <Check name="coach_dupr4" label="DUPR 4.0 이상인 코치가 있습니다" />
        <Check name="coach_nationalPodium" label="전국대회 1부 또는 OPEN 입상 경력이 있는 코치가 있습니다" />
        <Check name="coach_snsReach" label="SNS 팔로워 1,000명 이상, 또는 500명 이상이면서 주 1회 이상 코칭 영상을 올립니다" />
        <Check name="coach_certifiedOr3Years" label="지도자 자격증이 있거나 피클볼 지도 경력이 3년 이상입니다" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="sns_id">SNS 계정 ID</Label>
            <Input id="sns_id" name="sns_id" placeholder="@handle" />
          </div>
          <div>
            <Label htmlFor="dupr_id">DUPR ID</Label>
            <Input id="dupr_id" name="dupr_id" />
          </div>
        </div>
      </Section>

      <Section title="예상 코트 등급">
        <TierPreview input={tierInput} />
        <p className="text-xs text-slate-500">
          예상 등급은 입력하신 내용으로 자동 계산한 결과이며 확정이 아닙니다. 제출하신 내용은 JOOLA KOREA가 확인한 뒤 최종
          등급과 후원 패들을 확정합니다.
        </p>
      </Section>

      <Section title="재계약 조건 확인">
        <p className="text-xs text-slate-600">
          페이지 위쪽의 「2027년부터 달라지는 재계약 조건」을 확인해 주세요. 정식 재계약서는 승인 후 별도로 체결합니다.
        </p>
        <Check name="renewal_notice" required label="2027년부터 달라지는 조건을 읽고 이해했으며, 정식 재계약서는 승인 후 별도로 체결됨에 동의합니다" />
      </Section>

      <Section title="개인정보 수집·이용 동의">
        <ul className="list-disc space-y-1 pl-5 text-xs text-slate-600">
          <li>수집 항목: 시설명·주소, 사업자등록번호·업태, 대표자·신청 담당자 이름과 연락처, 이메일, SNS·DUPR ID</li>
          <li>이용 목적: 재계약 신청 검토와 코트 등급 확정, 재계약서 작성과 체결, 파트너십 계약 연락</li>
          <li>
            보관: 신청이 거절되면 개인정보를 바로 삭제하고 시설명·지역·점수·거절 사유만 남깁니다. 승인된 경우 파트너십(계약)
            기간 동안만 보관하며, 계약이 끝나면 삭제합니다.
          </li>
          <li>동의하지 않으실 수 있으며, 이 경우 신청이 접수되지 않습니다.</li>
        </ul>
        <Check name="consent" required label="위 내용을 확인했고 개인정보 수집·이용에 동의합니다" />
      </Section>

      {state && !state.ok && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{state.error}</div>
      )}

      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? "제출 중..." : "재계약 신청서 제출"}
      </Button>
    </form>
  );
}
