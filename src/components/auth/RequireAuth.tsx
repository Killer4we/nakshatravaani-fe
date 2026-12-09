import type { ReactNode } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

export async function RequireAuth({
  nextPath,
  children,
}: {
  nextPath: string;
  children: ReactNode;
}) {
  await connection();
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return <>{children}</>;
}
