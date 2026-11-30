import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export default clerkMiddleware(async (auth, request) => {
  const path = request.nextUrl.pathname;
  if (path === "/" || path === "/two-step" || /^\/sign-(in|up)(\/|$)/.test(path)) return;

  const session = await auth();
  const isApi = /^\/(api|trpc)(\/|$)/.test(path);
  if (!session.isAuthenticated) {
    if (isApi) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    // Behind the Sprite proxy request.url is the internal 0.0.0.0:8080 origin.
    const publicUrl = new URL(request.nextUrl.pathname + request.nextUrl.search, process.env.APP_URL ?? request.url);
    return session.redirectToSignIn({ returnBackUrl: publicUrl.toString() });
  }

  if ((session.factorVerificationAge?.[1] ?? -1) < 0) {
    if (isApi) {
      return NextResponse.json({ error: "Sign in with a second factor to continue." }, { status: 403 });
    }
    return NextResponse.rewrite(new URL("/two-step", request.url), { status: 403 });
  }
});

export const config = {
  // Framework assets and static files from public/ skip Clerk; everything else runs it.
  matcher: ["/((?!_next/static/|_next/image$|[^?]*\\.(?:svg|png|jpg|jpeg|webp|ico|woff2?|txt)$).*)"],
};
