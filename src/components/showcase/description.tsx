import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Table } from "../ui/table";

export function ShowcaseDescription({
  markdown,
  compact = false,
}: {
  markdown: string;
  compact?: boolean;
}) {
  return (
    <div
      className={
        compact
          ? "line-clamp-3 text-sm leading-relaxed wrap-anywhere text-muted-foreground"
          : "grid gap-4 text-sm leading-relaxed wrap-anywhere text-muted-foreground sm:text-base [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_code]:rounded [&_code]:bg-secondary [&_code]:px-1 [&_h3]:text-lg [&_h3]:text-foreground [&_h4]:text-base [&_h4]:text-foreground [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-secondary [&_pre]:p-3 [&_pre_code]:px-0 [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:pl-6"
      }
    >
      <Markdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        urlTransform={(url) =>
          /^(https?:\/\/|#[a-z0-9_-]+$)/i.test(url) ? url : ""
        }
        components={{
          a: ({ href, children }) =>
            compact || !href ? (
              <span>{children}</span>
            ) : href.startsWith("#") ? (
              <a href={href} className="site-link">
                {children}
              </a>
            ) : (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                className="site-link"
              >
                {children}
              </a>
            ),
          img: ({ alt }) => (alt ? <span>{alt}</span> : null),
          h1: ({ children }) =>
            compact ? <p>{children}</p> : <h3>{children}</h3>,
          h2: ({ children }) =>
            compact ? <p>{children}</p> : <h3>{children}</h3>,
          h3: ({ children }) =>
            compact ? <p>{children}</p> : <h4>{children}</h4>,
          table: ({ children }) => <Table>{children}</Table>,
        }}
      >
        {markdown}
      </Markdown>
    </div>
  );
}
