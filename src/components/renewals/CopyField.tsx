"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

/** 글을 보여 주고 "복사" 버튼으로 클립보드에 넣는다. 보내기 전에 직접 고칠 수 있도록 읽기 전용이 아니다. */
export function CopyField({ label, text, rows = 1 }: { label: string; text: string; rows?: number }) {
  const [value, setValue] = useState(text);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.alert("복사하지 못했습니다. 글을 직접 선택해서 복사해 주세요.");
    }
  }

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-600">{label}</span>
        <Button type="button" variant="secondary" size="sm" onClick={copy}>
          {copied ? "복사했습니다" : "복사"}
        </Button>
      </div>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={rows}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
      />
    </div>
  );
}
