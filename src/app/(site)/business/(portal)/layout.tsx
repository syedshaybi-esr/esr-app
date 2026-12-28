import { Suspense } from "react";
import { FlashToast } from "@/components/FlashToast";
import { PortalSidebar } from "@/components/PortalSidebar";
import { requireStaff } from "@/lib/auth";

const FLASH = { saved: "Saved successfully." };

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  await requireStaff();
  return (
    <div className="workspace">
      <PortalSidebar />
      <section>{children}</section>
      <Suspense>
        <FlashToast messages={FLASH} />
      </Suspense>
    </div>
  );
}
