"use client";

import { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SidebarProvider } from "./ui/sidebar";
import Header from "./Header";

export default function LayoutSidebarWrapper({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (pathname === "/") {
    return (
      <SidebarProvider>
        <Header />
        {children}
      </SidebarProvider>
    );
  }

  return (
    <>
      <Header />
      {children}
    </>
  );
}
