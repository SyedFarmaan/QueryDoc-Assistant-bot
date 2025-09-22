"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import HeaderProfileMenu from "./HeaderProfileMenu";
import jwt from "jsonwebtoken";
import { Info, LogIn } from "lucide-react";
import ThemeToggle from './ThemeToggle';
export default function Header() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setIsLoggedIn(false);
        return;
      }
      const decoded = jwt.decode(token) as { exp?: number } | null;
      const expMs = decoded?.exp ? decoded.exp * 1000 : undefined;
      if (!expMs || expMs > Date.now()) {
        setIsLoggedIn(true);
      } else {
        localStorage.removeItem("token");
        setIsLoggedIn(false);
      }
    } catch {
      setIsLoggedIn(false);
    }
  }, []);

  useEffect(() => {
    const onLogout = () => setIsLoggedIn(false);
    const onLogin = () => setIsLoggedIn(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === "token") {
        const hasToken = !!e.newValue;
        setIsLoggedIn(hasToken);
      }
    };
    window.addEventListener("auth:logout", onLogout as EventListener);
    window.addEventListener("auth:login", onLogin as EventListener);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("auth:logout", onLogout as EventListener);
      window.removeEventListener("auth:login", onLogin as EventListener);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const handleLogout = () => {
    try {
      localStorage.removeItem("token");
    } catch {}
    try {
      window.dispatchEvent(new Event("auth:logout"));
    } catch {}
    setIsLoggedIn(false);
  };

  return (
    <>
    {!isLoggedIn && (
    <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-2">
          <Link href="/" className={`font-semibold tracking-tight logo-part`}>
            <img src={"/images/bala-pic.jpg"} alt="Balakrishnan" width={28} height={28} className="rounded-full inline" /> <span className="inline">Talk to Balakrishnan</span>
          </Link>
        </div>

        <nav className="flex items-center gap-2">
          {!isLoggedIn && (
            <>
              <Link href="/about" aria-label="About" className="p-2 rounded hover:bg-accent">
                <Info className="h-5 w-5" />
              </Link>
              <Link href="/" aria-label="Login" className="p-2 rounded hover:bg-accent">
                <LogIn className="h-5 w-5" />
              </Link>
              <ThemeToggle />
            </>
          )}
          {isLoggedIn && (
            <HeaderProfileMenu />
          )}
        </nav>
      </div>
    </header>
        )}
    </>
  );
}
