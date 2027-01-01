import Link from "next/link";
import { EsrLogo } from "./EsrLogo";
import { getSession } from "@/lib/auth";
import { firstName } from "@/lib/format";
import { HeaderNav } from "./HeaderNav";
import { NotificationsButton } from "./NotificationsButton";

export async function Header() {
  const { user, profile } = await getSession();
  const name = profile?.full_name || user?.email || "";

  return (
    <header>
      <Link href="/" className="logo" aria-label="ESR home">
        <EsrLogo />
      </Link>
      <HeaderNav />
      <NotificationsButton signedIn={!!user} />
      <Link className="primary" href={user ? "/account" : "/login"}>
        {user ? `${firstName(name)} · Account` : "Login / Sign up"}
      </Link>
    </header>
  );
}
