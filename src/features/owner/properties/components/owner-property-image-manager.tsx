"use client";

import { useActionState, useRef } from "react";
import { useFormStatus } from "react-dom";
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Star,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { OwnerPropertyDetail } from "../queries";
import {
  deleteOwnerPropertyImage,
  moveOwnerPropertyImage,
  setOwnerPropertyPrimaryImage,
  updateOwnerPropertyImageAlt,
  uploadOwnerPropertyImages,
  type OwnerPropertyQuickActionState,
} from "../actions";

type OwnerPropertyImageManagerProps = {
  propertyId: string;
  propertyTitle: string;
  images: OwnerPropertyDetail["images"];
  imageLimit: number;
  maxImageSizeMb: number;
};

const initialState: OwnerPropertyQuickActionState = {
  ok: false,
  message: "",
};

function UploadButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="gap-2">
      <ImagePlus className="h-4 w-4" aria-hidden="true" />
      {pending ? "Uploading..." : "Upload photos"}
    </Button>
  );
}

function AltTextButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium hover:bg-accent disabled:opacity-60"
    >
      {pending ? "Saving..." : "Save text"}
    </button>
  );
}

export function OwnerPropertyImageManager({
  propertyId,
  propertyTitle,
  images,
  imageLimit,
  maxImageSizeMb,
}: OwnerPropertyImageManagerProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [uploadState, uploadAction] = useActionState(
    async (previousState: OwnerPropertyQuickActionState, formData: FormData) => {
      const result = await uploadOwnerPropertyImages(previousState, formData);

      if (result.ok) {
        formRef.current?.reset();
      }

      return result;
    },
    initialState,
  );
  const [altTextState, altTextAction] = useActionState(
    updateOwnerPropertyImageAlt,
    initialState,
  );
  const slotsLeft = Math.max(0, imageLimit - images.length);

  return (
    <section className="grid gap-4 rounded-lg border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Photo management</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload, preview, reorder, set cover photo, edit image text, and remove outdated photos.
          </p>
        </div>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
          {images.length}/{imageLimit} photos
        </span>
      </div>

      <form ref={formRef} action={uploadAction} className="grid gap-3 rounded-lg bg-slate-50 p-4">
        <input type="hidden" name="propertyId" value={propertyId} />
        <label className="grid gap-2 text-sm font-medium">
          Add property photos
          <input
            name="imageFiles"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={slotsLeft === 0}
            className="rounded-md border bg-background px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-primary-foreground"
          />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            {slotsLeft} upload slots left. JPG, PNG, or WebP only. Max {maxImageSizeMb} MB each.
          </p>
          <UploadButton />
        </div>
        {uploadState.message ? (
          <p className={uploadState.ok ? "text-sm text-emerald-700" : "text-sm text-destructive"}>
            {uploadState.message}
          </p>
        ) : null}
      </form>

      {altTextState.message ? (
        <p className={altTextState.ok ? "text-sm text-emerald-700" : "text-sm text-destructive"}>
          {altTextState.message}
        </p>
      ) : null}

      {images.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {images.map((image, index) => (
            <article key={image.id} className="overflow-hidden rounded-lg border bg-background">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.url}
                  alt={image.altText ?? propertyTitle}
                  className="h-52 w-full object-cover"
                />
                {index === 0 || image.isPrimary ? (
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-1 text-xs font-semibold text-white">
                    <Star className="h-3 w-3" aria-hidden="true" />
                    Cover
                  </span>
                ) : null}
              </div>

              <div className="grid gap-3 p-3">
                <form action={altTextAction} className="grid gap-2">
                  <input type="hidden" name="propertyId" value={propertyId} />
                  <input type="hidden" name="imageId" value={image.id} />
                  <label className="grid gap-1 text-sm font-medium">
                    Photo text
                    <input
                      name="altText"
                      defaultValue={image.altText ?? ""}
                      maxLength={120}
                      placeholder="Example: Bedroom with cupboard"
                      className="h-9 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                    />
                  </label>
                  <AltTextButton />
                </form>

                <div className="grid grid-cols-2 gap-2">
                  <form action={moveOwnerPropertyImage}>
                    <input type="hidden" name="propertyId" value={propertyId} />
                    <input type="hidden" name="imageId" value={image.id} />
                    <input type="hidden" name="direction" value="up" />
                    <button
                      type="submit"
                      disabled={index === 0}
                      className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border text-sm font-medium hover:bg-accent disabled:opacity-50"
                    >
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      Up
                    </button>
                  </form>
                  <form action={moveOwnerPropertyImage}>
                    <input type="hidden" name="propertyId" value={propertyId} />
                    <input type="hidden" name="imageId" value={image.id} />
                    <input type="hidden" name="direction" value="down" />
                    <button
                      type="submit"
                      disabled={index === images.length - 1}
                      className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border text-sm font-medium hover:bg-accent disabled:opacity-50"
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      Down
                    </button>
                  </form>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <form action={setOwnerPropertyPrimaryImage}>
                    <input type="hidden" name="propertyId" value={propertyId} />
                    <input type="hidden" name="imageId" value={image.id} />
                    <button
                      type="submit"
                      disabled={index === 0 || image.isPrimary}
                      className="inline-flex h-9 w-full items-center justify-center rounded-md border text-sm font-medium hover:bg-accent disabled:opacity-50"
                    >
                      Set cover
                    </button>
                  </form>
                  <form action={deleteOwnerPropertyImage}>
                    <input type="hidden" name="propertyId" value={propertyId} />
                    <input type="hidden" name="imageId" value={image.id} />
                    <button
                      type="submit"
                      className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-rose-200 text-sm font-medium text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Delete
                    </button>
                  </form>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
          No photos uploaded yet. Add clear room, building, kitchen, bathroom, and common-area photos.
        </p>
      )}
    </section>
  );
}
