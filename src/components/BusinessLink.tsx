"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Header link to the restaurant workspace, hidden while already inside it. */
export function BusinessLink({ href }: { href: string }) {
  const pathname = usePathname();
  if (pathname === "/business" || pathname.startsWith("/business/")) return null;
  return (
    <Link className="outline" href={href}>
      Business workspace ↗
    </Link>
  );
}
