import "server-only";

/**
 * Whether Google sign-in is switched on in Supabase (Authentication → Sign In / Providers → Google).
 * The Google button only shows when it is, so it appears by itself once the provider is enabled.
 */
export async function googleSignInEnabled(): Promise<boolean> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return false;
    const settings = (await res.json()) as { external?: Record<string, boolean> };
    return settings.external?.google === true;
  } catch {
    return false;
  }
}
