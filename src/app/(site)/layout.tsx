import { Suspense } from "react";
import Link from "next/link";
import { EsrLogo } from "@/components/EsrLogo";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

function HeaderFallback() {
  return (
    <header>
      <Link href="/" className="logo" aria-label="ESR home">
        <EsrLogo />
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
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </>
  );
}
