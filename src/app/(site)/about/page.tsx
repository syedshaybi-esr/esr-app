import type { Metadata } from "next";
import Link from "next/link";
import { FACEBOOK_GROUP } from "@/lib/social";

export const metadata: Metadata = { title: "About us · ESR" };

export default function AboutPage() {
  return (
    <article className="info-page">
      <span className="label">ABOUT US</span>
      <h1>Eat. Sleep. Repeat.</h1>
      <p className="lede">
        ESR is a Lahore food community that began as a Facebook group of people who love eating out. Today it connects diners with
        partner restaurants across the city, from burgers and BBQ to buffets and desserts, with an exclusive discount for members.
      </p>

      <div className="panel">
        <h2>What we do</h2>
        <p>
          We partner with local restaurants so ESR members get 10–35% off on their menus. In return, restaurants get honest reviews
          and new regulars. Every discount starts with a real review, so other diners know what to expect before they go.
        </p>
      </div>

      <div className="panel">
        <h2>Why we do it</h2>
        <p>
          Good food is better shared. We want it to be easy to find a great place to eat, hear what real diners think, and save a
          little every time you go out, while helping local restaurants grow.
        </p>
      </div>

      <div className="panel">
        <h2>Join the community</h2>
        <p>
          Foodies share finds, reviews and new partner discounts in our Facebook group. You can browse every partner
          restaurant right here in the app.
        </p>
        <div className="subnav">
          <Link className="primary" href="/">
            Explore restaurants →
          </Link>
          <a className="outline" href={FACEBOOK_GROUP} target="_blank" rel="noopener noreferrer">
            Join the Facebook group ↗
          </a>
        </div>
      </div>
    </article>
  );
}
