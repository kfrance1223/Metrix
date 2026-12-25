import { NextResponse, type NextRequest } from "next/server";
import { updateSupabaseSession } from "./lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();

  const { user } = await updateSupabaseSession(request, response);

  const pathname = request.nextUrl.pathname;

  const isAuthCallback = pathname.startsWith("/auth");
  const isLoginPage = pathname === "/login";

  if (!user && !isAuthCallback && !isLoginPage) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (user && isLoginPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return response;
}

// Everything except Next.js internals and static metadata files.
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
