CREATE TABLE "platform_settings" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "group" TEXT NOT NULL DEFAULT 'general',
    "label" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "valueType" TEXT NOT NULL DEFAULT 'text',
    "description" TEXT,
    "isEditable" BOOLEAN NOT NULL DEFAULT true,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_settings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "platform_cities" (
    "id" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "state" TEXT,
    "description" TEXT,
    "imageUrl" TEXT,
    "localities" JSONB,
    "isPopular" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_cities_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "platform_settings_key_key" ON "platform_settings"("key");
CREATE INDEX "platform_settings_group_idx" ON "platform_settings"("group");
CREATE INDEX "platform_settings_isEditable_idx" ON "platform_settings"("isEditable");
CREATE INDEX "platform_settings_updatedById_idx" ON "platform_settings"("updatedById");

CREATE UNIQUE INDEX "platform_cities_city_key" ON "platform_cities"("city");
CREATE UNIQUE INDEX "platform_cities_slug_key" ON "platform_cities"("slug");
CREATE INDEX "platform_cities_isActive_isPopular_idx" ON "platform_cities"("isActive", "isPopular");
CREATE INDEX "platform_cities_sortOrder_idx" ON "platform_cities"("sortOrder");
CREATE INDEX "platform_cities_updatedById_idx" ON "platform_cities"("updatedById");

ALTER TABLE "platform_settings" ADD CONSTRAINT "platform_settings_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "platform_cities" ADD CONSTRAINT "platform_cities_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "platform_settings" ("id", "key", "group", "label", "value", "valueType", "description", "updatedAt")
VALUES
('platform_setting_support_email', 'support.email', 'support', 'Support email', 'contact@cribly.in', 'email', 'Public CRIBLY support mailbox shown to users and owners.', CURRENT_TIMESTAMP),
('platform_setting_support_phone', 'support.phone', 'support', 'Support phone', '+91 98765 43210', 'phone', 'Fallback support phone for payment and support instructions.', CURRENT_TIMESTAMP),
('platform_setting_sla_urgent', 'support.sla.urgentHours', 'support', 'Urgent SLA hours', '2', 'number', 'Target response hours for urgent support tickets.', CURRENT_TIMESTAMP),
('platform_setting_sla_high', 'support.sla.highHours', 'support', 'High SLA hours', '8', 'number', 'Target response hours for high priority support tickets.', CURRENT_TIMESTAMP),
('platform_setting_sla_medium', 'support.sla.mediumHours', 'support', 'Medium SLA hours', '24', 'number', 'Target response hours for medium priority support tickets.', CURRENT_TIMESTAMP),
('platform_setting_sla_low', 'support.sla.lowHours', 'support', 'Low SLA hours', '48', 'number', 'Target response hours for low priority support tickets.', CURRENT_TIMESTAMP),
('platform_setting_support_upload_files', 'support.upload.maxFiles', 'support', 'Support max files', '5', 'number', 'Maximum files allowed per support message.', CURRENT_TIMESTAMP),
('platform_setting_support_upload_size', 'support.upload.maxFileMb', 'support', 'Support max file size MB', '5', 'number', 'Maximum support attachment size in MB.', CURRENT_TIMESTAMP),
('platform_setting_property_upload_images', 'property.upload.maxImages', 'property', 'Property image limit', '10', 'number', 'Maximum property images an owner can keep per listing.', CURRENT_TIMESTAMP);

INSERT INTO "platform_cities" ("id", "city", "slug", "state", "description", "imageUrl", "localities", "isPopular", "isActive", "sortOrder", "updatedAt")
VALUES
('platform_city_mumbai', 'Mumbai', 'mumbai', 'Maharashtra', 'Financial capital, colleges, and fast-moving work hubs.', '/images/destinations/mumbai.png', '["Andheri West","Powai","Bandra East","Goregaon","Thane West"]'::jsonb, true, true, 1, CURRENT_TIMESTAMP),
('platform_city_bengaluru', 'Bengaluru', 'bengaluru', 'Karnataka', 'Tech parks, startup neighborhoods, and student-friendly areas.', '/images/destinations/bengaluru.png', '["Koramangala","Whitefield","Indiranagar","Electronic City","Marathahalli"]'::jsonb, true, true, 2, CURRENT_TIMESTAMP),
('platform_city_pune', 'Pune', 'pune', 'Maharashtra', 'IT corridors, colleges, and calm residential pockets.', '/images/destinations/pune.png', '["Hinjewadi","Kharadi","Viman Nagar","Baner","Wakad"]'::jsonb, true, true, 3, CURRENT_TIMESTAMP),
('platform_city_delhi_ncr', 'Delhi NCR', 'delhi-ncr', 'Delhi NCR', 'Corporate hubs, metro access, and wide PG choices.', '/images/destinations/delhi-ncr.png', '["Gurugram","Noida","Saket","Lajpat Nagar","Dwarka"]'::jsonb, true, true, 4, CURRENT_TIMESTAMP),
('platform_city_hyderabad', 'Hyderabad', 'hyderabad', 'Telangana', 'Tech districts, heritage pockets, and managed stays.', '/images/destinations/hyderabad.png', '["Hitech City","Gachibowli","Madhapur","Kondapur","Financial District"]'::jsonb, true, true, 5, CURRENT_TIMESTAMP),
('platform_city_chennai', 'Chennai', 'chennai', 'Tamil Nadu', 'Office corridors, campuses, and practical long-stay options.', '/images/destinations/chennai.png', '["OMR","T Nagar","Velachery","Guindy","Anna Nagar"]'::jsonb, true, true, 6, CURRENT_TIMESTAMP),
('platform_city_udaipur', 'Udaipur', 'udaipur', 'Rajasthan', 'Premium stays near a calm, scenic city lifestyle.', '/images/destinations/udaipur.png', '["City Center","Fatehpura","Hiran Magri","University Road"]'::jsonb, true, true, 7, CURRENT_TIMESTAMP);
