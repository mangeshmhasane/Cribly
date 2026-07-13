import Image from "next/image";
import type { PropertyDetailData } from "../../detail-queries";

type PropertyGalleryProps = {
  images: PropertyDetailData["images"];
  title: string;
};

export function PropertyGallery({ images, title }: PropertyGalleryProps) {
  if (images.length === 0) {
    return (
      <div className="flex aspect-[16/9] items-center justify-center rounded-lg border bg-muted px-4 text-center text-sm text-muted-foreground">
        Property photos will appear here after owner upload.
      </div>
    );
  }

  const [coverImage, ...secondaryImages] = images;

  return (
    <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
      <div className="relative aspect-[16/10] overflow-hidden rounded-lg border bg-muted">
        <Image
          src={coverImage.url}
          alt={coverImage.altText ?? title}
          fill
          priority
          sizes="(min-width: 1024px) 66vw, 100vw"
          className="object-cover"
        />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
        {secondaryImages.slice(0, 2).map((image) => (
          <div key={image.id} className="relative aspect-[16/10] overflow-hidden rounded-lg border bg-muted">
            <Image
              src={image.url}
              alt={image.altText ?? title}
              fill
              sizes="(min-width: 1024px) 33vw, 50vw"
              className="object-cover"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
