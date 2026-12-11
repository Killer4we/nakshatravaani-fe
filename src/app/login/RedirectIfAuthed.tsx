type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Retained as a compatibility component; login routing is now handled by
 * the Edge proxy and no Firebase Admin code is loaded by the login route.
 */
export async function RedirectIfAuthed({ searchParams }: { searchParams: SearchParams }) {
  await searchParams;
  return null;
}
