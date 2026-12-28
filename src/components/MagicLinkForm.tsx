"use client";

import { useActionState, useState } from "react";
import type { ActionResult } from "@/lib/types";
import { Modal } from "./Modal";

type Action = (state: ActionResult | null, form: FormData) => Promise<ActionResult>;

export function MagicLinkForm({
  action,
  label,
  next,
  destination,
  defaultEmail = "",
}: {
  action: Action;
  label: string;
  next?: string;
  destination: string;
  defaultEmail?: string;
}) {
  const [dismissed, setDismissed] = useState<ActionResult | null>(null);
  const [state, formAction, pending] = useActionState(action, null);
  const sent = state?.ok && state !== dismissed ? state.message : null;

  return (
    <>
      <form action={formAction}>
        {next && <input type="hidden" name="next" value={next} />}
        <label className="field">
          {label}
          <input name="email" type="email" required defaultValue={defaultEmail} autoComplete="email" />
        </label>
        {state && !state.ok && <p className="error-text">{state.error}</p>}
        <p>
          <button className="primary" style={{ width: "100%" }} disabled={pending}>
            {pending ? "Sending…" : "Email me a sign-in link →"}
          </button>
        </p>
      </form>
      <Modal open={!!sent} onClose={() => setDismissed(state)}>
        <span className="label">CHECK YOUR INBOX</span>
        <h2>Your sign-in link is on its way.</h2>
        <p>
          We’ve emailed a secure sign-in link to <strong>{sent}</strong>. Open it on this device to continue to your {destination}.
        </p>
        <p className="muted">Didn’t get it? Check spam, or close this and send it again.</p>
        <button type="button" className="outline" onClick={() => setDismissed(state)}>
          Use another email
        </button>
      </Modal>
    </>
  );
}
