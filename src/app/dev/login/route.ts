import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { safeNext } from "@/lib/format";

/**
 * DEVELOPMENT ONLY: sign in as any email without sending a magic-link email.
 * Generates a real magic-link token with the service role and hands it to /auth/callback,
 * so the normal checks (suspension, restaurant access) still apply. Returns 404 in production.
 */
export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV !== "development") {
    return new NextResponse("Not found", { status: 404 });
  }

  const { searchParams, origin } = request.nextUrl;
  const email = (searchParams.get("email") || "").trim().toLowerCase();
  const next = safeNext(searchParams.get("next"), "/");
  const back = next.startsWith("/business") ? "/business" : "/login";
  if (!email) return NextResponse.redirect(`${origin}${back}?error=${encodeURIComponent("Enter an email.")}`);

  const { data, error } = await createAdminClient().auth.admin.generateLink({ type: "magiclink", email });
  if (error || !data.properties?.hashed_token) {
    return NextResponse.redirect(`${origin}${back}?error=${encodeURIComponent(error?.message || "Could not create a sign-in link.")}`);
  }

  const url = new URL("/auth/callback", origin);
  url.searchParams.set("token_hash", data.properties.hashed_token);
  // New users get a "signup" token, existing users a "magiclink" token.
  url.searchParams.set("type", data.properties.verification_type);
  url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}
