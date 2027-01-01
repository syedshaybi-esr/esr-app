import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "How it works · ESR" };

const steps: [string, string][] = [
  ["Find a partner restaurant", "Browse restaurants on Discover and open one with an ESR discount."],
  ["Review your meal", "At the restaurant, tap Avail discount, rate your meal and write a short, honest review."],
  ["Show your code", "You get a one-time code. Show it to the restaurant team before you pay and they apply your discount."],
];

export default function HowItWorksPage() {
  return (
    <article className="info-page">
      <span className="label">HOW IT WORKS</span>
      <h1>Your discount in three steps.</h1>
      <p className="lede">Every ESR discount starts with an honest review. It takes a minute and helps other diners choose where to eat.</p>

      <div className="info-steps">
        {steps.map(([title, body], i) => (
          <div className="panel" key={title}>
            <b>{i + 1}</b>
            <h3>{title}</h3>
            <p>{body}</p>
          </div>
        ))}
      </div>

      <div className="panel">
        <h2>Good to know</h2>
        <ul>
          <li>Your code is valid for one hour after you claim it, and can be used once.</li>
          <li>You can find your codes any time under My discounts.</li>
          <li>Discounts don’t apply to deals, soft drinks, or add-ons and extras, unless the offer says otherwise.</li>
          <li>Some offers have their own terms, such as a minimum bill or specific days. Check the offer before you claim it.</li>
          <li>The restaurant team verifies your code before applying the saving.</li>
        </ul>
      </div>

      <div className="panel">
        <h2>Frequently asked questions</h2>
        <h3>Do I need an account?</h3>
        <p>Yes. Sign in with Google or your email so we can link your review and your code to you.</p>
        <h3>Does ESR cost anything?</h3>
        <p>No. Browsing restaurants and claiming discounts is free for diners.</p>
        <h3>What if a restaurant doesn’t accept my code?</h3>
        <p>
          Please <Link href="/contact">contact us</Link> with the restaurant name and your code, and we’ll look into it.
        </p>
      </div>

      <Link className="primary" href="/">
        Find a restaurant →
      </Link>
    </article>
  );
}
