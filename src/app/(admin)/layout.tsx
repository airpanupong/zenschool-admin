"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Layout from "@/components/Layout";
import { isAuthenticated, canAccessAdminRoute, getLoginRedirect } from "@/lib/auth";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    if (!canAccessAdminRoute(pathname)) {
      router.replace(getLoginRedirect());
    }
  }, [pathname, router]);

  return <Layout>{children}</Layout>;
}
