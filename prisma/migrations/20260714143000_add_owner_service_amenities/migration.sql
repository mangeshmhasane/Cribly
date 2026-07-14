INSERT INTO "amenities" ("id", "slug", "name", "category", "createdAt", "updatedAt")
VALUES
  ('seed_amenity_workspace', 'workspace', 'Work space', 'Services', NOW(), NOW()),
  ('seed_amenity_terrace', 'terrace', 'Terrace', 'Lifestyle', NOW(), NOW()),
  ('seed_amenity_games', 'games', 'Games', 'Lifestyle', NOW(), NOW()),
  ('seed_amenity_cafeteria', 'cafeteria', 'Cafeteria', 'Food', NOW(), NOW())
ON CONFLICT ("slug") DO NOTHING;
