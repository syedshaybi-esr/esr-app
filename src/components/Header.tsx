import Link from "next/link";
import { getSession, getStaff } from "@/lib/auth";
import { firstName } from "@/lib/format";
import { HeaderNav } from "./HeaderNav";
import { NotificationsButton } from "./NotificationsButton";

export async function Header() {
  const { user, profile } = await getSession();
  const staff = user ? await getStaff() : null;
  const name = profile?.full_name || user?.email || "";

  return (
    <header>
      <Link href="/" className="logo">
        esr<span style={{ color: "#ceaa58" }}>.</span>
        <small>EAT SLEEP REPEAT</small>
      </Link>
      <HeaderNav />
      <NotificationsButton signedIn={!!user} />
      <Link className="outline" href={staff?.status === "active" ? "/business/overview" : "/business"}>
        Business workspace ↗
      </Link>
      <Link className="primary" href={user ? "/account" : "/login"}>
        {user ? `${firstName(name)} · Account` : "Login / Sign up"}
      </Link>
    </header>
  );
}
