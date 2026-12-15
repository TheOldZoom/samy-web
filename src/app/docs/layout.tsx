import type { ReactNode } from "react";
import { DocsLayout } from "fumadocs-ui/layouts/docs";
import { RootProvider } from "fumadocs-ui/provider/next";
import { docsSource } from "@/lib/docs-source";

export default function DocumentationLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <RootProvider theme={{ enabled: false }}>
      <DocsLayout
        tree={docsSource.getPageTree()}
        nav={{ url: "/docs/getting-started" }}
        sidebar={{ collapsible: true, title: "Documentation" }}
        themeSwitch={{ enabled: false }}
        containerProps={{
          className:
            "mx-auto w-full max-w-[88rem] [--fd-banner-height:61px] [--sidebar:transparent] [--fd-layout-width:88rem]",
        }}
      >
        {children}
      </DocsLayout>
    </RootProvider>
  );
}
