"use client";

import { startTransition, useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveDish, toggleDish } from "@/app/actions/business";
import { shrinkImage } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";
import type { MenuItem } from "@/lib/types";
import { DishCard } from "./DishCard";
import { Modal } from "./Modal";
import { SectionHead } from "./SectionHead";
import { useToast } from "./Toast";

function DishForm({ dish, restaurantId, onDone }: { dish: Partial<MenuItem>; restaurantId: string; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveDish, null);
  const [photo, setPhoto] = useState(dish.photo_url ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const toast = useToast();

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  function pick(picked: File | undefined) {
    setUploadError(null);
    if (!picked) return;
    if (!picked.type.startsWith("image/")) return setUploadError("Choose a photo (JPG, PNG or WebP).");
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
  }

  function clearPhoto() {
    setFile(null);
    setPreview(null);
    setPhoto("");
  }

  // Shrink the chosen photo, upload it to Supabase storage (restaurant-images/<restaurant id>/menu/…), then save.
  async function submit(form: FormData) {
    setUploadError(null);
    let url = photo;
    if (file) {
      setUploading(true);
      try {
        const blob = await shrinkImage(file);
        const supabase = createClient();
        const path = `${restaurantId}/menu/${crypto.randomUUID()}.jpg`;
        const { error } = await supabase.storage.from("restaurant-images").upload(path, blob, { contentType: "image/jpeg" });
        if (error) throw new Error(`Upload failed: ${error.message}`);
        url = supabase.storage.from("restaurant-images").getPublicUrl(path).data.publicUrl;
      } catch (e) {
        return setUploadError(e instanceof Error ? e.message : "Upload failed.");
      } finally {
        setUploading(false);
      }
    }
    form.set("photo_url", url);
    startTransition(() => action(form));
  }

  const shown = preview || photo;
  const error = uploadError || (state && !state.ok ? state.error : null);
  useEffect(() => {
    if (state?.ok) {
      toast(state.message || "Dish saved.");
      onDone();
    }
  }, [state, toast, onDone]);

  return (
    <>
      <h2>{dish.id ? "Edit dish" : "Add dish"}</h2>
      <form action={submit}>
        <input type="hidden" name="id" value={dish.id || ""} />
        <label className="field">
          Dish name
          <input name="name" required maxLength={100} defaultValue={dish.name} />
        </label>
        <label className="field">
          Category
          <input name="category" required maxLength={60} defaultValue={dish.category} />
        </label>
        <label className="field">
          Price (PKR)
          <input name="price" type="number" required min={0} defaultValue={dish.price} />
        </label>
        <div className="field">
          Dish photo (optional)
          <div className="photo-grid photo-grid-single">
            {shown ? (
              <figure className="photo-tile">
                <img src={shown} alt="Dish preview" />
                <figcaption>
                  <label className="photo-change">
                    Change
                    <input type="file" accept="image/*" onChange={(e) => pick(e.target.files?.[0])} />
                  </label>
                  <button type="button" onClick={clearPhoto}>
                    Remove
                  </button>
                </figcaption>
              </figure>
            ) : (
              <label className="photo-add">
                <input type="file" accept="image/*" onChange={(e) => pick(e.target.files?.[0])} />
                <span>+ Add photo</span>
                <small>JPG, PNG or WebP</small>
              </label>
            )}
          </div>
        </div>
        <label className="field">
          Description
          <textarea name="description" maxLength={400} defaultValue={dish.description ?? ""} />
        </label>
        {error && <p className="error-text">{error}</p>}
        <button className="primary" disabled={pending || uploading}>
          {uploading ? "Uploading photo…" : pending ? "Saving…" : "Save dish"}
        </button>
      </form>
    </>
  );
}

export function MenuManager({ dishes, restaurantId }: { dishes: MenuItem[]; restaurantId: string }) {
  const [editing, setEditing] = useState<Partial<MenuItem> | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();

  const close = () => {
    setEditing(null);
    router.refresh();
  };

  return (
    <>
      <SectionHead
        kicker="MY RESTAURANT"
        title="Menu"
        action={
          <button type="button" className="primary" onClick={() => setEditing({})}>
            ＋ Add dish
          </button>
        }
      />
      {dishes.length ? (
        dishes.map((dish) => (
          <div key={dish.id}>
            <DishCard dish={dish} />
            <div className="subnav">
              <button type="button" className="outline" onClick={() => setEditing(dish)}>
                ✎ Edit dish
              </button>
              <button
                type="button"
                className="outline"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const r = await toggleDish(dish.id);
                    if (!r.ok) toast(r.error);
                    router.refresh();
                  })
                }
              >
                {dish.available ? "Mark unavailable" : "Mark available"}
              </button>
              <span className="status">{dish.available ? "Available" : "Unavailable"}</span>
            </div>
          </div>
        ))
      ) : (
        <p className="empty">Add your first dish to show it on your restaurant page.</p>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)}>
        {editing && <DishForm key={editing.id || "new"} dish={editing} restaurantId={restaurantId} onDone={close} />}
      </Modal>
    </>
  );
}
