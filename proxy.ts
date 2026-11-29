import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export default clerkMiddleware(async (auth, request) => {
  const path = request.nextUrl.pathname;
  if (path === "/" || /^\/sign-(in|up)(\/|$)/.test(path)) return;

  const session = await auth();
  if (!session.isAuthenticated) {
    if (/^\/(api|trpc)(\/|$)/.test(path)) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    return session.redirectToSignIn({ returnBackUrl: request.url });
  }

  if ((session.factorVerificationAge?.[1] ?? -1) < 0) {
    return new NextResponse("Sign in with a second factor to continue.", { status: 403 });
  }
});

export const config = {
  // Only the framework assets and the landing page's public files skip Clerk.
  matcher: ["/((?!_next/static/|_next/image$|favicon\\.ico$|(?:next|vercel|window|globe|file)\\.svg$).*)"],
};
