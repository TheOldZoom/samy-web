import type { Metadata } from "next";
import type { ComponentProps } from "react";
import { notFound, redirect } from "next/navigation";
import defaultMdxComponents from "fumadocs-ui/mdx";
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from "fumadocs-ui/layouts/docs/page";
import { docsSource } from "@/lib/docs-source";

const DocLink = defaultMdxComponents.a;
const mdxComponents = {
  ...defaultMdxComponents,
  a: (props: ComponentProps<"a">) =>
    props.href === "/invite" || props.href === "/discord" ? (
      <a {...props} />
    ) : (
      <DocLink {...props} />
    ),
};

type Props = { params: Promise<{ slug?: string[] }> };

export function generateStaticParams() {
  return docsSource.generateParams();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = docsSource.getPage(
    !slug?.length || slug.join("/") === "introduction"
      ? ["getting-started"]
      : slug,
  );
  if (!page) notFound();
  return { title: page.data.title, description: page.data.description };
}

export default async function DocumentationPage({ params }: Props) {
  const { slug } = await params;
  if (!slug?.length || slug.join("/") === "introduction")
    redirect("/docs/getting-started");
  const page = docsSource.getPage(slug);
  if (!page) notFound();

  const { body: Content, toc } = await page.data.load();
  const { title, description, full } = page.data;
  return (
    <DocsPage toc={toc} full={full}>
      <DocsTitle className="text-[36px] tracking-[-.045em] sm:text-[44px]">
        {title}
      </DocsTitle>
      <DocsDescription>{description}</DocsDescription>
      <DocsBody>
        <Content components={mdxComponents} />
      </DocsBody>
    </DocsPage>
  );
}
