"use client";

import { ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import IconRail from "@/components/layout/IconRail";

type DashboardLayoutProps = {
  children: ReactNode;
};

const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const router = useRouter();

  const [authorized, setAuthorized] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {

  

    const token =
      Cookies.get("emotale_admin_token");


    if (!token) {



      router.replace("/login");

    } else {



      setAuthorized(true);

    }

  }, [router]);


  if (!authorized) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--color-page)]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--color-tile-2)] border-t-[var(--color-ink)]" />
      </div>
    );
  }

  // Bento shell: one rounded app container floating on the page, icon rail on the left.
  return (
    <div className="min-h-screen bg-[var(--color-page)] min-[861px]:p-5">
      <div className="min-h-screen bg-[var(--color-shell)] min-[861px]:grid min-[861px]:min-h-[calc(100vh-40px)] min-[861px]:grid-cols-[92px_minmax(0,1fr)] min-[861px]:rounded-[28px] min-[861px]:shadow-[0_30px_80px_-30px_rgba(60,50,35,0.35)]">
        <div className="min-[861px]:flex min-[861px]:justify-center">
          <IconRail drawerOpen={sidebarOpen} setDrawerOpen={setSidebarOpen} />
        </div>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
};

export default DashboardLayout;