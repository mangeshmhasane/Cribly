"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { getPropertyImageObjectPosition } from "@/features/properties/property-images";
import type { PropertyDetailData } from "../../detail-queries";

type PropertyGalleryProps = {
  images: PropertyDetailData["images"];
  title: string;
};

export function PropertyGallery({ images, title }: PropertyGalleryProps) {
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
      <div className="flex aspect-[16/9] items-center justify-center rounded-lg border bg-muted px-4 text-center text-sm text-muted-foreground">
        Property photos will appear here after owner upload.
      </div>
    );
  }

  const [coverImage, ...secondaryImages] = images;
  const visibleSecondaryImages = secondaryImages.slice(0, 2);
  const hiddenImageCount = Math.max(images.length - 3, 0);
  const activeImage = activeIndex === null ? null : images[activeIndex];
  const activePhotoNumber = activeIndex === null ? 0 : activeIndex + 1;

  const openImage = (index: number) => {
    setActiveIndex(index);
  };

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
      <div className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(280px,0.85fr)]">
        <button
          type="button"
          onClick={() => openImage(0)}
          className="group relative aspect-[16/10] overflow-hidden rounded-lg border bg-muted text-left shadow-sm lg:aspect-[16/8.5]"
        >
          <Image
            src={coverImage.url}
            alt={coverImage.altText ?? title}
            fill
            priority
            sizes="(min-width: 1024px) 66vw, 100vw"
            className="object-cover transition duration-300 group-hover:scale-[1.02]"
            style={{ objectPosition: getPropertyImageObjectPosition(coverImage.objectPosition) }}
          />
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-full bg-background/95 px-3 py-1 text-sm font-semibold text-foreground shadow-sm">
            <Images className="h-4 w-4 text-primary" aria-hidden="true" />
            View photos
          </span>
        </button>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:grid-rows-2">
          {visibleSecondaryImages.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => openImage(index + 1)}
              className="group relative aspect-[16/10] overflow-hidden rounded-lg border bg-muted text-left shadow-sm lg:aspect-auto lg:min-h-0"
            >
              <Image
                src={image.url}
                alt={image.altText ?? title}
                fill
                sizes="(min-width: 1024px) 33vw, 50vw"
                className="object-cover transition duration-300 group-hover:scale-[1.03]"
                style={{ objectPosition: getPropertyImageObjectPosition(image.objectPosition) }}
              />
              {index === visibleSecondaryImages.length - 1 && hiddenImageCount > 0 ? (
                <div className="absolute inset-0 flex items-end justify-end bg-foreground/35 p-3">
                  <span className="rounded-full bg-background px-3 py-1 text-sm font-semibold text-foreground shadow-sm">
                    +{hiddenImageCount} more photos
                  </span>
                </div>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      {activeImage ? (
        <div
          className="fixed inset-0 z-50 grid bg-black/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} photo gallery`}
        >
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 pb-3 text-white">
            <p className="text-sm font-medium">
              {activePhotoNumber} / {images.length}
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
            <div className="relative h-[72vh] overflow-hidden rounded-lg bg-black">
              <Image
                src={activeImage.url}
                alt={activeImage.altText ?? title}
                fill
                sizes="100vw"
                className="object-contain"
              />
            </div>

            {images.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={showPrevious}
                  className="absolute left-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-foreground shadow-lg transition hover:bg-white/90"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  className="absolute right-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-foreground shadow-lg transition hover:bg-white/90"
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
                    <Image
                      src={image.url}
                      alt={image.altText ?? title}
                      fill
                      sizes="96px"
                      className="object-cover"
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
