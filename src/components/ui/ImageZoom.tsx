"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * 작은 제품 사진을 누르면 화면 가득 크게 보여주는 사진 확대 보기.
 * - 사진 밖(어두운 배경)을 누르거나 ✕ 버튼, Esc 키로 닫는다.
 * - 크게 열려 있는 동안에는 뒤 화면이 스크롤되지 않는다.
 * - 사진을 불러오지 못하면 fallback(없으면 아무것도 안 보임)을 대신 보여준다.
 */
export function ImageZoom({
  src,
  alt,
  className,
  fallback = null,
}: {
  src: string;
  alt: string;
  /** 작은 사진(썸네일)의 크기·모양 클래스 */
  className?: string;
  fallback?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (failed) return <>{fallback}</>;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${alt} 사진 크게 보기`}
        title="눌러서 크게 보기"
        className="shrink-0 cursor-zoom-in"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} loading="lazy" className={className} onError={() => setFailed(true)} />
      </button>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${alt} 확대 사진`}
          className="fixed inset-0 z-[60] flex cursor-zoom-out flex-col items-center justify-center bg-slate-900/80 p-4"
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="닫기"
            className="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-white"
          >
            ✕ 닫기
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            className="h-[78vh] max-w-[92vw] rounded-lg bg-white object-contain shadow-2xl"
          />
          <p className="mt-3 max-w-[92vw] truncate text-center text-sm text-white">{alt}</p>
        </div>
      )}
    </>
  );
}
