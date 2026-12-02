"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";
import type { Photo } from "@/utils/photos";

// Masonry grid of photos. Selecting one opens it full size in a dialog with previous/next controls.
export default function PhotoGrid({ photos }: { photos: Photo[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open !== null && !dialog.open) dialog.showModal();
    if (open === null && dialog.open) dialog.close();
  }, [open]);

  const step = (delta: number) =>
    setOpen((i) => (i === null ? i : (i + delta + photos.length) % photos.length));

  const current = open === null ? null : photos[open];

  return (
    <>
      <ul className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>li]:mb-4">
        {photos.map((photo, i) => (
          <li key={photo.src} className="break-inside-avoid">
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="group block w-full overflow-hidden rounded-2xl bg-royal-50 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-gold-400"
              aria-label={`View larger: ${photo.alt}`}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="h-auto w-full transition duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === e.currentTarget && setOpen(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
        aria-label="Photo viewer"
        className="m-auto h-dvh max-h-none w-dvw max-w-none bg-transparent px-4 pt-4 pb-24 backdrop:bg-royal-950/90 sm:px-10 sm:pt-10"
      >
        {current && (
          <div className="pointer-events-none flex h-full items-center justify-center">
            <Image
              key={current.src}
              src={current.src}
              alt={current.alt}
              width={current.width}
              height={current.height}
              sizes="100vw"
              className="pointer-events-auto max-h-full w-auto max-w-full rounded-xl object-contain"
            />
          </div>
        )}
        <div className="fixed inset-x-0 bottom-6 flex justify-center gap-3">
          {[
            { label: "Previous photo", icon: "arrow-left" as const, onClick: () => step(-1) },
            { label: "Close", icon: "close" as const, onClick: () => setOpen(null) },
            { label: "Next photo", icon: "arrow-right" as const, onClick: () => step(1) },
          ].map((control) => (
            <button
              key={control.label}
              type="button"
              onClick={control.onClick}
              aria-label={control.label}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-gold-400"
            >
              <Icon name={control.icon} className="h-5 w-5" />
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}
