import { Suspense } from "react";
import Link from "next/link";
import { Header } from "@/components/Header";

function HeaderFallback() {
  return (
    <header>
      <Link href="/" className="logo">
        esr<span style={{ color: "#ceaa58" }}>.</span>
        <small>EAT SLEEP REPEAT</small>
      </Link>
      <nav />
    </header>
  );
}

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main className="wrap">{children}</main>
      <div className="demo">Pakistani dining, better together · ESR Pakistan</div>
    </>
  );
}
