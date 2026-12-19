import type { Metadata } from "next";
import { DashboardNavigationGuard } from "@/components/dashboard/navigation-guard";
import { AmbientBackground } from "@/components/layout/ambient-background";
import { FooterShell } from "@/components/layout/footer-shell";
import { PublicChrome } from "@/components/layout/public-chrome";
import { RouteTransition } from "@/components/layout/route-transition";
import { SiteNavbar } from "@/components/layout/navbar";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Samy | The open-source Discord bot",
    template: "%s | Samy",
  },
  description:
    "Moderate your server, welcome members, and build Discord messages with Samy.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://samy.zoomhub.xyz",
  ),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="isolate flex min-h-dvh flex-col">
        <AmbientBackground />
        <DashboardNavigationGuard>
          <SiteNavbar />
          <RouteTransition>{children}</RouteTransition>
          <PublicChrome>
            <FooterShell />
          </PublicChrome>
        </DashboardNavigationGuard>
        <Toaster theme="dark" position="bottom-right" />
      </body>
    </html>
  );
}
