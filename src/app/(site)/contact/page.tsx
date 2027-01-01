import type { Metadata } from "next";
import { FacebookIcon, InstagramIcon } from "@/components/Footer";
import { FACEBOOK_GROUP, INSTAGRAM } from "@/lib/social";

export const metadata: Metadata = { title: "Contact us · ESR" };

export default function ContactPage() {
  return (
    <article className="info-page">
      <span className="label">CONTACT US</span>
      <h1>We’d love to hear from you.</h1>
      <p className="lede">Questions about a discount, feedback on a restaurant, or an idea for ESR? Message us on Facebook or Instagram.</p>

      <div className="contact-links">
        <a href={FACEBOOK_GROUP} target="_blank" rel="noopener noreferrer">
          <span className="icon">
            <FacebookIcon />
          </span>
          <span>
            <strong>Facebook group</strong>
            <small>Eat Sleep Repeat -ESR-</small>
          </span>
        </a>
        <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">
          <span className="icon">
            <InstagramIcon />
          </span>
          <span>
            <strong>Instagram</strong>
            <small>@eatsleeprepeatesr</small>
          </span>
        </a>
      </div>

      <div className="panel" id="partners">
        <span className="label">FOR RESTAURANTS</span>
        <h2>Partner with ESR</h2>
        <p>
          Own or run a restaurant in Lahore? Offer an ESR discount to reach local foodies and collect honest reviews from
          real diners. Send us a message with your restaurant’s name and location and the ESR team will get in touch.
        </p>
      </div>

      <div className="panel">
        <h2>Problem with a discount?</h2>
        <p>Tell us the restaurant name, the time of your visit and your ESR code (it starts with ESR-), and we’ll sort it out.</p>
      </div>
    </article>
  );
}
