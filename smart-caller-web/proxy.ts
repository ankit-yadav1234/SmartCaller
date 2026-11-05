import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware();

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    // Also skip Clerk public callback and auth routes so they aren't protected by middleware.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|pkpass)|sso-callback|sign-in|sign-up|clerk-sync-keyless).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
