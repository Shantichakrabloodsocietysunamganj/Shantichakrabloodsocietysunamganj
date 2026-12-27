"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTr } from "@/lib/useLang";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { SmartImage } from "@/components/ui/SmartImage";

type Img = { id: string; image_url: string; title?: string | null };

export default function GalleryGrid({ images }: { images: Img[] }) {
  const { t: tx } = useTr();
  const [open, setOpen] = useState<number | null>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(null), []);
  const next = useCallback(
    () => setOpen((i) => (i === null ? i : (i + 1) % images.length)),
    [images.length],
  );
  const prev = useCallback(
    () => setOpen((i) => (i === null ? i : (i - 1 + images.length) % images.length)),
    [images.length],
  );

  // Esc, ট্যাব-সাইকেল আর ফোকাস ফেরানো হুকের কাজ; তীর চিহ্ন এখানে
  useFocusTrap({
    active: open !== null,
    containerRef: lightboxRef,
    onEscape: close,
  });

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, next, prev]);

  return (
    <>
      {/* Masonry grid */}
      <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4">
        {images.map((img, i) => (
          <figure
            key={img.id}
            role="button"
            tabIndex={0}
            aria-label={img.title ? tx(img.title) : tx("ছবিটি বড় করে দেখুন")}
            onClick={() => setOpen(i)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setOpen(i);
              }
            }}
            className="group card relative cursor-pointer break-inside-avoid overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            <div className="relative w-full">
              <SmartImage
                src={img.image_url}
                alt={img.title ?? "gallery"}
                sizes="(max-width: 640px) 100vw, 50vw"
                className="transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            {img.title && (
              <figcaption className="p-3 text-sm font-medium text-ink">{img.title}</figcaption>
            )}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-300 group-hover:bg-black/20 group-hover:opacity-100">
              <span className="rounded-full bg-surface px-3 py-1.5 text-xs font-bold text-ink">
                {tx("দেখুন")}
              </span>
            </div>
          </figure>
        ))}
      </div>

      {/* Lightbox */}
      {open !== null && (
        <div
          ref={lightboxRef}
          role="dialog"
          aria-modal="true"
          aria-label={tx("ছবির পূর্বরূপ")}
          tabIndex={-1}
          className="fixed inset-0 z-sheet flex items-center justify-center bg-black/90 p-4 animate-fade-in"
          onClick={close}
        >
          {/* Close */}
          <button
            onClick={close}
            aria-label={tx("বন্ধ করুন")}
            className="absolute right-5 top-5 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          {/* Prev */}
          {images.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                prev();
              }}
              aria-label={tx("আগের")}
              className="absolute left-3 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 sm:left-6"
            >
              <svg
                className="h-7 w-7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}
          {/* Image */}
          <figure onClick={(e) => e.stopPropagation()} className="relative max-h-[85vh] max-w-4xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={images[open].image_url}
              alt={images[open].title ?? "gallery"}
              className="max-h-[80vh] w-auto rounded-2xl object-contain"
            />
            {images[open].title && (
              <figcaption className="mt-3 text-center text-sm font-medium text-white/80">
                {images[open].title}
              </figcaption>
            )}
            <p className="mt-1 text-center text-xs text-white/70">
              {open + 1} / {images.length}
            </p>
          </figure>
          {/* Next */}
          {images.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                next();
              }}
              aria-label={tx("পরের")}
              className="absolute right-3 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 sm:right-6"
            >
              <svg
                className="h-7 w-7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}
        </div>
      )}
    </>
  );
}
