"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { shrinkImage } from "@/lib/image";

const MAX_PHOTOS = 10;

/**
 * A restaurant's photos as tiles; the first is the cover. New photos are shrunk in the browser (the bucket takes
 * files under 1 MB) and uploaded to restaurant-images/<restaurant id>/ as soon as they're picked. `onChange` gets
 * the new list; it can return an error message (e.g. when it saves straight away and the save fails).
 */
export function PhotoManager({
  restaurantId,
  images,
  onChange,
  busy = false,
  hint,
}: {
  restaurantId: string;
  images: string[];
  onChange: (next: string[]) => void | Promise<string | null | void>;
  busy?: boolean;
  hint?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const working = busy || uploading;

  async function apply(next: string[]) {
    setError(null);
    const problem = await onChange(next);
    if (problem) setError(problem);
  }

  async function uploadAll(files: FileList | null): Promise<string[]> {
    const picked = Array.from(files ?? []).filter((f) => f.type.startsWith("image/"));
    const supabase = createClient();
    const urls: string[] = [];
    setUploading(true);
    try {
      for (const file of picked) {
        const blob = await shrinkImage(file);
        const path = `${restaurantId}/${crypto.randomUUID()}.jpg`;
        const { error: e } = await supabase.storage.from("restaurant-images").upload(path, blob, { contentType: "image/jpeg" });
        if (e) throw new Error(`Upload failed: ${e.message}`);
        urls.push(supabase.storage.from("restaurant-images").getPublicUrl(path).data.publicUrl);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
    return urls;
  }

  async function add(files: FileList | null) {
    setError(null);
    if (images.length + (files?.length ?? 0) > MAX_PHOTOS) return setError(`You can have up to ${MAX_PHOTOS} photos.`);
    const urls = await uploadAll(files);
    if (urls.length) await apply([...images, ...urls]);
  }

  // Upload one photo and make it the cover; the old cover stays in the gallery.
  async function changeCover(files: FileList | null) {
    setError(null);
    if (images.length >= MAX_PHOTOS) return setError(`You can have up to ${MAX_PHOTOS} photos. Remove one first.`);
    const [url] = await uploadAll(files);
    if (url) await apply([url, ...images]);
  }

  const picker = (label: string, onPick: (f: FileList | null) => void, multiple = false) => (
    <>
      <input
        type="file"
        accept="image/*"
        multiple={multiple}
        disabled={working}
        onChange={(e) => {
          onPick(e.target.files);
          e.target.value = "";
        }}
      />
      {label}
    </>
  );

  return (
    <div className="field">
      Photos {hint && <small>({hint})</small>}
      <div className="photo-grid">
        {images.map((src, i) => (
          <figure key={src} className="photo-tile">
            <img src={src} alt={i === 0 ? "Cover photo" : "Restaurant photo"} />
            {i === 0 && <span className="photo-cover">Cover</span>}
            <figcaption>
              {i === 0 ? (
                <label className="photo-change">{picker("Change cover", changeCover)}</label>
              ) : (
                <button type="button" disabled={working} onClick={() => apply([src, ...images.filter((x) => x !== src)])}>
                  Make cover
                </button>
              )}
              {images.length > 1 && (
                <button type="button" disabled={working} aria-label="Remove photo" onClick={() => apply(images.filter((x) => x !== src))}>
                  Remove
                </button>
              )}
            </figcaption>
          </figure>
        ))}
        {images.length < MAX_PHOTOS && (
          <label className="photo-add">
            {picker("", add, true)}
            <span>{uploading ? "Uploading…" : busy ? "Saving…" : "+ Add photos"}</span>
            <small>JPG, PNG or WebP</small>
          </label>
        )}
      </div>
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
