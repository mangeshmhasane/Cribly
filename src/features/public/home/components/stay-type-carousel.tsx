"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";

export type StayTypeCard = {
  title: string;
  description: string;
  href: string;
  imageUrl: string;
};

type StayTypeCarouselProps = {
  cards: StayTypeCard[];
};

export function StayTypeCarousel({ cards }: StayTypeCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  function showNext() {
    const track = trackRef.current;

    if (!track) {
      return;
    }

    const isAtEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 12;

    if (isAtEnd) {
      track.scrollTo({ left: 0, behavior: "smooth" });
      return;
    }

    track.scrollBy({ left: track.clientWidth, behavior: "smooth" });
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">Find by stay type</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose the stay style that matches your daily life.
          </p>
          <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary sm:bg-transparent sm:px-0 sm:py-0">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            Swipe to explore more stay styles
          </p>
        </div>
        <button
          type="button"
          onClick={showNext}
          aria-label="Show more stay types"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border bg-background text-foreground shadow-sm transition hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="relative overflow-hidden">
        <div
          ref={trackRef}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {cards.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="group relative min-h-56 shrink-0 basis-[82%] snap-start overflow-hidden rounded-lg border bg-muted shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:basis-[calc((100%-1rem)/2)] lg:basis-[calc((100%-2rem)/3)]"
            >
              <Image
                src={item.imageUrl}
                alt={`${item.title} photo`}
                fill
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 88vw"
                className="object-cover object-center transition duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/72 to-white/0" />
              <span className="absolute inset-y-0 left-0 w-1/2 bg-white/15" />

              <span className="absolute inset-0 flex flex-col justify-between p-5 text-foreground">
                <span className="max-w-[13rem]">
                  <span className="block text-2xl font-semibold leading-tight">
                    {item.title}
                  </span>
                  <span className="mt-3 block max-w-[12rem] text-sm leading-6 text-muted-foreground">
                    {item.description}
                  </span>
                </span>
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-foreground shadow-sm transition group-hover:translate-x-1">
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </span>
              </span>
            </Link>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-background to-transparent sm:w-20" />
      </div>
      <div className="flex items-center justify-center gap-1.5 sm:hidden" aria-hidden="true">
        <span className="h-1.5 w-8 rounded-full bg-primary" />
        <span className="h-1.5 w-2 rounded-full bg-muted-foreground/30" />
        <span className="h-1.5 w-2 rounded-full bg-muted-foreground/30" />
      </div>
    </div>
  );
}
