ALTER TABLE "property_images"
ADD COLUMN "category" TEXT,
ADD COLUMN "objectPosition" TEXT NOT NULL DEFAULT 'CENTER';
