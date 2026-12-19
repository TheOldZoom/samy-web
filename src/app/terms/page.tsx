import { PageIntro } from "@/components/layout/page-intro";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Terms" };
export default function Terms() {
  return (
    <main className="site-container reading-page pb-14">
      <PageIntro title="Terms of use">
        Using Samy responsibly in your Discord community.
      </PageIntro>
      <article className="panel grid gap-3 px-4 py-5 text-base leading-relaxed text-muted-foreground sm:px-7 sm:py-7 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:text-foreground [&_h2:first-child]:mt-0">
        <h2>Use of Samy</h2>
        <p>
          Use Samy in accordance with Discord&apos;s rules and applicable law.
          Server administrators are responsible for the settings and moderation
          actions they choose.
        </p>
        <h2>Messages you publish</h2>
        <p>
          You are responsible for text, embeds, links, and other content you
          publish through the bot or website builder. Samy may reject invalid
          content or actions it lacks permission to perform.
        </p>
        <h2>Availability</h2>
        <p>
          Samy is under active development. Features can change or become
          temporarily unavailable. The status page reports current service
          health but does not guarantee uninterrupted service.
        </p>
        <h2>Open-source license</h2>
        <p>
          The bot source is licensed under AGPL-3.0. Review the repository for
          the full license and contribution terms.
        </p>
      </article>
    </main>
  );
}
