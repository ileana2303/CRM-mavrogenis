"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { resetCustomerSearchForBack } from "@/lib/customer-list-nav";

export function OpenCustomerLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={className} onClick={() => resetCustomerSearchForBack()}>
      {children}
    </Link>
  );
}