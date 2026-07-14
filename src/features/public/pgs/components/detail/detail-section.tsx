import type { ReactNode } from "react";

type DetailSectionProps = {
  id?: string;
  title: string;
  children: ReactNode;
};

export function DetailSection({ id, title, children }: DetailSectionProps) {
  return (
    <section id={id} className="scroll-mt-24 grid gap-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}
