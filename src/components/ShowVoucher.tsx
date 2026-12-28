"use client";

import { useState } from "react";
import { Modal } from "./Modal";

export function ShowVoucher({ code, restaurant, discount }: { code: string; restaurant: string; discount: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="primary" onClick={() => setOpen(true)}>
        Show voucher
      </button>
      <Modal open={open} onClose={() => setOpen(false)} className="voucher-modal" labelledBy="voucher-title">
        <span className="label">
          {restaurant} · {discount}% OFF
        </span>
        <h2 id="voucher-title">Show to restaurant</h2>
        <div className="code" style={{ overflowWrap: "anywhere" }}>
          {code}
        </div>
        <p>Show this code to the restaurant team.</p>
      </Modal>
    </>
  );
}
