import { notFound } from "next/navigation";
import { isValidRenewInviteToken } from "@/lib/partner/crypto";
import { PartnerRenewForm } from "@/components/partner/PartnerRenewForm";
import { RenewalNotice } from "@/components/partner/RenewalNotice";

export const dynamic = "force-dynamic";

// 로그인 없이 여는 브랜드 파트너 재계약 신청 페이지. 접근 제어는 URL의 초대 코드 하나뿐이다
// (PARTNER_RENEW_INVITE_TOKEN, 없으면 PARTNER_APPLY_INVITE_TOKEN). 링크가 퍼졌다고 판단되면
// 환경변수 값을 바꾸고 재배포하면 새 링크로 교체된다. 미들웨어는 이 경로를 /login으로 보내지 않게만 한다.
export default function PartnerRenewPage({ params }: { params: { invite: string } }) {
  if (!isValidRenewInviteToken(params.invite)) notFound();

  return (
    <main className="mx-auto min-h-screen max-w-2xl space-y-6 bg-slate-50 px-4 py-8 sm:px-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">JOOLA KOREA</p>
        <h1 className="text-xl font-semibold text-slate-900">브랜드 파트너 재계약 신청</h1>
        <p className="mt-1 text-sm text-slate-500">
          2027년부터 달라지는 조건에 동의하시는 시설은 아래 내용을 작성해 주세요. 제출하시면 코트 등급이 바로 나오고,
          JOOLA KOREA가 확인·승인한 뒤 재계약서를 전자서명으로 체결합니다.
        </p>
      </div>
      <RenewalNotice />
      <PartnerRenewForm invite={params.invite} />
    </main>
  );
}
