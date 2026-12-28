import { redirect } from "next/navigation";
import { sendDinerMagicLink, signInWithGoogle } from "@/app/actions/auth";
import { DevSignIn } from "@/components/DevSignIn";
import { MagicLinkForm } from "@/components/MagicLinkForm";
import { getSession } from "@/lib/auth";
import { safeNext } from "@/lib/format";
import { googleSignInEnabled } from "@/lib/providers";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : undefined, "/");
  const error = typeof params.error === "string" ? params.error : null;
  const { user } = await getSession();
  if (user) redirect(next === "/" ? "/account" : next);

  const google = await googleSignInEnabled();

  return (
    <section className="login">
      <span className="label">ESR PAKISTAN</span>
      <h1 style={{ fontSize: 44 }}>Welcome to the table.</h1>
      <p>Sign in or create your account with an email link. No password needed.</p>
      <div className="panel">
        {error && <div className="notice">{error}</div>}
        <MagicLinkForm action={sendDinerMagicLink} label="Email address" next={next} destination="account" />
        {google && (
          <>
            <p style={{ textAlign: "center" }}>or</p>
            <form action={signInWithGoogle}>
              <input type="hidden" name="next" value={next} />
              <button className="outline" style={{ width: "100%" }}>
                <span className="google-icon">G</span> &nbsp; Continue with Google
              </button>
            </form>
          </>
        )}
        <p style={{ fontSize: 12 }}>
          Restaurant teams: use the <a href="/business" style={{ textDecoration: "underline" }}>Business workspace</a> with the email address
          registered by your ESR admin.
        </p>
      </div>
      <DevSignIn next={next} defaultEmail="diner@esr.test" />
    </section>
  );
}
