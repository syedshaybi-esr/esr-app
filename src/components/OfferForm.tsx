"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveOffer } from "@/app/actions/business";
import { todayPKT } from "@/lib/format";
import type { Offer } from "@/lib/types";

export function OfferForm({ offer, restaurantName }: { offer?: Offer; restaurantName: string }) {
  const [state, action, pending] = useActionState(saveOffer, null);
  const o = offer;
  return (
    <div className="panel">
      <form action={action}>
        <input type="hidden" name="id" value={o?.id || ""} />
        <div className="formgrid">
          <label className="field">
            Restaurant
            <input value={restaurantName} readOnly />
          </label>
          <label className="field">
            Offer title *
            <input name="title" required defaultValue={o?.title} />
          </label>
          <label className="field">
            Discount (%) *
            <input name="discount_percent" type="number" required min={1} max={90} defaultValue={o?.discount_percent ?? 20} />
          </label>
          <label className="field">
            Minimum bill (PKR)
            <input name="min_bill" type="number" required min={0} defaultValue={o?.min_bill ?? 0} />
          </label>
          <label className="field">
            Maximum discount (PKR)
            <input name="max_discount" type="number" required min={1} defaultValue={o?.max_discount ?? 2500} />
          </label>
          <label className="field">
            Status
            <select name="status" defaultValue={o?.status ?? "active"}>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
            </select>
          </label>
          <label className="field">
            Valid from *
            <input name="start_date" type="date" required defaultValue={o?.start_date ?? todayPKT()} />
          </label>
          <label className="field">
            Valid until (leave empty for no end date)
            <input name="end_date" type="date" defaultValue={o?.end_date ?? ""} />
          </label>
          <label className="field">
            Available days and times
            <input name="available_days" required defaultValue={o?.available_days ?? "Every day · Restaurant opening hours"} />
          </label>
          <label className="field wide">
            Terms and exclusions *
            <textarea name="terms" required defaultValue={o?.terms ?? "Dine-in only. Cannot be combined with other promotions."} />
          </label>
        </div>
        <div className="notice">Diners submit a review before receiving a code. Restaurant staff verify the code and enter the bill to calculate savings.</div>
        {state && !state.ok && <p className="error-text">{state.error}</p>}
        <div className="form-actions">
          <button className="primary" disabled={pending}>
            {o ? "Save changes" : "Publish offer"}
          </button>
          <Link className="outline" href="/business/offers">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
