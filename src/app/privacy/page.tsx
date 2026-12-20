import { PageIntro } from "@/components/layout/page-intro";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Privacy" };
export default function Privacy() {
  return (
    <main className="site-container reading-page pb-14">
      <PageIntro title="Privacy">
        How Samy uses information to provide its features.
      </PageIntro>
      <article className="panel grid gap-3 px-4 py-5 text-base leading-relaxed text-muted-foreground sm:px-7 sm:py-7 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:text-foreground [&_h2:first-child]:mt-0">
        <h2>Bot data</h2>
        <p>
          Samy stores Discord IDs and the settings needed for server
          configuration, AFK status, family features, moderation records, and
          command usage. Moderation records can include reasons and notes
          entered by server staff. When Samy logs a case, it saves the available
          Discord usernames and avatar hashes for the affected user and
          moderator so authorized staff can identify them in the dashboard.
        </p>
        <h2>Website and login</h2>
        <p>
          Discord sign-in provides your account identity and server list so the
          dashboard can show servers you can manage. The site keeps an encrypted
          session cookie. Access to server settings is checked again when you
          make changes.
        </p>
        <h2>Profiles and analytics</h2>
        <p>
          Samy records your first website sign-in and saves your Discord display
          name, username, avatar, banner, and accent color for your profile.
          Your profile is public after you sign in. Activity totals are shared
          by default. Account settings lets you hide individual totals and
          choose whether to share your birthday. Visitors can see your timezone
          and local time if you enable sharing in Profile preferences.
        </p>
        <p>
          Profile totals use recorded activity from servers with analytics
          enabled at the time. Samy keeps those records when collection is
          paused or Samy leaves a server.
        </p>
        <h2>Family trees</h2>
        <p>
          Family trees are public for Samy website profiles. They show marriages
          and adoptions recorded through the Discord bot. A tree can include
          relatives who have never signed in to Samy. Their stored Discord
          username and avatar appear in the tree. Their profile is linked after
          they sign in.
        </p>
        <h2>Member verification and risk review</h2>
        <p>
          Website verification uses a short-lived, single-use link, Cloudflare
          Turnstile, and Discord identity confirmation. Verification uses the
          Discord identity scope only; OAuth access tokens and server lists are
          not retained for this flow. When configured by a server, Samy can flag
          a recently created account or verification during a burst of member
          joins for staff review. These signals do not block verification or
          role assignment. Minimal risk details are visible to that
          server&apos;s moderators until review and are deleted 30 days after
          resolution. Cloudflare processes the challenge under its own privacy
          terms.
        </p>
        <h2>Public showcase</h2>
        <p>
          A server appears publicly only after an administrator opts in. Its
          name, icon, banner, listing description, member count, tags, and last
          bump may be shown. When staff choose an invite channel, Samy creates a
          Discord invite for visitors. Staff can remove the listing at any time.
        </p>
        <h2>Questions and deletion</h2>
        <p>
          For questions about data or deletion requests, contact the maintainers
          through the Samy support server or GitHub repository.
        </p>
      </article>
    </main>
  );
}
