"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS: [string, string][] = [
  ["/business/overview", "Overview"],
  ["/business/verify", "Verify code"],
  ["/business/restaurant", "My restaurant"],
  ["/business/menu", "Menu"],
  ["/business/offers", "My offers"],
  ["/business/discounts", "Discounts"],
  ["/business/reviews", "Reviews"],
];

export function PortalSidebar() {
  const pathname = usePathname();
  return (
    <aside className="sidebar">
      <p className="label" style={{ color: "#f4b6b9" }}>
        RESTAURANT PORTAL
      </p>
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} className={pathname === href || pathname.startsWith(href + "/") ? "active" : ""}>
          {label}
        </Link>
      ))}
      <form action="/auth/signout" method="post">
        <input type="hidden" name="next" value="/business" />
        <button className="link-button">Sign out</button>
      </form>
    </aside>
  );
}
