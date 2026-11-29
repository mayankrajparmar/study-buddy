import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
};

/** The signed-in user, or null. Reads the request, so call it inside a Suspense boundary. */
export async function getOptionalUser(): Promise<CurrentUser | null> {
  // Read the request first: during prerendering this is where rendering stops,
  // so the auth instance (and its env vars) is never needed at build time.
  const requestHeaders = await headers();
  const result = await auth().api.getSession({ headers: requestHeaders });
  if (!result) return null;
  return { id: result.user.id, name: result.user.name, email: result.user.email };
}

/** The signed-in user; redirects to /login when there is none. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getOptionalUser();
  if (!user) redirect("/login");
  return user;
}
