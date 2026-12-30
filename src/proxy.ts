import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "mpsc_session";
const SESSION_FORMAT_REGEX = /^[a-zA-Z0-9_]+\.[a-f0-9]{64}$/;

/**
 * Optimistic Next.js 16 proxy protection for student and admin routes.
 * Redirects unauthenticated visitors before protected shells render; full HMAC,
 * MongoDB session, email verification, and RBAC checks run in node API handlers.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const rawCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!rawCookie || !SESSION_FORMAT_REGEX.test(rawCookie)) {
    const authUrl = new URL("/auth", request.url);
    if (pathname.startsWith("/") && !pathname.startsWith("//")) {
      authUrl.searchParams.set("next", `${pathname}${search}`);
    }
    return NextResponse.redirect(authUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/ayushi-aim/:path*",
    "/dashboard/:path*",
    "/today/:path*",
    "/my-plan/:path*",
    "/weightage/:path*",
    "/timesheet/:path*",
    "/study-history/:path*",
    "/calendar/:path*",
    "/syllabus/:path*",
    "/learning/:path*",
    "/practice/:path*",
    "/revision/:path*",
    "/mock-tests/:path*",
    "/tests/:path*",
    "/pyq/:path*",
    "/mains/:path*",
    "/mistakes/:path*",
    "/performance/:path*",
    "/ai-coach/:path*",
    "/ai-tutor/:path*",
    "/bookmarks/:path*",
    "/notes/:path*",
    "/my-notes/:path*",
    "/settings/:path*",
    "/subscription/:path*",
    "/support/:path*",
    "/admin/:path*",
    "/polity/:path*",
    "/history/:path*",
    "/geography/:path*",
    "/economy/:path*",
    "/science/:path*",
    "/environment/:path*",
    "/aptitude/:path*",
    "/current-affairs/:path*",
    "/english/:path*",
    "/marathi/:path*",
    "/results/:path*",
    "/study/:path*",
    "/exams/:path*",
    "/exam-guide/:path*",
    "/onboarding/:path*",
    "/pricing/:path*",
    "/docs/:path*",
  ],
};
