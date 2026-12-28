"use client";

import { useActionState, useEffect } from "react";
import { updateProfile } from "@/app/actions/diner";
import { useToast } from "./Toast";

export function ProfileForm({ name, phone, email }: { name: string; phone: string; email: string }) {
  const [state, action, pending] = useActionState(updateProfile, null);
  const toast = useToast();
  useEffect(() => {
    if (state) toast(state.ok ? state.message || "Saved" : state.error);
  }, [state, toast]);

  return (
    <form action={action}>
      <div className="formgrid">
        <label className="field">
          Full name
          <input name="full_name" required defaultValue={name} />
        </label>
        <label className="field">
          Mobile
          <input name="phone" type="tel" defaultValue={phone || "+92 "} />
        </label>
        <label className="field">
          Email
          <input value={email} readOnly />
        </label>
      </div>
      <p>
        <button className="primary" disabled={pending}>
          Save profile
        </button>
      </p>
    </form>
  );
}
