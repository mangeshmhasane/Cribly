type PageHeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
};

export function PageHeader({ eyebrow, title, description }: PageHeaderProps) {
  return (
    <section className="space-y-3">
      <p className="text-sm font-medium uppercase tracking-normal text-muted-foreground">
        {eyebrow}
      </p>
      <h1 className="text-3xl font-semibold tracking-normal">{title}</h1>
      <p className="max-w-2xl text-base leading-7 text-muted-foreground">{description}</p>
    </section>
  );
}
