import Link from "next/link";
import { ArrowUpRight, X } from "lucide-react";
import { SamyLogo } from "./samy-logo";

const groups = [
  {
    title: "Explore",
    links: [
      ["Commands", "/commands"],
      ["Builder", "/builder"],
      ["Servers", "/servers"],
      ["Status", "/status"],
    ],
  },
  {
    title: "Learn",
    links: [
      ["Getting started", "/docs"],
      ["Moderation", "/docs/moderation"],
      ["Welcome & leave", "/docs/welcome-and-leave"],
      ["FAQ", "/faq"],
    ],
  },
  {
    title: "Community",
    links: [
      ["Support", "/discord"],
      ["Changelog", "/changelog"],
      ["Contribute", "/contribute"],
      ["Source code", "https://github.com/TheOldZoom/samy"],
    ],
  },
  {
    title: "Legal",
    links: [
      ["Terms", "/terms"],
      ["Privacy", "/privacy"],
    ],
  },
] as const;

export function FooterShell() {
  return (
    <footer className="relative overflow-hidden border-t border-border bg-black/60">
      <div className="site-container">
        <div className="relative border-x border-dashed border-white/[.09] px-4 pb-10 pt-11 sm:px-10 sm:pb-14 sm:pt-14">
          <X
            aria-hidden
            className="absolute -left-[7px] -top-[7px] size-3.5 text-white/25"
          />
          <X
            aria-hidden
            className="absolute -right-[7px] -top-[7px] size-3.5 text-white/25"
          />
          <div className="grid gap-8 lg:grid-cols-[1.08fr_1fr]">
            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-sm font-semibold"
              >
                <SamyLogo /> Samy
              </Link>
              <p className="mt-4 max-w-[16ch] text-[28px] font-semibold leading-[1.1] tracking-[-.05em] sm:text-[34px]">
                More room for your community.
              </p>
            </div>
            <nav
              aria-label="Footer"
              className="grid grid-cols-2 gap-6 sm:grid-cols-4"
            >
              {groups.map(({ title, links }) => (
                <div key={title} className="grid content-start gap-2">
                  <h2 className="text-sm font-semibold">{title}</h2>
                  <ul className="grid gap-2 text-sm text-muted-foreground">
                    {links.map(([label, href]) => (
                      <li
                        key={href}
                        className="[&_a]:inline-flex [&_a]:items-center [&_a]:gap-1 [&_a:hover]:text-white"
                      >
                        {href === "/discord" ||
                        href === "https://github.com/TheOldZoom/samy" ? (
                          <a href={href}>
                            {label}
                            {href.startsWith("https") && (
                              <ArrowUpRight aria-hidden className="size-3" />
                            )}
                          </a>
                        ) : (
                          <Link href={href}>{label}</Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-2 border-t border-border py-4 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} Samy</p>
          <p>An open-source Discord bot</p>
        </div>
      </div>
      <div
        aria-hidden
        className="h-4 border-t border-border bg-[repeating-linear-gradient(135deg,transparent_0_6px,#ffffff0b_6px_7px)]"
      />
    </footer>
  );
}
