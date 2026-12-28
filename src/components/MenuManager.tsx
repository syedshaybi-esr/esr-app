"use client";

import { startTransition, useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveDish, toggleDish } from "@/app/actions/business";
import { createClient } from "@/lib/supabase/client";
import type { MenuItem } from "@/lib/types";
import { DishCard } from "./DishCard";
import { Modal } from "./Modal";
import { SectionHead } from "./SectionHead";
import { useToast } from "./Toast";

const TYPES = ["image/jpeg", "image/png", "image/webp"];

function DishForm({ dish, restaurantId, onDone }: { dish: Partial<MenuItem>; restaurantId: string; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveDish, null);
  const [photo, setPhoto] = useState(dish.photo_url ?? "");
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const toast = useToast();

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  function pick(file: File | undefined) {
    setUploadError(null);
    if (!file) return setPreview(null);
    if (!TYPES.includes(file.type) || file.size > 1_048_576) {
      setPreview(null);
      return setUploadError("Choose a JPG, PNG or WebP image under 1 MB.");
    }
    setPreview(URL.createObjectURL(file));
  }

  // Upload the chosen photo to Supabase storage (restaurant-images/<restaurant id>/menu/…), then save the dish.
  async function submit(form: FormData) {
    setUploadError(null);
    const file = form.get("upload") as File | null;
    form.delete("upload");
    let url = photo;
    if (file && file.size > 0) {
      if (!TYPES.includes(file.type) || file.size > 1_048_576) return setUploadError("Choose a JPG, PNG or WebP image under 1 MB.");
      setUploading(true);
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${restaurantId}/menu/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("restaurant-images").upload(path, file, { contentType: file.type });
      setUploading(false);
      if (error) return setUploadError(`Upload failed: ${error.message}`);
      url = supabase.storage.from("restaurant-images").getPublicUrl(path).data.publicUrl;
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
        <label className="field">
          Dish photo (optional · JPG, PNG or WebP, under 1 MB)
          <input name="upload" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        {shown && (
          <div className="subnav" style={{ alignItems: "center" }}>
            <img src={shown} alt="Dish preview" style={{ width: 120, height: 90, objectFit: "cover", borderRadius: 10 }} />
            {!preview && (
              <button type="button" className="outline" onClick={() => setPhoto("")}>
                Remove photo
              </button>
            )}
          </div>
        )}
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
