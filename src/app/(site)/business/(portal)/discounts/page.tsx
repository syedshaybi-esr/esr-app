import { DataTable, StatusPill } from "@/components/DataTable";
import { SectionHead } from "@/components/SectionHead";
import { requireStaff } from "@/lib/auth";
import { money, pktDateTime, STATUS_LABEL, voucherStatus } from "@/lib/format";
import type { Voucher } from "@/lib/types";

export default async function DiscountsPage() {
  const { supabase, restaurant } = await requireStaff();
  const { data } = await supabase.from("vouchers").select("*").eq("restaurant_id", restaurant.id).order("issued_at", { ascending: false }).limit(500);
  const vouchers = (data ?? []) as Voucher[];
  // eslint-disable-next-line react-hooks/purity -- request-time render.
  const now = Date.now();

  return (
    <>
      <SectionHead kicker="EVERY CLAIM, IN ONE PLACE" title="Discount activity" />
      <DataTable
        headers={["Diner / Code", "Restaurant", "Status", "Bill", "Saving", "Issued (PKT)"]}
        rows={vouchers.map((v) => [
          <span key="d">
            {v.diner_name}
            <br />
            {v.code}
          </span>,
          restaurant.name,
          <StatusPill key="s">{STATUS_LABEL[voucherStatus(v, now)]}</StatusPill>,
          v.bill_amount != null ? money(v.bill_amount) : "—",
          v.saving != null ? money(v.saving) : "—",
          pktDateTime(v.issued_at),
        ])}
      />
    </>
  );
}
