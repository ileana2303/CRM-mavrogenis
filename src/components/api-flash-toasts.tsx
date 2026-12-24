"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { apiFlashItems, pathnameWithoutFlashParams, showApiFlashItems } from "@/lib/api-flash";
import { appToast } from "@/lib/toast";

function ApiFlashToastsInner() {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const lastKey = useRef<string | null>(null);

  useEffect(() => {
    const qs = params.toString();
    const current = qs ? `${pathname}?${qs}` : pathname;
    const items = apiFlashItems(params, pathname);
    if (!items.length) return;
    if (lastKey.current === current) return;
    lastKey.current = current;
    showApiFlashItems(items, appToast);
    const next = pathnameWithoutFlashParams(pathname, params);
    if (next !== current) router.replace(next, { scroll: false });
  }, [pathname, params, router]);

  return null;
}

export function ApiFlashToasts() {
  return (
    <Suspense fallback={null}>
      <ApiFlashToastsInner />
    </Suspense>
  );
}