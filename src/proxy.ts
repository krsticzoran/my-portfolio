import { type NextRequest, NextResponse } from "next/server";

import { isSlug } from "@/lib/slug";

// Runs before the case study page. A segment that can't be a slug (an injection attempt, random
// junk) gets the 404 page right away: the page never runs, so there is no Sanity request and no
// new cache entry for it. A well-formed slug with no article still reaches the page, which shows
// its own 404.
export function proxy(request: NextRequest) {
  const slug = request.nextUrl.pathname.split("/")[2] ?? "";
  if (isSlug(slug)) return NextResponse.next();

  // No route exists at this path, so Next renders the not-found page with a 404 status, while the
  // visitor keeps seeing the URL they asked for
  return NextResponse.rewrite(new URL("/not-found-rewrite", request.url));
}

// Only /case-studies/<one segment>: without a matcher, proxy would run for every request,
// including scripts, styles and images
export const config = { matcher: "/case-studies/:slug" };
