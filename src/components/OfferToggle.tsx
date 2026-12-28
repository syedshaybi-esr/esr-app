"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleOffer } from "@/app/actions/business";
import { useToast } from "./Toast";

export function OfferToggle({ id, active }: { id: string; active: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  return (
    <button
      type="button"
      className="outline"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await toggleOffer(id);
          if (!r.ok) toast(r.error);
          router.refresh();
        })
      }
    >
      {active ? "Pause" : "Activate"}
    </button>
  );
}
