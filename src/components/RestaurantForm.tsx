"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { saveRestaurantPhotos, updateRestaurant } from "@/app/actions/business";
import { CATEGORIES, CITIES } from "@/lib/format";
import type { Restaurant } from "@/lib/types";
import { PhotoManager } from "./PhotoManager";
import { useToast } from "./Toast";

export function RestaurantForm({ r, readonly = false }: { r: Restaurant; readonly?: boolean }) {
  const [state, formAction, pending] = useActionState(updateRestaurant, null);
  const [images, setImages] = useState<string[]>(r.images);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const toast = useToast();

  // On the read-only My restaurant page, photo changes save straight away.
  function savePhotos(next: string[]): Promise<string | null> {
    return new Promise((resolve) =>
      startSaving(async () => {
        const res = await saveRestaurantPhotos(next);
        if (res.ok) {
          setImages(next);
          toast(res.message || "Photos saved.");
        }
        resolve(res.ok ? null : res.error);
      }),
    );
  }

  function submit(form: FormData) {
    setUploadError(null);
    if (!images.length) return setUploadError("Add at least one photo.");
    form.set("images", images.join("\n"));
    formAction(form);
  }

  const error = uploadError || (state && !state.ok ? state.error : null);

  return (
    <div className="panel">
      <form action={submit}>
        <fieldset disabled={readonly} style={{ border: 0, padding: 0, margin: 0 }}>
          <div className="formgrid">
            <label className="field">
              Restaurant name *
              <input name="name" required defaultValue={r.name} />
            </label>
            <label className="field">
              City *
              <select name="city" defaultValue={r.city}>
                {CITIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Area / neighbourhood *
              <input name="area" required defaultValue={r.area} />
            </label>
            <fieldset className="field wide" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend>Categories</legend>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 8 }}>
                {CATEGORIES.map((c) => (
                  <label key={c} className="chip" style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                    <input style={{ width: "auto", margin: 0 }} type="checkbox" name="categories" value={c} defaultChecked={r.categories.includes(c)} />
                    {c}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="field">
              Full street address *
              <input name="address" required defaultValue={r.address} />
            </label>
            <label className="field">
              Latitude
              <input name="lat" type="number" step="any" min={-90} max={90} defaultValue={r.lat ?? ""} />
            </label>
            <label className="field">
              Longitude
              <input name="lng" type="number" step="any" min={-180} max={180} defaultValue={r.lng ?? ""} />
            </label>
            <label className="field">
              Restaurant phone *
              <input name="phone" type="tel" required defaultValue={r.phone || "+92 "} />
            </label>
            <label className="field">
              Website
              <input name="website" type="url" placeholder="https://" defaultValue={r.website ?? ""} />
            </label>
            <label className="field">
              Contact email
              <input name="email" type="email" defaultValue={r.email ?? ""} />
            </label>
            <label className="field">
              Average spend per person (PKR)
              <input name="price_per_person" type="number" min={0} defaultValue={r.price_per_person ?? ""} />
            </label>
            <label className="field">
              Opening hours (PKT)
              <input name="hours" placeholder="e.g. 12:00–00:00" defaultValue={r.hours ?? ""} />
            </label>
            <label className="field">
              Status
              <select name="status" defaultValue={r.status}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
            <label className="field">
              Amenities
              <input name="amenities" defaultValue={r.amenities} />
            </label>
            <label className="field wide">
              Description
              <textarea name="description" required defaultValue={r.description} />
            </label>
          </div>
          {!readonly && (
            <div style={{ marginTop: 18 }}>
              <PhotoManager restaurantId={r.id} images={images} onChange={setImages} hint="the first photo is the cover on your listing" />
            </div>
          )}
          {error && <p className="error-text">{error}</p>}
          {!readonly && (
            <div className="form-actions">
              <button className="primary" disabled={pending}>
                {pending ? "Saving…" : "Save restaurant"}
              </button>
              <Link className="outline" href="/business/restaurant">
                Cancel
              </Link>
            </div>
          )}
        </fieldset>
      </form>
      {readonly && (
        <div style={{ marginTop: 18 }}>
          <PhotoManager
            restaurantId={r.id}
            images={images}
            onChange={savePhotos}
            busy={saving}
            hint="the first photo is the cover on your listing · changes save straight away"
          />
        </div>
      )}
    </div>
  );
}
