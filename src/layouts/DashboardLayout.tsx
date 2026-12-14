"use client";

import { ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import Sidebar from "@/components/layout/Sidebar";
import Navbar from "@/components/layout/Navbar";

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
      <div className="flex h-screen items-center justify-center bg-[var(--color-shell)]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--color-line)] border-t-[var(--color-plum)]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-shell)]">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="lg:ml-[240px]">
        <Navbar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        <main className="pt-[56px]">{children}</main>
      </div>
    </div>
  );
};

export default DashboardLayout;