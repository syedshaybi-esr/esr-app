import { DataTable, StatusPill } from "@/components/DataTable";
import { SectionHead } from "@/components/SectionHead";
import { VerifyCode } from "@/components/VerifyCode";
import { requireStaff } from "@/lib/auth";
import type { Voucher } from "@/lib/types";

export default async function VerifyPage() {
  const { supabase, restaurant } = await requireStaff();
  const { data } = await supabase
    .from("vouchers")
    .select("id,code,diner_name,expires_at")
    .eq("restaurant_id", restaurant.id)
    .eq("status", "awaiting")
    .gt("expires_at", new Date().toISOString())
    .order("issued_at", { ascending: false });
  const awaiting = (data ?? []) as Pick<Voucher, "id" | "code" | "diner_name" | "expires_at">[];

  return (
    <>
      <SectionHead kicker="AT THE COUNTER" title="Verify a diner’s discount" />
      <VerifyCode />
      <h2>Awaiting verification</h2>
      <DataTable headers={["Diner", "Code", "Status"]} rows={awaiting.map((v) => [v.diner_name, v.code, <StatusPill key="s">Ready</StatusPill>])} />
    </>
  );
}
