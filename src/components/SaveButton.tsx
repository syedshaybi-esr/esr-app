"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleSaved } from "@/app/actions/diner";
import { useToast } from "./Toast";

export function SaveButton({
  restaurantId,
  initialSaved,
  variant = "icon",
}: {
  restaurantId: string;
  initialSaved: boolean;
  variant?: "icon" | "outline";
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();

  function onClick() {
    start(async () => {
      const result = await toggleSaved(restaurantId);
      if (!result.ok) {
        if (result.error === "login") router.push("/login?next=" + encodeURIComponent(location.pathname));
        else toast(result.error);
        return;
      }
      setSaved(!!result.saved);
      toast(result.saved ? "Saved to your shortlist." : "Removed from your shortlist.");
    });
  }

  if (variant === "outline") {
    return (
      <button type="button" className="outline" onClick={onClick} disabled={pending} aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save restaurant"}>
        {saved ? "♥ Saved" : "♡ Save"}
      </button>
    );
  }
  return (
    <button type="button" className="save" aria-label={saved ? "Remove from saved" : "Save restaurant"} aria-pressed={saved} onClick={onClick} disabled={pending}>
      {saved ? "♥" : "♡"}
    </button>
  );
}
