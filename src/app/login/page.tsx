import { Suspense } from "react";
import { RedirectIfAuthed } from "./RedirectIfAuthed";
import { LoginScreen } from "./LoginScreen";

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <>
      <Suspense fallback={null}>
        <RedirectIfAuthed searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <LoginScreen />
      </Suspense>
    </>
  );
}
