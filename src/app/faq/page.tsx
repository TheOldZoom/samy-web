import type { Metadata } from "next";
import { FaqList } from "@/components/faq/list";
import { PageIntro } from "@/components/layout/page-intro";
import { faqs } from "@/content/faq";

export const metadata: Metadata = { title: "FAQ" };

export default function FAQ() {
  return (
    <main className="site-container reading-page pb-14">
      <PageIntro title="Frequently asked questions">
        Getting started, permissions, and managing your server.
      </PageIntro>
      <div className="grid gap-3">
        <FaqList entries={faqs} />
        <p className="mt-4 text-sm text-muted-foreground">
          Still need help?{" "}
          <a href="/discord" className="site-link">
            Join the support server.
          </a>
        </p>
      </div>
    </main>
  );
}
