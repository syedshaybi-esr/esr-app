"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { lookupVoucher, verifyVoucher, type VoucherLookup } from "@/app/actions/business";
import { money, offerLimits } from "@/lib/format";
import { useToast } from "./Toast";

export function VerifyCode() {
  const [voucher, setVoucher] = useState<VoucherLookup | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [bill, setBill] = useState("");
  const [done, setDone] = useState<{ bill: number; saving: number } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();

  function lookup(form: FormData) {
    start(async () => {
      setDone(null);
      setVoucher(null);
      setBill("");
      const result = await lookupVoucher(String(form.get("code") || ""));
      if (result.ok) {
        setVoucher(result.voucher);
        setNotice(null);
      } else setNotice(result.error);
    });
  }

  function finish(form: FormData) {
    if (!voucher) return;
    start(async () => {
      const result = await verifyVoucher(voucher.id, Number(form.get("bill")));
      if (!result.ok) return toast(result.error);
      setDone(result);
      setVoucher(null);
      toast("Discount applied and recorded.");
      router.refresh();
    });
  }

  const preview = voucher && Number(bill) > 0 ? Math.round(Math.min((Number(bill) * voucher.discount_percent) / 100, voucher.max_discount)) : null;

  return (
    <div className="panel">
      <p>Enter the diner’s code to check its restaurant, validity and review completion.</p>
      <form action={lookup}>
        <label className="field">
          Voucher code
          <input name="code" placeholder="ESR-XXXXXXXX" required autoComplete="off" style={{ textTransform: "uppercase" }} />
        </label>
        <p>
          <button className="primary" disabled={pending}>
            Look up code →
          </button>
        </p>
      </form>

      {notice && <div className="notice">{notice}</div>}

      {voucher && (
        <>
          <div className="notice">
            ✓ Valid code · Review submitted
            <br />
            <strong>{voucher.diner_name}</strong> · {voucher.restaurant_name}
            <br />
            {[`${voucher.discount_percent}% off`, offerLimits(voucher, "Saving capped at")].filter(Boolean).join(" · ")}
          </div>
          <form action={finish}>
            <label className="field">
              Bill amount before discount (PKR)
              <input name="bill" type="number" required min={Math.max(1, voucher.min_bill)} step={1} value={bill} onChange={(e) => setBill(e.target.value)} />
            </label>
            <p>{preview != null ? `Discount: ${money(preview)}` : "Enter the bill to calculate the saving."}</p>
            <label>
              <input type="checkbox" required /> I confirm the diner is present and this bill is correct.
            </label>
            <p>
              <button className="primary" disabled={pending}>
                Verify &amp; apply discount
              </button>
            </p>
          </form>
        </>
      )}

      {done && (
        <div className="notice">
          <h2>Discount verified ✓</h2>
          Bill {money(done.bill)}
          <br />
          Saving {money(done.saving)}
          <br />
          <strong>Diner pays {money(done.bill - done.saving)}</strong>
          <p>The code is now used. Your discount has been recorded.</p>
        </div>
      )}
    </div>
  );
}
