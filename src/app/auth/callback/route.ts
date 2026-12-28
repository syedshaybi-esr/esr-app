import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/format";

/**
 * Handles both magic links and Google OAuth.
 *  - PKCE flow (default): ?code=...
 *  - Token-hash email templates: ?token_hash=...&type=magiclink
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNext(searchParams.get("next"));
  const isBusiness = next.startsWith("/business");
  const loginPage = isBusiness ? "/business" : "/login";

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const supabase = await createClient();

  let error: string | null = searchParams.get("error_description");
  if (!error && code) {
    ({ error } = await supabase.auth.exchangeCodeForSession(code).then((r) => ({ error: r.error?.message ?? null })));
  } else if (!error && tokenHash && type) {
    ({ error } = await supabase.auth
      .verifyOtp({ token_hash: tokenHash, type })
      .then((r) => ({ error: r.error?.message ?? null })));
  } else if (!error) {
    error = "This sign-in link is invalid.";
  }

  if (error) {
    return NextResponse.redirect(`${origin}${loginPage}?error=${encodeURIComponent(error)}`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("status").eq("id", user!.id).maybeSingle();
  if (profile?.status === "suspended") {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}${loginPage}?error=${encodeURIComponent("This account is suspended. Contact ESR.")}`);
  }

  if (isBusiness) {
    const { data: staff } = await supabase
      .from("restaurant_staff")
      .select("status")
      .eq("email", (user!.email || "").toLowerCase())
      .maybeSingle();
    if (staff?.status !== "active") {
      return NextResponse.redirect(`${origin}/business?error=no-access`);
    }
  }

  return NextResponse.redirect(`${origin}${next}`);
}
