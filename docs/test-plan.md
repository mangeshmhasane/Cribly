# PG Marketplace MVP Test Plan

This plan focuses on the currently implemented MVP modules and the highest-risk workflows: public discovery, lead creation, owner listing management, owner lead operations, and admin moderation.

## Public PG Listing

QA checklist:
- `/pgs` loads without query params and defaults to Hyderabad.
- City and locality filters are reflected in the result set.
- Min/max rent filters work independently and together.
- If min rent is greater than max rent, the app handles it safely.
- Gender, property type, sharing type, food, WiFi, and AC filters apply correctly.
- Sort by newest and price low-to-high works.
- Empty state appears when no listings match.
- Cards show image fallback, title, locality/city, starting price, gender, food, WiFi, verified badge, and detail CTA.

Happy path cases:
- Search `city=Hyderabad&locality=Gachibowli` returns approved Gachibowli properties.
- Apply `maxRent=15000&sharingType=DOUBLE` and see matching affordable double-sharing listings.
- Click a card CTA and land on `/pgs/[slug]`.

Negative cases:
- Invalid enum query params are ignored.
- Non-numeric rent values do not crash the page.
- No approved properties returns empty state.
- Draft, rejected, or pending listings never appear publicly.

## PG Detail And Inquiry

QA checklist:
- Approved property slug loads detail page.
- Draft/rejected/pending property slug returns not found.
- Gallery handles zero, one, and multiple images.
- Pricing, room types, amenities, and rules render correctly.
- Inquiry form validates required name and phone.
- Optional move-in date, sharing type, and message are accepted.
- Successful inquiry creates a `PROPERTY_INQUIRY` lead tied to property and owner.

Happy path cases:
- Submit inquiry with valid name and Indian mobile number.
- Submit inquiry with move-in date and preferred sharing.

Negative cases:
- Invalid phone number shows validation error.
- Missing name shows validation error.
- Tampered property id is rejected by server action.

## Request PG Concierge

QA checklist:
- `/request-pg` renders the concierge form.
- Required fields validate: name, phone, city, target area, office/college location, move-in date, budget range, gender, sharing.
- Food preference and message are optional.
- Successful submit creates a `REQUEST_PG` lead without property/owner.
- Request appears in admin leads.

Happy path cases:
- Submit Hyderabad/Gachibowli request with valid budget and phone.
- Submit with food preference and message.

Negative cases:
- Max budget lower than min budget fails.
- Invalid phone fails.
- Missing move-in date fails.

## Owner Property Management

QA checklist:
- `/owner/properties` lists only current owner properties.
- List shows title, locality/city, status, min price, available beds, updated date.
- `/owner/properties/new` creates draft.
- Submit for review creates `PENDING_REVIEW` listing.
- Edit page loads draft, rejected, and approved listings owned by current owner.
- Owner cannot edit another owner property.
- Room types, amenities, rules, and image URLs are replaced cleanly on update.
- Approved listing edits stay approved for MVP.

Happy path cases:
- Create a draft listing with one room type and image URL.
- Create listing and submit for review.
- Edit rejected listing and resubmit.

Negative cases:
- Missing title/locality/address fails validation.
- Invalid pincode or contact phone fails validation.
- Room type without rent is ignored.
- Image URL must be valid if provided.

## Owner Leads Dashboard

QA checklist:
- `/owner/leads` lists only current owner leads.
- Status filter works for NEW, CONTACTED, VISIT_SCHEDULED, BOOKED, LOST, SPAM.
- Status update changes lead status.
- Optional internal note creates `LeadNote`.
- Empty state appears when no leads match.

Happy path cases:
- Filter by NEW.
- Update NEW lead to CONTACTED with a note.
- Update CONTACTED lead to VISIT_SCHEDULED.

Negative cases:
- Invalid status rejected by validation.
- Lead belonging to another owner cannot be updated.
- Overlong note rejected.

## Admin Moderation

QA checklist:
- `/admin/properties` lists all properties.
- Review page shows owner, listing facts, room types, amenities, rules, and images.
- Approve sets status to APPROVED and clears rejection reason.
- Reject sets status to REJECTED and stores reason.
- Request changes sets status to REJECTED and stores requested changes.
- Toggle verified updates verified badge.
- Moderation creates `AuditLog`.
- `/admin/leads` lists all platform leads and filters by status.

Happy path cases:
- Approve pending listing and confirm it appears publicly.
- Reject listing with note and confirm owner can edit it.
- Mark approved listing verified and confirm public badge.

Negative cases:
- Missing admin user shows admin-required state.
- Invalid moderation action is rejected.
- Non-existent property id returns not found.

## Automated Tests To Add First

Starter unit tests included now:
- Public listing search param parsing.
- PG detail inquiry validation.
- Request-PG concierge validation.
- Owner property form validation.
- Owner lead status update validation.
- Admin property moderation validation.

Next integration tests to add after database test setup:
- `getPublicProperties` returns only approved properties and applies filters.
- `createPropertyInquiry` creates a property-tied lead.
- `createRequestPgLead` creates an ownerless `REQUEST_PG` lead.
- Owner property create/update actions write nested room types, amenities, rules, images.
- Owner lead update action rejects leads owned by another owner.
- Admin moderation action updates property and writes audit log.

Suggested later E2E tests with Playwright:
- Public browse to detail to inquiry.
- Request-PG form submission.
- Owner creates listing, admin approves it, listing appears publicly.
- Owner receives and updates lead.
