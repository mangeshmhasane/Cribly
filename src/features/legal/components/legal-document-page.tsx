import { legalLastUpdated, supportEmail } from "@/features/legal/legal-content";

type LegalDocumentPageProps = {
  title: string;
  description: string;
  content: string;
  updatedAt?: Date | string | null;
};

type LegalBlock =
  | {
      type: "heading";
      text: string;
    }
  | {
      type: "paragraph";
      text: string;
    }
  | {
      type: "list";
      items: string[];
    };

function parseLegalBlocks(content: string): LegalBlock[] {
  const blocks: LegalBlock[] = [];
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  let paragraph: string[] = [];
  let list: string[] = [];

  function flushParagraph() {
    if (paragraph.length > 0) {
      blocks.push({
        type: "paragraph",
        text: paragraph.join(" ").trim(),
      });
      paragraph = [];
    }
  }

  function flushList() {
    if (list.length > 0) {
      blocks.push({
        type: "list",
        items: list,
      });
      list = [];
    }
  }

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }

    if (line.startsWith("## ")) {
      flushParagraph();
      flushList();
      blocks.push({
        type: "heading",
        text: line.replace(/^##\s+/, ""),
      });
      continue;
    }

    if (line.startsWith("* ") || line.startsWith("- ")) {
      flushParagraph();
      list.push(line.slice(2).trim());
      continue;
    }

    flushList();
    paragraph.push(line.replace(/^#+\s*/, ""));
  }

  flushParagraph();
  flushList();

  return blocks;
}

function formatLegalDate(value?: Date | string | null) {
  if (!value) {
    return legalLastUpdated;
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

export function LegalDocumentPage({
  title,
  description,
  content,
  updatedAt,
}: LegalDocumentPageProps) {
  const blocks = parseLegalBlocks(content);

  return (
    <article className="mx-auto grid max-w-4xl gap-8">
      <header className="rounded-lg border bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 p-6 text-white shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-normal text-white/65">Legal</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-normal sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-white/75">{description}</p>
        <p className="mt-4 text-xs text-white/60">Last updated: {formatLegalDate(updatedAt)}</p>
      </header>

      <div className="grid gap-4">
        <section className="rounded-lg border bg-card p-5 shadow-sm">
          <div className="grid gap-4 text-sm leading-7 text-muted-foreground">
            {blocks.map((block, index) => {
              if (block.type === "heading") {
                return (
                  <h2 key={`${block.text}-${index}`} className="pt-2 text-xl font-semibold text-foreground">
                    {block.text}
                  </h2>
                );
              }

              if (block.type === "list") {
                return (
                  <ul key={`list-${index}`} className="grid gap-2">
                    {block.items.map((item) => (
                      <li key={item} className="flex gap-2">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                );
              }

              return <p key={`${block.text}-${index}`}>{block.text}</p>;
            })}
          </div>
        </section>
      </div>

      <section className="rounded-lg border bg-muted/40 p-5 text-sm leading-7 text-muted-foreground">
        For questions, corrections, grievances, or account/data requests, contact{" "}
        <a className="font-medium text-foreground hover:underline" href={`mailto:${supportEmail}`}>
          {supportEmail}
        </a>
        . Owners can also use the CRIBLY support portal where available.
      </section>
    </article>
  );
}
