"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { claimOffer } from "@/app/actions/diner";
import type { Offer } from "@/lib/types";
import { Modal } from "./Modal";
import { useToast } from "./Toast";

export function ClaimButton({ offer, restaurantName, signedIn }: { offer: Offer; restaurantName: string; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(claimOffer, null);
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    if (state?.ok) toast("Review posted. Your code is ready.");
  }, [state, toast]);

  function start() {
    if (!signedIn) {
      toast("Sign in as a diner to avail a discount.");
      router.push("/login?next=" + encodeURIComponent(location.pathname));
      return;
    }
    setOpen(true);
  }

  return (
    <>
      <button type="button" className="primary" onClick={start}>
        Avail discount →
      </button>
      <Modal open={open} onClose={() => setOpen(false)}>
        <span className="label">
          {restaurantName} · {offer.discount_percent}% OFF
        </span>
        {state?.ok ? (
          <>
            <div className="progress">
              <span>1. Review your meal</span>
              <span className="active">2. Get your code</span>
            </div>
            <h2>Your discount code</h2>
            <div className="code" style={{ overflowWrap: "anywhere" }}>
              {state.code}
            </div>
            <p>Show this code to the restaurant team to apply your discount. It’s valid for one hour, and you can find it again under My discounts.</p>
            <button type="button" className="primary" onClick={() => setOpen(false)}>
              Done
            </button>
          </>
        ) : (
          <>
            <div className="progress">
              <span className="active">1. Review your meal</span>
              <span>2. Get your code</span>
            </div>
            <h2>How was your meal?</h2>
            <p>Share your honest experience, then show your code to the restaurant team.</p>
            <form action={action}>
              <input type="hidden" name="offerId" value={offer.id} />
              <div className="formgrid">
                <label className="field">
                  Overall rating
                  <select name="rating" required defaultValue="">
                    <option value="">Select rating</option>
                    <option value="5">5 · Excellent</option>
                    <option value="4">4 · Good</option>
                    <option value="3">3 · Okay</option>
                    <option value="2">2 · Below expectations</option>
                    <option value="1">1 · Poor</option>
                  </select>
                </label>
              </div>
              <label className="field" style={{ marginTop: 15 }}>
                Your experience
                <textarea name="body" required minLength={10} placeholder="What should other diners know?" />
              </label>
              <p style={{ fontSize: 12 }}>{offer.terms}</p>
              {state && !state.ok && <p className="error-text">{state.error}</p>}
              <button className="primary" disabled={pending}>
                {pending ? "Submitting…" : "Submit review & get code →"}
              </button>
            </form>
          </>
        )}
      </Modal>
    </>
  );
}
