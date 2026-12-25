// Access tokens expire hourly, so the session is refreshed on every request.

import { createServerClient } from "@supabase/ssr";
import { type NextRequest, type NextResponse } from "next/server";
import type { Database } from "@/types/database";

export async function updateSupabaseSession(
  request: NextRequest,
  response: NextResponse
) {
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          // Write updated cookies to BOTH the request and the response.
          // Request  — so any later middleware in the chain sees the fresh token.
          // Response — so the browser receives the refreshed cookie.
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set({ name, value, ...options });
            response.cookies.set({ name, value, ...options });
          });
        },
      },
    }
  );

  // getUser() is used deliberately instead of getSession().
  // getSession() trusts the local JWT without server-side verification;
  // getUser() hits Supabase Auth to confirm the user still exists.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { supabase, user };
}
