"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { updateRestaurant } from "@/app/actions/business";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, CITIES } from "@/lib/format";
import type { Restaurant } from "@/lib/types";

const TYPES = ["image/jpeg", "image/png", "image/webp"];

export function RestaurantForm({ r, readonly = false }: { r: Restaurant; readonly?: boolean }) {
  const [state, formAction, pending] = useActionState(updateRestaurant, null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  async function submit(form: FormData) {
    setUploadError(null);
    const files = (form.getAll("uploads") as File[]).filter((f) => f.size > 0);
    form.delete("uploads");
    if (files.length > 5 || files.some((f) => f.size > 1_048_576 || !TYPES.includes(f.type))) {
      return setUploadError("Upload up to 5 JPG, PNG or WebP images, each under 1 MB.");
    }
    if (files.length) {
      setUploading(true);
      const supabase = createClient();
      const urls: string[] = [];
      for (const file of files) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${r.id}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from("restaurant-images").upload(path, file, { contentType: file.type });
        if (error) {
          setUploading(false);
          return setUploadError(`Upload failed: ${error.message}`);
        }
        urls.push(supabase.storage.from("restaurant-images").getPublicUrl(path).data.publicUrl);
      }
      setUploading(false);
      const existing = String(form.get("images") || "").trim();
      form.set("images", [existing, ...urls].filter(Boolean).join("\n"));
    }
    startTransition(() => formAction(form));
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
            <label className="field wide">
              Image URLs (one HTTPS URL per line)
              <textarea name="images" defaultValue={r.images.join("\n")} />
            </label>
            {!readonly && (
              <label className="field wide">
                Upload restaurant images (up to 5, 1 MB each)
                <input name="uploads" type="file" accept="image/png,image/jpeg,image/webp" multiple />
              </label>
            )}
          </div>
          <div className="gallery" style={{ margin: "18px 0" }}>
            {r.images.map((src) => (
              <img key={src} src={src} alt="Restaurant image" />
            ))}
          </div>
          {error && <p className="error-text">{error}</p>}
          {!readonly && (
            <div className="form-actions">
              <button className="primary" disabled={pending || uploading}>
                {uploading ? "Uploading images…" : pending ? "Saving…" : "Save restaurant"}
              </button>
              <Link className="outline" href="/business/restaurant">
                Cancel
              </Link>
            </div>
          )}
        </fieldset>
      </form>
    </div>
  );
}
