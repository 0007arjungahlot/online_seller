/**
 * Minimal type shims for Deno globals so the Node/TypeScript LSP doesn't
 * error on these files. The Deno runtime provides all of this natively when
 * the edge functions are deployed — these declarations are IDE-only.
 */

// ── Deno namespace ────────────────────────────────────────────────────────────
declare namespace Deno {
  /** Typed access to environment variables. */
  const env: {
    get(key: string): string | undefined;
  };

  /**
   * Starts an HTTP server. The handler receives a standard Web API `Request`
   * and must return a `Response` (or a Promise of one).
   */
  function serve(
    handler: (req: Request) => Response | Promise<Response>,
  ): void;
}

// ── JSR module alias ──────────────────────────────────────────────────────────
// The `jsr:` specifier is Deno-only. We declare the module here so the TS LSP
// resolves the import without needing the Deno extension.  The types used at
// call sites (createClient, SupabaseClient, AuthError, etc.) are inferred from
// the return values, so `any` at this boundary is safe.
declare module 'jsr:@supabase/supabase-js@2' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export const createClient: (...args: any[]) => any;
}
