import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getProfile } from "../profile";
import { SESSION_COOKIE, decodeSession, type Session } from "./session";

/** The signed-in teacher in a Server Component, or null. */
export async function currentTeacher(): Promise<Session | null> {
  // Sessions depend on the request (cookie, current time), so never evaluate them while pre-rendering.
  await connection();
  const store = await cookies();
  return decodeSession(store.get(SESSION_COOKIE)?.value);
}

/** The signed-in teacher, or a redirect to the sign-in page. Does not require the welcome questions. */
export async function requireSignedIn(): Promise<Session> {
  const s = await currentTeacher();
  if (!s) redirect("/sign-in");
  return s;
}

/**
 * The signed-in teacher who has told us what they teach. Without a profile they are sent to the welcome
 * page once (then back to `next`); after that it is changed only in Settings.
 */
export async function requireTeacher(next = "/"): Promise<Session> {
  const s = await requireSignedIn();
  if (!await getProfile(s.id)) redirect(`/welcome?next=${encodeURIComponent(next)}`);
  return s;
}

/** A same-site path to go to after sign-in; anything else falls back to the home page. */
export function safeNext(next: string | null | undefined): string {
  return next && /^\/(?![/\\])[\w\-/.?=&%#]*$/.test(next) ? next : "/";
}
