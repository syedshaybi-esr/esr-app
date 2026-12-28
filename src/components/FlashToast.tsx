"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useToast } from "./Toast";

/** Shows a toast for ?saved=1 / ?error=... style query params once, then removes them. */
export function FlashToast({ messages }: { messages: Record<string, string> }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();

  useEffect(() => {
    const keys = Object.keys(messages).filter((k) => params.has(k));
    if (!keys.length) return;
    keys.forEach((k) => toast(messages[k]));
    const rest = new URLSearchParams(params);
    keys.forEach((k) => rest.delete(k));
    router.replace(pathname + (rest.size ? `?${rest}` : ""), { scroll: false });
  }, [params, messages, toast, router, pathname]);

  return null;
}
