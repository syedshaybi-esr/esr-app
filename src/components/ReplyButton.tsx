"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { replyToReview } from "@/app/actions/business";
import { Modal } from "./Modal";
import { useToast } from "./Toast";

function ReplyForm({ id, reply, onDone }: { id: string; reply: string; onDone: () => void }) {
  const [state, action, pending] = useActionState(replyToReview, null);
  const toast = useToast();
  useEffect(() => {
    if (state?.ok) {
      toast(state.message || "Saved");
      onDone();
    }
  }, [state, toast, onDone]);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <label className="field">
        Public response
        <textarea name="reply" required defaultValue={reply} />
      </label>
      {state && !state.ok && <p className="error-text">{state.error}</p>}
      <p>
        <button className="primary" disabled={pending}>
          Publish response
        </button>
      </p>
    </form>
  );
}

export function ReplyButton({ id, name, reply }: { id: string; name: string; reply: string | null }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <>
      <button type="button" className="outline" onClick={() => setOpen(true)}>
        {reply ? "Edit response" : "Respond to review"}
      </button>
      <Modal open={open} onClose={() => setOpen(false)}>
        <h2>Respond to {name}</h2>
        {open && (
          <ReplyForm
            id={id}
            reply={reply || ""}
            onDone={() => {
              setOpen(false);
              router.refresh();
            }}
          />
        )}
      </Modal>
    </>
  );
}
