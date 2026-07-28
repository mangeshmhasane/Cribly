import Link from "next/link";
import { CriblyLogo } from "@/components/brand/cribly-logo";
import { supportEmail } from "@/features/legal/legal-content";

type SocialIconProps = {
  className?: string;
};

type FooterLink = {
  href: string;
  label: string;
};

const fallbackUserLinks = [
  { href: "/user-agreement", label: "User Agreement" },
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/disclaimer", label: "Disclaimer" },
  { href: "/refund-policy", label: "Refund & Cancellation" },
  { href: "/cookie-policy", label: "Cookie Policy" },
];

const fallbackOwnerLinks = [
  { href: "/pg-owner-listing-agreement", label: "PG Owner Listing Agreement" },
  { href: "/listing-policy", label: "Listing Policy" },
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/refund-policy", label: "Refund & Cancellation" },
  { href: "/cookie-policy", label: "Cookie Policy" },
];

const socialLinks = [
  { href: "https://facebook.com/cribly", label: "Facebook", icon: FacebookGlyph },
  { href: "https://instagram.com/cribly", label: "Instagram", icon: InstagramGlyph },
  { href: "https://twitter.com/cribly", label: "Twitter", icon: TwitterGlyph },
  { href: "https://linkedin.com/company/cribly", label: "LinkedIn", icon: LinkedinGlyph },
  { href: "https://youtube.com/@cribly", label: "YouTube", icon: YoutubeGlyph },
];

export function PublicFooter({
  userLinks = fallbackUserLinks,
  ownerLinks = fallbackOwnerLinks,
}: {
  userLinks?: FooterLink[];
  ownerLinks?: FooterLink[];
}) {
  return (
    <footer className="border-t bg-card text-foreground">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr]">
          <div className="grid gap-3 self-start">
            <CriblyLogo showTagline />
            <p className="max-w-md text-sm leading-6 text-muted-foreground">
              CRIBLY helps users discover verified PGs and helps owners manage listings, leads,
              support, packages, and trust workflows.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {socialLinks.map((item) => {
                const Icon = item.icon;

                return (
                  <a
                    key={item.href}
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={item.label}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border bg-background text-muted-foreground transition hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          </div>

          <FooterLinkGroup title="For users" links={userLinks} />
          <FooterLinkGroup title="For PG owners" links={ownerLinks} />

          <div className="grid content-start gap-3 text-sm">
            <p className="font-semibold text-foreground">Help</p>
            <Link href="/contact" className="text-muted-foreground hover:text-foreground">
              Contact
            </Link>
            <a className="text-muted-foreground hover:text-foreground" href={`mailto:${supportEmail}`}>
              {supportEmail}
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} CRIBLY. All rights reserved.</p>
          <p>Verified stays. No broker confusion.</p>
        </div>
      </div>
    </footer>
  );
}

function FacebookGlyph({ className }: SocialIconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        d="M14.5 8.2h2V5h-2.6c-3 0-4.3 1.8-4.3 4.2v1.6H7v3.1h2.6V21h3.3v-7.1h2.8l.5-3.1h-3.3V9.5c0-.9.3-1.3 1.6-1.3Z"
      />
    </svg>
  );
}

function InstagramGlyph({ className }: SocialIconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M7.5 3.8h9A3.7 3.7 0 0 1 20.2 7.5v9a3.7 3.7 0 0 1-3.7 3.7h-9a3.7 3.7 0 0 1-3.7-3.7v-9A3.7 3.7 0 0 1 7.5 3.8Zm2.1 8.2a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 0 0-4.8 0Zm6-4.1h.1"
      />
    </svg>
  );
}

function TwitterGlyph({ className }: SocialIconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        d="M5.1 4h4.3l3.1 4.5L16.4 4h2.5l-5.2 6 5.8 10h-4.3l-3.5-5.1L7.3 20H4.8l5.7-6.6L5.1 4Zm3.1 1.8 8 12.4h1.1l-8-12.4H8.2Z"
      />
    </svg>
  );
}

function LinkedinGlyph({ className }: SocialIconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        d="M6.3 8.9H3.4V20h2.9V8.9ZM4.9 4a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4Zm7 4.9H9.1V20H12v-5.8c0-1.6.8-2.8 2.3-2.8 1.3 0 1.9.9 1.9 2.7V20h2.9v-6.4c0-3.2-1.7-4.9-4.1-4.9-1.7 0-2.6.9-3 1.6h-.1V8.9Z"
      />
    </svg>
  );
}

function YoutubeGlyph({ className }: SocialIconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        d="M21 8.2s-.2-1.5-.8-2.1c-.8-.8-1.7-.8-2.1-.9C15.2 5 12 5 12 5s-3.2 0-6.1.2c-.4.1-1.3.1-2.1.9C3.2 6.7 3 8.2 3 8.2S2.8 10 2.8 11.9v.2C2.8 14 3 15.8 3 15.8s.2 1.5.8 2.1c.8.8 1.9.8 2.4.9 1.7.2 5.8.2 5.8.2s3.2 0 6.1-.2c.4-.1 1.3-.1 2.1-.9.6-.6.8-2.1.8-2.1s.2-1.8.2-3.7v-.2c0-1.9-.2-3.7-.2-3.7Zm-10.8 6.4V8.9l5.4 2.9-5.4 2.8Z"
      />
    </svg>
  );
}

function FooterLinkGroup({
  title,
  links,
}: {
  title: string;
  links: Array<{ href: string; label: string }>;
}) {
  return (
    <nav className="grid content-start gap-3 text-sm" aria-label={title}>
      <p className="font-semibold text-foreground">{title}</p>
      {links.map((link) => (
        <Link
          key={`${title}-${link.href}-${link.label}`}
          href={link.href}
          target="_blank"
          rel="noreferrer"
          className="text-muted-foreground hover:text-foreground"
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
