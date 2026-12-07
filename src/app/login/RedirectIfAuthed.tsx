import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Isolated into its own component (rather than inline in page.tsx) so the
 * dynamic `cookies()`/`searchParams` reads it depends on sit behind their
 * own Suspense boundary — the rest of the login page can render without
 * waiting on them.
 */
export async function RedirectIfAuthed({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;

  const user = await getCurrentUser();
  if (user) {
    redirect(next || "/");
  }
  return null;
}
