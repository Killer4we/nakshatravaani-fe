/**
 * Two different helpers on purpose:
 *
 * - `assertEnv` takes an already-read value. Use it for `NEXT_PUBLIC_*`
 *   vars, where the reference must stay as a static `process.env.NEXT_PUBLIC_X`
 *   expression (Next.js inlines those at build time; a dynamic
 *   `process.env[name]` lookup would not get inlined into the client bundle).
 * - `requireServerEnv` does the lookup itself. Only use it for server-only
 *   secrets that are read at request time, never bundled for the browser.
 */
export function assertEnv(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function requireServerEnv(name: string): string {
  return assertEnv(process.env[name], name);
}
