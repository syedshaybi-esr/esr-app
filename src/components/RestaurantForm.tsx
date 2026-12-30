"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { updateRestaurant } from "@/app/actions/business";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, CITIES } from "@/lib/format";
import { shrinkImage } from "@/lib/image";
import type { Restaurant } from "@/lib/types";

const MAX_PHOTOS = 10;

export function RestaurantForm({ r, readonly = false }: { r: Restaurant; readonly?: boolean }) {
  const [state, formAction, pending] = useActionState(updateRestaurant, null);
  const [images, setImages] = useState<string[]>(r.images);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Photos upload straight to Supabase storage (restaurant-images/<restaurant id>/…) as soon as they're picked; the
  // list of photo URLs is saved with the rest of the form.
  async function addPhotos(files: FileList | null) {
    const picked = Array.from(files ?? []).filter((f) => f.type.startsWith("image/"));
    if (!picked.length) return;
    setUploadError(null);
    if (images.length + picked.length > MAX_PHOTOS) return setUploadError(`You can have up to ${MAX_PHOTOS} photos.`);
    setUploading(true);
    const supabase = createClient();
    const added: string[] = [];
    try {
      for (const file of picked) {
        const blob = await shrinkImage(file);
        const path = `${r.id}/${crypto.randomUUID()}.jpg`;
        const { error } = await supabase.storage.from("restaurant-images").upload(path, blob, { contentType: "image/jpeg" });
        if (error) throw new Error(`Upload failed: ${error.message}`);
        added.push(supabase.storage.from("restaurant-images").getPublicUrl(path).data.publicUrl);
      }
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      if (added.length) setImages((list) => [...list, ...added]);
      setUploading(false);
    }
  }

  const makeCover = (src: string) => setImages((list) => [src, ...list.filter((x) => x !== src)]);
  const remove = (src: string) => setImages((list) => list.filter((x) => x !== src));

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
          <div className="field" style={{ marginTop: 18 }}>
            Photos {!readonly && <small>(the first photo is the cover on your listing)</small>}
            <div className="photo-grid">
              {images.map((src, i) => (
                <figure key={src} className="photo-tile">
                  <img src={src} alt={i === 0 ? "Cover photo" : "Restaurant photo"} />
                  {i === 0 && <span className="photo-cover">Cover</span>}
                  {!readonly && (
                    <figcaption>
                      {i > 0 && (
                        <button type="button" onClick={() => makeCover(src)}>
                          Make cover
                        </button>
                      )}
                      <button type="button" onClick={() => remove(src)} aria-label="Remove photo">
                        Remove
                      </button>
                    </figcaption>
                  )}
                </figure>
              ))}
              {!readonly && images.length < MAX_PHOTOS && (
                <label className="photo-add">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploading}
                    onChange={(e) => {
                      addPhotos(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <span>{uploading ? "Uploading…" : "+ Add photos"}</span>
                  <small>JPG, PNG or WebP</small>
                </label>
              )}
            </div>
          </div>
          {error && <p className="error-text">{error}</p>}
          {!readonly && (
            <div className="form-actions">
              <button className="primary" disabled={pending || uploading}>
                {uploading ? "Uploading photos…" : pending ? "Saving…" : "Save restaurant"}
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
