import { redirect } from "next/navigation";
import { sendBusinessMagicLink } from "@/app/actions/auth";
import { DevSignIn } from "@/components/DevSignIn";
import { MagicLinkForm } from "@/components/MagicLinkForm";
import { SignOutButton } from "@/components/SignOutButton";
import { getSession, getStaff } from "@/lib/auth";

export default async function BusinessLoginPage({ searchParams }: PageProps<"/business">) {
  const params = await searchParams;
  const { user } = await getSession();
  const staff = user ? await getStaff() : null;
  if (staff?.status === "active") redirect("/business/overview");

  const error =
    params.error === "no-access"
      ? "Restaurant access is unavailable for this account. Use the email your ESR administrator registered, or contact ESR."
      : typeof params.error === "string"
        ? params.error
        : null;

  return (
    <section className="login">
      <span className="label">ESR BUSINESS WORKSPACE</span>
      <h1 style={{ fontSize: 38 }}>Your restaurant, in one place.</h1>
      <p>
        Sign in with the email your ESR administrator registered for your restaurant. Manage reviews, see your offers and verify diner discounts.
      </p>
      <div className="panel">
        {error && <div className="notice">{error}</div>}
        {user && (
          <div className="notice">
            You’re signed in as <strong>{user.email}</strong>, which isn’t registered to a restaurant.{" "}
            <SignOutButton next="/business" className="link-button" label="Sign out" />
          </div>
        )}
        <MagicLinkForm action={sendBusinessMagicLink} label="Registered business email" destination="restaurant workspace" />
      </div>
      <div className="notice">Restaurant access is always through an email magic link. No password needed.</div>
      <DevSignIn next="/business/overview" defaultEmail="" />
    </section>
  );
}
