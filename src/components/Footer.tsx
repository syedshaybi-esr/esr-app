"use client";

import Link from "next/link";
import { EsrLogo } from "./EsrLogo";
import { usePathname } from "next/navigation";
import { FACEBOOK_GROUP, INSTAGRAM } from "@/lib/social";

const Arrow = () => (
  <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 7h10v10" />
    <path d="M7 17 17 7" />
  </svg>
);

export const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
    <path d="M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.3c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2H7.5v3.6h2.8V22H14v-9.9h2.8l.4-3.6H14Z" />
  </svg>
);

export const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const groups: { title: string; links: [string, string, boolean?][] }[] = [
  {
    title: "Explore",
    links: [
      ["/", "Discover"],
      ["/feed", "Foodie feed"],
      ["/saved", "Saved restaurants"],
      ["/vouchers", "My discounts"],
    ],
  },
  {
    title: "ESR",
    links: [
      ["/about", "About us"],
      ["/how-it-works", "How it works"],
      ["/contact", "Contact us"],
      ["/contact#partners", "Partner with ESR"],
    ],
  },
  {
    title: "Community",
    links: [
      [FACEBOOK_GROUP, "Facebook group", true],
      [INSTAGRAM, "Instagram", true],
    ],
  },
];

export function Footer() {
  const pathname = usePathname();
  // The restaurant workspace has its own chrome; the footer is for diners.
  if (pathname === "/business" || pathname.startsWith("/business/")) return null;

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-cta">
          <div className="footer-glow" aria-hidden="true" />
          <span className="label">GOOD FOOD. GREAT COMPANY.</span>
          <h2>Your next great meal is waiting.</h2>
          <p>Partner restaurants across Lahore · 10–35% off for ESR members</p>
          <div className="footer-cta-actions">
            <Link className="primary" href="/">
              Explore restaurants →
            </Link>
            <a className="footer-ghost" href={FACEBOOK_GROUP} target="_blank" rel="noopener noreferrer">
              <FacebookIcon /> Join the ESR group
            </a>
          </div>
        </div>

        <div className="footer-grid">
          <div className="footer-brand">
            <Link href="/" className="logo" aria-label="ESR home">
        <EsrLogo />
      </Link>
            <p>A Lahore food community. Discover local restaurants, share an honest review and enjoy a discount on your next meal.</p>
            <div className="footer-social">
              <a href={FACEBOOK_GROUP} target="_blank" rel="noopener noreferrer" aria-label="ESR on Facebook">
                <FacebookIcon />
              </a>
              <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" aria-label="ESR on Instagram">
                <InstagramIcon />
              </a>
            </div>
          </div>
          {groups.map((g) => (
            <nav key={g.title} aria-label={g.title}>
              <h3>{g.title}</h3>
              <ul>
                {g.links.map(([href, label, external]) => (
                  <li key={href}>
                    {external ? (
                      <a href={href} target="_blank" rel="noopener noreferrer">
                        {label} <Arrow />
                      </a>
                    ) : (
                      <Link href={href}>{label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="footer-bottom">
          <span>© ESR · Eat Sleep Repeat. All rights reserved.</span>
          <span>Lahore, Pakistan · Pakistani dining, better together</span>
        </div>
      </div>
    </footer>
  );
}
