import { describe, expect, it } from "vitest";
import {
  appendMemo,
  contractExpiry,
  nextRenewalStatus,
  daysUntil,
  personalizeMessage,
  renewalDeadline,
  stepStatus,
  unfilledPlaceholders,
} from "./renewal";

describe("contractExpiry / renewalDeadline", () => {
  it("서명일 1년 뒤가 만료일, 30일 전이 신청 마감", () => {
    expect(contractExpiry("2026-03-15")).toBe("2027-03-15");
    expect(renewalDeadline("2027-03-15")).toBe("2027-02-13");
  });
  it("윤일(2월 29일) 서명은 다음 해 2월 말일로 맞춘다", () => {
    expect(contractExpiry("2024-02-29")).toBe("2025-02-28");
  });
  it("비어 있거나 형식이 틀리면 null", () => {
    expect(contractExpiry(null)).toBeNull();
    expect(contractExpiry("2026/03/15")).toBeNull();
    expect(renewalDeadline(null)).toBeNull();
  });
});

describe("daysUntil", () => {
  it("남은 일수(지났으면 음수)", () => {
    expect(daysUntil("2027-02-13", "2027-02-10")).toBe(3);
    expect(daysUntil("2027-02-13", "2027-02-15")).toBe(-2);
    expect(daysUntil(null, "2027-02-15")).toBeNull();
  });
});

describe("stepStatus", () => {
  it("한 단계씩 앞뒤로 움직이고 끝에서는 null", () => {
    expect(stepStatus("not_started", "next")).toBe("notified");
    expect(stepStatus("notified", "prev")).toBe("not_started");
    expect(stepStatus("not_started", "prev")).toBeNull();
    expect(stepStatus("completed", "next")).toBeNull();
  });
  it("재계약 안 함에서는 이전 단계로 안내 전으로 되돌린다", () => {
    expect(stepStatus("declined", "prev")).toBe("not_started");
    expect(stepStatus("declined", "next")).toBeNull();
  });
});

describe("안내문 자리표시", () => {
  it("{시설명}만 바꾸고 나머지는 남긴다", () => {
    const t = "안녕하세요, {시설명} 대표님. {재계약 신청 링크} {시설명}";
    const out = personalizeMessage(t, "가나다 피클볼");
    expect(out).toBe("안녕하세요, 가나다 피클볼 대표님. {재계약 신청 링크} 가나다 피클볼");
    expect(unfilledPlaceholders(out)).toEqual(["{재계약 신청 링크}"]);
  });
});

describe("nextRenewalStatus", () => {
  it("앞 단계면 올리고, 같거나 뒤 단계면 그대로 둔다", () => {
    expect(nextRenewalStatus("not_started", "applied")).toBe("applied");
    expect(nextRenewalStatus("notified", "applied")).toBe("applied");
    expect(nextRenewalStatus("applied", "applied")).toBeNull();
    expect(nextRenewalStatus("completed", "applied")).toBeNull();
    expect(nextRenewalStatus("applied", "contract_submitted")).toBe("contract_submitted");
    expect(nextRenewalStatus("contract_submitted", "completed")).toBe("completed");
  });

  it("행이 없거나 '재계약 안 함'이었어도 신청이 들어오면 올린다", () => {
    expect(nextRenewalStatus(null, "applied")).toBe("applied");
    expect(nextRenewalStatus(undefined, "applied")).toBe("applied");
    expect(nextRenewalStatus("declined", "applied")).toBe("applied");
  });
});

describe("appendMemo", () => {
  it("메모가 없으면 그 줄만, 있으면 줄바꿈으로 덧붙인다", () => {
    expect(appendMemo(null, "a")).toBe("a");
    expect(appendMemo("x", "a")).toBe("x\na");
  });

  it("1000자를 넘으면 앞부분을 잘라 마지막 줄은 남긴다", () => {
    const out = appendMemo("x".repeat(1200), "끝줄");
    expect(out).toHaveLength(1000);
    expect(out.endsWith("끝줄")).toBe(true);
  });
});

describe("personalizeMessage vars", () => {
  it("값이 있는 자리만 바꾸고 나머지는 남긴다", () => {
    const out = personalizeMessage("{시설명} / {재계약 신청 링크} / {기존 계약 만료일} / {기한}", "A장", {
      "{재계약 신청 링크}": "https://x/y",
      "{기존 계약 만료일}": null,
    });
    expect(out).toBe("A장 / https://x/y / {기존 계약 만료일} / {기한}");
  });
});
