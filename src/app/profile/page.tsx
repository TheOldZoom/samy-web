import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function YourProfile() {
  const session = await getSession();
  redirect(
    session
      ? `/profile/${session.user.id}`
      : "/api/auth/login?returnTo=/profile",
  );
}
