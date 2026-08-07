"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { getPropertyImageObjectPosition } from "@/features/properties/property-images";
import type { OwnerPropertyDetail } from "../queries";

type OwnerPropertyGalleryProps = {
  images: OwnerPropertyDetail["images"];
  title: string;
};

export function OwnerPropertyGallery({ images, title }: OwnerPropertyGalleryProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveIndex(null);
      }

      if (event.key === "ArrowLeft") {
        setActiveIndex((current) =>
          current === null ? current : (current - 1 + images.length) % images.length,
        );
      }

      if (event.key === "ArrowRight") {
        setActiveIndex((current) => (current === null ? current : (current + 1) % images.length));
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, images.length]);

  if (images.length === 0) {
    return (
      <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
        No photos uploaded yet.
      </p>
    );
  }

  const [coverImage, ...secondaryImages] = images;
  const visibleSecondaryImages = secondaryImages.slice(0, 4);
  const hiddenImageCount = Math.max(images.length - 5, 0);
  const activeImage = activeIndex === null ? null : images[activeIndex];

  const showPrevious = () => {
    setActiveIndex((current) =>
      current === null ? current : (current - 1 + images.length) % images.length,
    );
  };

  const showNext = () => {
    setActiveIndex((current) => (current === null ? current : (current + 1) % images.length));
  };

  return (
    <>
      <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
        <button
          type="button"
          onClick={() => setActiveIndex(0)}
          className="group relative overflow-hidden rounded-lg border bg-muted text-left"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverImage.url}
            alt={coverImage.altText ?? title}
            className="h-56 w-full object-cover transition duration-300 group-hover:scale-[1.02] md:h-80"
            style={{ objectPosition: getPropertyImageObjectPosition(coverImage.objectPosition) }}
          />
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-full bg-background/95 px-3 py-1 text-sm font-semibold text-foreground shadow-sm">
            <Images className="h-4 w-4 text-primary" aria-hidden="true" />
            View photos
          </span>
        </button>

        <div className="grid auto-cols-[72%] grid-flow-col gap-3 overflow-x-auto pb-1 md:auto-cols-auto md:grid-flow-row md:grid-cols-2 md:overflow-visible md:pb-0">
          {visibleSecondaryImages.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActiveIndex(index + 1)}
              className="group relative overflow-hidden rounded-lg border bg-muted text-left"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.url}
                alt={image.altText ?? title}
                className="h-32 w-full object-cover transition duration-300 group-hover:scale-[1.03] md:h-[150px]"
                style={{ objectPosition: getPropertyImageObjectPosition(image.objectPosition) }}
              />
              {index === visibleSecondaryImages.length - 1 && hiddenImageCount > 0 ? (
                <span className="absolute bottom-2 right-2 rounded-full bg-background px-2.5 py-1 text-xs font-semibold shadow-sm">
                  +{hiddenImageCount} more
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      {activeImage ? (
        <div
          className="fixed inset-0 z-50 grid bg-black/90 p-3 md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} photo gallery`}
        >
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 pb-3 text-white">
            <p className="text-sm font-medium">
              {(activeIndex ?? 0) + 1} / {images.length}
            </p>
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              aria-label="Close gallery"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative mx-auto w-full max-w-6xl">
            <div className="relative grid h-[68vh] place-items-center overflow-hidden rounded-lg bg-black md:h-[72vh]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeImage.url}
                alt={activeImage.altText ?? title}
                className="max-h-full max-w-full object-contain"
              />
            </div>

            {images.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={showPrevious}
                  className="absolute left-2 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-foreground shadow-lg transition hover:bg-white/90 md:left-3 md:h-11 md:w-11"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  className="absolute right-2 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-foreground shadow-lg transition hover:bg-white/90 md:right-3 md:h-11 md:w-11"
                  aria-label="Next photo"
                >
                  <ChevronRight className="h-6 w-6" aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>

          {images.length > 1 ? (
            <div className="mx-auto mt-4 flex w-full max-w-6xl gap-2 overflow-x-auto pb-1">
              {images.map((image, index) => {
                const isActive = index === activeIndex;

                return (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-md border transition ${
                      isActive
                        ? "border-white ring-2 ring-white"
                        : "border-white/20 opacity-70 hover:opacity-100"
                    }`}
                    aria-label={`Show photo ${index + 1}`}
                    aria-current={isActive ? "true" : undefined}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image.url}
                      alt={image.altText ?? title}
                      className="h-full w-full object-cover"
                      style={{ objectPosition: getPropertyImageObjectPosition(image.objectPosition) }}
                    />
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
