import Image from "next/image";

type CriblyLogoProps = {
  className?: string;
  showTagline?: boolean;
};

export function CriblyLogo({ className, showTagline = false }: CriblyLogoProps) {
  return (
    <span className={`inline-grid gap-1 leading-none ${className ?? ""}`}>
      <Image
        src="/images/brand/cribly-logo.png"
        alt="CRIBLY"
        width={1727}
        height={601}
        priority
        className="h-12 w-auto object-contain"
      />
      {showTagline ? (
        <span className="hidden text-[11px] font-medium leading-none text-muted-foreground sm:block">
          Your crib, but make it premium.
        </span>
      ) : null}
    </span>
  );
}
