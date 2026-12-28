"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { money, voucherStatus } from "@/lib/format";
import type { Voucher } from "@/lib/types";
import { Modal } from "./Modal";

type Row = Pick<Voucher, "id" | "status" | "expires_at" | "discount_percent" | "saving"> & {
  restaurants: { name: string } | null;
};

const READ_KEY = "esr-notifications-read";

function readSet(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(READ_KEY) || "[]"));
  } catch {
    return new Set();
  }
}

export function NotificationsButton({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [read, setRead] = useState<Set<string>>(new Set());

  async function openList() {
    setOpen(true);
    setRead(readSet());
    if (!signedIn) return setRows([]);
    const supabase = createClient();
    const { data } = await supabase
      .from("vouchers")
      .select("id,status,expires_at,discount_percent,saving,restaurants(name)")
      .order("issued_at", { ascending: false })
      .limit(20);
    setRows((data as unknown as Row[]) ?? []);
  }

  function markRead(key: string) {
    const next = new Set(read).add(key);
    localStorage.setItem(READ_KEY, JSON.stringify([...next]));
    setRead(next);
  }

  return (
    <>
      <button type="button" className="notification-button" aria-label="Notifications" onClick={openList}>
        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
        </svg>
      </button>
      <Modal open={open} onClose={() => setOpen(false)}>
        <h2>Notifications</h2>
        {!signedIn && <p>Sign in to see updates about your discounts.</p>}
        {signedIn && rows === null && <p>Loading…</p>}
        {signedIn && rows?.length === 0 && <p>No notifications.</p>}
        {rows?.map((v) => {
          const status = voucherStatus(v);
          const key = `${v.id}:${status}`;
          const text =
            status === "awaiting"
              ? `Your ${v.discount_percent}% voucher is ready to show.`
              : status === "verified"
                ? `Your discount was verified. You saved ${money(v.saving)}.`
                : "Your voucher has expired.";
          const unread = !read.has(key);
          return (
            <div className="notification-row" key={key}>
              <div>
                <strong>{v.restaurants?.name || "Restaurant"}</strong>
                <p>{text}</p>
              </div>
              {unread && (
                <>
                  <span className="notification-dot" role="img" aria-label="Unread" />
                  <button type="button" className="notification-mark" onClick={() => markRead(key)}>
                    Mark as read
                  </button>
                </>
              )}
            </div>
          );
        })}
      </Modal>
    </>
  );
}
