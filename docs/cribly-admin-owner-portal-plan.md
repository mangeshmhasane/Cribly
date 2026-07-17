# CRIBLY Admin and Owner Portal Plan

This plan is the Stage 1 foundation for the attached "CRIBLY Admin Command Center and Owner Portal Development Prompt." The prompt explicitly asks to plan first, avoid building every module at once, and begin with shared portal architecture only.

## Existing Project Assessment

- The app already uses Next.js App Router, TypeScript, Tailwind, Prisma, PostgreSQL, and server actions.
- Public PG discovery, PG detail pages, user OTP login, request forms, owner property creation, owner leads, admin moderation, package requests, audit history, and command-center placeholders already exist.
- Admin and owner route groups already have guarded layouts:
  - `/admin/*` uses `requireCurrentAdminUser`.
  - `/owner/*` uses `requireCurrentOwnerProfile`.
- Prisma already contains the important MVP entities: users, owners, admins, properties, room types, amenities, property rules, leads, visits, reviews, documents, package requests, and audit logs.
- The current dashboard shell is usable but still visually simpler than the supplied command-center references.

## Recommended Architecture

- Keep server-side data access in feature folders under `src/features/**`.
- Keep shared portal primitives in `src/components/**` and cross-portal metadata in `src/config/**`.
- Keep auth/session checks in `src/server/auth/**`.
- Add permissions as code first, then move to database-backed admin role permissions only when multiple real admin roles are required.
- Keep owner package limits and access gates centralized so leads, exports, WhatsApp visibility, and property limits do not drift across screens.

## Folder Structure

```text
src/
  app/
    (admin)/admin/(dashboard)/
    (owner)/owner/(dashboard)/
  components/
    layout/
    ui/
  config/
    portal-routes.ts
  features/
    admin/
    owner/
    public/
  server/
    auth/
      permissions.ts
docs/
  cribly-admin-owner-portal-plan.md
tests/
  unit/auth/
```

## Route Structure

### Admin

- `/admin/dashboard`
- `/admin/users`
- `/admin/owners`
- `/admin/owners/package-requests`
- `/admin/properties`
- `/admin/leads`
- `/admin/history`
- `/admin/modules/[slug]` for staged command-center modules

Future admin module routes should use the same left navigation and visual language:

- Verification queue
- Rooms and beds
- Visits and bookings
- Plans and subscriptions
- Payments
- Reviews
- Complaints
- Support
- Promotions
- CMS
- Reports
- Admin roles
- Platform health

### Owner

- `/owner/dashboard`
- `/owner/properties`
- `/owner/leads`
- `/owner/packages`
- `/owner/profile`

Future owner routes:

- `/owner/bookings`
- `/owner/payments`
- `/owner/reviews`
- `/owner/support`
- `/owner/settings`
- `/owner/documents`

## Reusable Component Inventory

Existing:

- `DashboardShell`
- `PageHeader`
- `CriblyLogo`
- Buttons/forms/cards built with Tailwind and local UI patterns

Added in Stage 1:

- `EmptyState`
- `ErrorState`
- `PermissionDenied`
- `LoadingSkeleton`
- `StatusBadge`

Next UI improvements should add these reusable portal patterns:

- Stat card
- Chart card
- Data table shell
- Split list/detail panel
- Activity timeline
- Drawer/modal form shell
- Filter bar
- Usage meter
- Approval checklist

## Database Entity Plan

Existing schema is enough for the next MVP iteration. Do not add production-scale database changes until the relationships are reviewed.

Likely future additions:

- Admin role permissions table if CRIBLY needs custom admin roles beyond `ADMIN` and `SUPER_ADMIN`.
- Owner subscription invoices and payments.
- Owner KYC bank details.
- Property approval checklist items.
- Property availability snapshots.
- Lead assignment history.
- Support tickets and ticket messages.
- CMS banners and city/locality content.
- Notification templates and delivery logs.

## API and Server Action Plan

Use server actions for short MVP workflows and feature query files for list/detail pages.

Admin action groups:

- Owner creation and status control
- Owner KYC review
- Property create/edit/review/deactivate/feature
- Lead assignment/status/notes/export
- Package approval and plan updates
- Audit/history capture

Owner action groups:

- Property draft/save/submit
- Image upload/reorder/delete
- Availability update
- Lead status/notes
- Package upgrade request
- KYC document upload

## Authentication and Permission Plan

- Keep route-level guards server-side.
- Use centralized permission keys for action-level checks.
- `SUPER_ADMIN` has all admin permissions.
- `ADMIN` has operational permissions but cannot manage admin roles or platform-critical settings.
- Owner package gates should control:
  - property limit
  - lead export
  - WhatsApp lead access
  - promoted/featured listing access
  - analytics depth

## Development Phases

1. Stage 1 Foundation: shared route map, permissions, common states, architecture notes.
2. Stage 2 Admin MVP: dashboard polish, owners, verification queue, properties, leads, package controls, audit history.
3. Stage 3 Owner MVP: dashboard polish, property management, leads, packages, KYC, image management.
4. Stage 4 Advanced Modules: payments, subscriptions, support, reports, CMS, notifications, health, fraud/risk.

## Design Direction From References

- Use a command-center layout with a strong left sidebar.
- Use dense stat cards with clear icons, trend indicators, and compact numbers.
- Prefer table plus detail-panel workflows for admin and owner operations.
- Use status badges, progress bars, timelines, and checklists to make review workflows obvious.
- Keep the UI clean, white, operational, and scan-friendly with blue as the primary command color.

## Risks and Missing Dependencies

- Charts are currently not backed by a charting dependency. Add a chart library only when implementing chart-heavy dashboards.
- File upload needs a storage decision before production use.
- Payment/subscription workflows need gateway selection before real billing.
- Map/location workflows need a provider decision for production.
- Admin role permissions are code-defined for now; database-backed roles can come later.
