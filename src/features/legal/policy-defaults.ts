import type { LegalPolicyAudience, LegalPolicyStatus } from "@prisma/client";

export type LegalPolicyDefault = {
  key: string;
  slug: string;
  routePath: string;
  title: string;
  description: string;
  audience: LegalPolicyAudience;
  status: LegalPolicyStatus;
  sortOrder: number;
  content: string;
};

export const legalPolicyDefaults = [
  {
    key: "user-agreement",
    slug: "user-agreement",
    routePath: "/user-agreement",
    title: "User Agreement",
    description:
      "The seeker-facing agreement for using CRIBLY to search, save, share, inquire about, and request help for PG stays.",
    audience: "USERS",
    status: "PUBLISHED",
    sortOrder: 10,
    content: `## Who this applies to
This User Agreement applies to visitors and PG seekers who browse CRIBLY, create a mobile OTP account, save PGs, share listings, submit inquiries, request callbacks, request help finding a PG, or contact CRIBLY by email.

## Your account and OTP
* Use your own valid mobile number and keep OTP access secure.
* Keep profile details such as name, city, email, occupation, and stay preference accurate where you choose to provide them.
* Do not create fake accounts, submit spam inquiries, scrape listings, or misuse saved PG/share/contact features.

## PG search and inquiries
* CRIBLY helps you discover and compare PG listings based on owner-submitted and admin-reviewed information.
* Before paying rent, deposit, token, food charges, or any offline amount, you should verify the room, address, rent, rules, food, safety, and agreement terms directly.
* When you submit an inquiry, callback request, or request-a-PG form, CRIBLY may use your details to coordinate with the relevant owner or operations team.

## Verified PG and no-broker promise
* Verified PG means the property is approved by CRIBLY admin review based on the data available at that time.
* The badge improves trust, but it does not remove your responsibility to inspect the property and confirm final terms before moving in.
* CRIBLY aims to reduce broker confusion by connecting seekers with listed owners or CRIBLY coordination workflows.

## Communication and support
For user support, email contact@cribly.in. Owner phone numbers may not be publicly displayed. CRIBLY may coordinate callbacks or WhatsApp access depending on owner package and platform workflow.`,
  },
  {
    key: "terms",
    slug: "terms",
    routePath: "/terms",
    title: "Terms & Conditions",
    description:
      "The terms governing access to and use of CRIBLY by accommodation seekers, property owners, and visitors.",
    audience: "BOTH",
    status: "PUBLISHED",
    sortOrder: 20,
    content: `## Acceptance of terms
By accessing, browsing, registering, listing a property, making inquiries, or otherwise using CRIBLY, you agree to be bound by these Terms. If you do not agree, you must discontinue using the platform.

## About CRIBLY
CRIBLY is an online marketplace that connects accommodation seekers with PG and hostel owners across India. CRIBLY provides technology services to facilitate discovery and communication between users. CRIBLY does not own, lease, operate, manage, inspect, or guarantee any listed property unless expressly stated.

## User categories and eligibility
* Accommodation seekers use CRIBLY to search for PGs, hostels, and similar accommodations.
* Property owners use CRIBLY to list PGs, hostels, or accommodation properties for promotional or commercial purposes.
* By using CRIBLY, you confirm that you are legally capable of entering into a binding agreement, your information is accurate, and you will keep account details updated.

## Property listings and approval
* Property owners are solely responsible for listing accuracy, rent, amenities, photographs, availability, contact information, and legal compliance.
* CRIBLY may review, reject, edit formatting, remove inaccurate content, or suspend listings that violate these Terms.

## Payments and refunds
Certain owner services may require payment, including subscriptions, featured listings, promotional services, advertising packages, and premium visibility options. Refunds are governed by CRIBLY's Refund & Cancellation Policy.

## Liability and governing law
CRIBLY aims to provide reliable service but does not guarantee uninterrupted or error-free availability. These Terms are governed by the laws of India and disputes are subject to competent courts in India unless otherwise required by applicable law.`,
  },
  {
    key: "privacy-policy",
    slug: "privacy-policy",
    routePath: "/privacy-policy",
    title: "Privacy Policy",
    description:
      "How CRIBLY collects, uses, stores, discloses, and protects personal information for PG seekers, owners, and platform visitors.",
    audience: "BOTH",
    status: "PUBLISHED",
    sortOrder: 30,
    content: `## Introduction
CRIBLY helps accommodation seekers discover PG, hostel, and similar rental accommodations across India and enables owners to create and manage property listings.

## Information we collect
* For seekers: full name, mobile number, email address, city preferences, search filters, saved PGs, inquiry details, messages, and request-a-PG information.
* For owners: full name, business or property name, mobile number, email address, property address, property photographs, rent details, facilities, descriptions, KYC-related details, and payment information for subscriptions or listing services.
* Automatically collected information may include IP address, browser type, device information, operating system, pages visited, time spent, referral source, cookies, and similar technologies.

## How we use information
We use information to create accounts, display listings, connect seekers with owners, respond to inquiries, improve performance, prevent fraud, process owner payments, send service notifications, provide support, and comply with legal obligations.

## Information sharing
We do not sell personal information. We may share relevant inquiry details with the selected property owner or CRIBLY operations team and limited data with service providers such as hosting, email, payment, analytics, maps, and security providers.

## User rights
Subject to applicable law, users may request access, correction, account updates, account deletion, or consent withdrawal by contacting contact@cribly.in.`,
  },
  {
    key: "disclaimer",
    slug: "disclaimer",
    routePath: "/disclaimer",
    title: "Disclaimer",
    description: "Important limitations and platform-only disclosures for CRIBLY users and PG owners.",
    audience: "BOTH",
    status: "PUBLISHED",
    sortOrder: 40,
    content: `## Platform only
CRIBLY is a technology platform that allows property owners to advertise accommodations and users to discover and contact them. Unless expressly stated otherwise, CRIBLY does not own, operate, manage, supervise, lease, or inspect listed PGs or hostels.

## Property information
Property descriptions, rent, photographs, amenities, rules, availability, and contact information are provided by property owners or authorized representatives. CRIBLY may review listings for formatting or policy compliance, but does not guarantee information is accurate, complete, current, or error-free.

## Availability and suitability
Displayed listings do not guarantee current availability, room availability on a specific date, booking confirmation, pricing accuracy, or continued listing. Users should personally evaluate safety, cleanliness, facilities, location, rules, and suitability.

## Payments between users
Unless payment is made directly through a payment system operated by CRIBLY, payments between a user and property owner are at their own discretion and risk. CRIBLY is not responsible for private advance payments, security deposits, rental disputes, payment defaults, or refund disputes between users.`,
  },
  {
    key: "refund-policy",
    slug: "refund-policy",
    routePath: "/refund-policy",
    title: "Refund & Cancellation Policy",
    description:
      "Refund, cancellation, duplicate payment, failed transaction, and paid-service rules for CRIBLY owner packages and platform services.",
    audience: "BOTH",
    status: "PUBLISHED",
    sortOrder: 50,
    content: `## Free services for accommodation seekers
Searching, browsing, and inquiring about PGs or hostels on CRIBLY is currently free for accommodation seekers. This Policy generally does not apply to accommodation seekers unless CRIBLY introduces paid services for them in the future.

## Paid services for property owners
Owners may purchase listing subscriptions, featured listings, premium visibility, promotional campaigns, advertisement packages, lead generation services, or other paid services. Price, duration, and included features will be displayed before purchase.

## Cancellation before activation
If a paid order has not yet been activated or processed, CRIBLY may, at its discretion, allow cancellation and issue a full or partial refund based on internal records.

## Refund after activation
Once a paid service has been activated, published, or otherwise delivered, fees are generally non-refundable except where required by law or expressly agreed by CRIBLY.

## Duplicate payments and failed transactions
If a customer is charged more than once for the same order due to a technical or processing issue, CRIBLY will review the transaction and, where appropriate, refund the duplicate amount through the original payment method.

## Refund requests
For refund or payment-related queries, email contact@cribly.in with your name, registered email, property name if applicable, transaction reference, payment date, and issue summary.`,
  },
  {
    key: "cookie-policy",
    slug: "cookie-policy",
    routePath: "/cookie-policy",
    title: "Cookie Policy",
    description:
      "How CRIBLY uses cookies and similar technologies for sessions, preferences, performance, security, and future platform features.",
    audience: "BOTH",
    status: "PUBLISHED",
    sortOrder: 60,
    content: `## Introduction
This Cookie Policy explains how CRIBLY uses cookies and similar technologies when you visit our website. By continuing to use CRIBLY, you acknowledge that cookies may be used as described in this Policy, subject to browser settings and applicable law.

## What are cookies?
Cookies are small text files stored on your computer, mobile phone, or other device when you visit a website. They help websites remember login sessions, preferences, language settings, performance, and analytics data.

## Why we use cookies
* To keep users signed in and remember preferences.
* To improve website performance, traffic measurement, engagement, and user experience.
* To detect suspicious or fraudulent activity and improve security.
* To support future feature development.

## Types of cookies
CRIBLY may use essential cookies, performance and analytics cookies, functional cookies, and advertising cookies if advertising features are enabled in the future.

## Managing cookies
Most browsers allow you to view, delete, block, or restrict cookies. Disabling certain cookies may affect CRIBLY functionality and performance.`,
  },
  {
    key: "pg-owner-listing-agreement",
    slug: "pg-owner-listing-agreement",
    routePath: "/pg-owner-listing-agreement",
    title: "PG Owner Listing Agreement",
    description:
      "The owner-facing agreement for creating, managing, promoting, and maintaining PG, hostel, and accommodation listings on CRIBLY.",
    audience: "OWNERS",
      status: "PUBLISHED",
    sortOrder: 70,
    content: `## Introduction and purpose
This Agreement is between CRIBLY and the individual or entity that creates, manages, or submits accommodation listings on CRIBLY. By registering, submitting a listing, purchasing a paid service, or continuing to use CRIBLY, the owner agrees to be bound by this Agreement.

## Eligibility
* You are at least 18 years of age.
* You have legal authority to advertise the property.
* The property complies with applicable laws and regulations.
* All information submitted is true, accurate, and complete.

## Listing information and accuracy
Owners are responsible for accurate property name, address, contact details, rent, security deposit, room availability, amenities, house rules, photos, videos, location, and occupancy details. Owners must keep listings updated and must not publish false or misleading information.

## Photographs and media
Owners confirm that uploaded photographs/videos are owned by them or used with permission. By uploading media, owners grant CRIBLY a non-exclusive, worldwide, royalty-free license to use, resize, display, and promote the content for platform operation, marketing, and improvement.

## Subscription plans and payments
CRIBLY may offer featured listings, subscriptions, promotions, premium placement, advertising packages, lead generation services, and other paid services. Price, duration, and features will be communicated before purchase.

## Verification, suspension, and removal
CRIBLY may request identity proof, property authorization, business registration, address proof, or other information. CRIBLY may suspend or remove listings or accounts for fraud, repeated complaints, misrepresentation, policy violations, illegal activities, or platform abuse.`,
  },
  {
    key: "listing-policy",
    slug: "listing-policy",
    routePath: "/listing-policy",
    title: "Owner Listing Policy",
    description:
      "Listing quality, verification, photo, rent, rule, lead-handling, and owner conduct standards for CRIBLY.",
    audience: "OWNERS",
    status: "PUBLISHED",
    sortOrder: 80,
    content: `## Listing accuracy
Property name, address, locality, landmark, rent, deposit, room type, food, services, amenities, and rules must be accurate and current. Availability should be updated regularly so users are not misled.

## Photos and media
Photos must show the actual property, rooms, common areas, building, kitchen or food area, and amenities where possible. Do not upload stock photos, unrelated photos, personal images without permission, AI images pretending to be actual property photos, or misleading edited photos.

## Verification and Verified PG badge
Verified PG means the property is approved by CRIBLY admin review based on submitted data and internal checks. The badge does not guarantee future availability, price, food quality, or tenant experience unless separately confirmed.

## Lead handling
Owners must use leads only for PG/stay-related communication and must not sell, share, spam, or misuse user contact details. WhatsApp lead access, exports, and callback rights may depend on the active owner package and CRIBLY approval.

## Enforcement
CRIBLY may request corrections, reject listings, hide listings, suspend owners, limit lead access, or remove package privileges for serious safety, fraud, fake listing, user harassment, payment misuse, or data misuse cases.`,
  },
] as const satisfies readonly LegalPolicyDefault[];

export function getDefaultLegalPolicy(slug: string) {
  return legalPolicyDefaults.find((policy) => policy.slug === slug) ?? null;
}
