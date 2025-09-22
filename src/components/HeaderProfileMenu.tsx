"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AssistantRuntime } from "@assistant-ui/react";
import { Dispatch, SetStateAction } from "react";
import { LogOut, Settings, User2, Sun, Moon } from "lucide-react";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Button } from "./ui/button";
import { useTheme } from "next-themes";

interface HeaderProfileMenuProps {
  setIsLoggedIn?: Dispatch<SetStateAction<boolean>>;
  runtime?: AssistantRuntime;
}

export default function HeaderProfileMenu({ setIsLoggedIn, runtime }: HeaderProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    const name = (typeof window !== 'undefined') ? localStorage.getItem('displayName') : null;
    setDisplayName(name);
  }, []);

  // Close on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!panelRef.current) return;
      if (panelRef.current.contains(e.target as Node)) return;
      setOpen(false);
    };
    if (open) {
      document.addEventListener('mousedown', onDocClick);
    }
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const initials = useMemo(() => {
    if (!displayName) return "U";
    const parts = displayName.trim().split(/\s+/);
    const first = parts[0]?.[0] ?? "";
    const second = parts.length > 1 ? parts[1][0] : "";
    return (first + second).toUpperCase() || "U";
  }, [displayName]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setIsLoggedIn?.(false);
    try { runtime?.switchToNewThread?.(); } catch {}
    // also broadcast logout so other tabs/components react
    try { window.dispatchEvent(new Event('auth:logout')); } catch {}
    setOpen(false);
  };

  const handleToggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className="relative">
      <Button
        variant="default"
        size="icon"
        className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
        onClick={() => setOpen((v) => !v)}
        aria-label="User menu"
      >
        <Avatar className="h-8 w-8">
          <AvatarFallback className="bg-transparent text-primary-foreground">{initials}</AvatarFallback>
        </Avatar>
      </Button>

      {open && (
        <div ref={panelRef} className="absolute right-0 mt-2 w-60 rounded-md border border-primary bg-background text-primary p-2 shadow-md z-50">
          {displayName && (
            <div className="px-2 py-1.5 text-sm font-medium">Hello, {displayName}</div>
          )}
          <div className="flex flex-col gap-1 py-1">
            <Link href="/settings" onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent">
              <Settings className="h-4 w-4" />
              <span>Settings</span>
            </Link>
            <button type="button" onClick={handleToggleTheme} className="flex w-full items-center rounded-md px-2 py-1.5 hover:bg-accent">              
              {theme === 'dark' ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
              <div className="flex items-center gap-2">
                {/* <User2 className="h-4 w-1 opacity-0" /> */}
                <span>Theme</span>
              </div>
            </button>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent text-left"
            >
              <LogOut className="h-4 w-4" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
