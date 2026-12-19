import type { Metadata } from "next";
import { ArrowUpRight, Bug, Code2, MessagesSquare } from "lucide-react";
import { PageIntro } from "@/components/layout/page-intro";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Contribute" };

const paths = [
  {
    icon: Code2,
    title: "Read the source",
    description: "Samy’s bot code is available under AGPL-3.0.",
    label: "Open repository",
    href: "https://github.com/TheOldZoom/samy",
  },
  {
    icon: Bug,
    title: "Report an issue",
    description:
      "Found a bug or have an idea? Share a clear example with the maintainers.",
    label: "View issues",
    href: "https://github.com/TheOldZoom/samy/issues",
  },
  {
    icon: MessagesSquare,
    title: "Get help",
    description: "Talk with the Samy community and get help with your server.",
    label: "Support server",
    href: "/discord",
  },
];

export default function Contribute() {
  return (
    <main className="site-container reading-page pb-14">
      <PageIntro title="Contribute to Samy">
        Read the code, report a bug, suggest a feature, or contribute a fix.
      </PageIntro>
      <div className="divide-y divide-border border-y border-border">
        {paths.map(({ icon: Icon, title, description, label, href }) => (
          <article
            key={title}
            className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-3 py-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center"
          >
            <span className="grid size-10 place-items-center rounded-lg border border-border bg-card text-primary">
              <Icon className="size-4" aria-hidden />
            </span>
            <div>
              <h2 className="text-lg">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {description}
              </p>
            </div>
            <Button
              asChild
              variant="outline"
              className="col-start-2 w-fit sm:col-start-3"
            >
              {href.startsWith("https://") ? (
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {label} <ArrowUpRight aria-hidden />
                </a>
              ) : (
                <a href={href}>{label}</a>
              )}
            </Button>
          </article>
        ))}
      </div>
    </main>
  );
}
