import type { ReactNode } from "react";

type DetailSectionProps = {
  id?: string;
  title: string;
  children: ReactNode;
};

export function DetailSection({ id, title, children }: DetailSectionProps) {
  return (
    <section id={id} className="scroll-mt-24 grid gap-3 sm:gap-4">
      <h2 className="text-lg font-semibold sm:text-xl">{title}</h2>
      {children}
    </section>
  );
}
