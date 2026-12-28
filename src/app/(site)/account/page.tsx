import Link from "next/link";
import { ProfileForm } from "@/components/ProfileForm";
import { SignOutButton } from "@/components/SignOutButton";
import { getStaff, requireDiner } from "@/lib/auth";

export default async function AccountPage() {
  const { user, profile } = await requireDiner("/account");
  const staff = await getStaff();
  const name = profile?.full_name || user.email || "";

  return (
    <>
      <div className="sectionhead">
        <div>
          <span className="label">YOUR ESR ACCOUNT</span>
          <h2>Welcome, {name}.</h2>
        </div>
        <SignOutButton />
      </div>
      <div className="panel">
        <ProfileForm name={profile?.full_name || ""} phone={profile?.phone || ""} email={user.email || ""} />
      </div>
      <div className="panel">
        <h2>Your dining activity</h2>
        <div className="subnav">
          <Link className="outline" href="/my-reviews">My reviews →</Link>
          <Link className="outline" href="/vouchers">My discounts →</Link>
          <Link className="outline" href="/saved">Saved restaurants →</Link>
          {staff?.status === "active" && <Link className="outline" href="/business/overview">Restaurant workspace →</Link>}
        </div>
      </div>
    </>
  );
}
