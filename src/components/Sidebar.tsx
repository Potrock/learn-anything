"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignedIn, SignedOut, UserButton, SignInButton } from "@clerk/nextjs";
import { Button } from "./Button";
import { Home, BookOpen } from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed top-0 left-0 bottom-0 w-56 bg-surface border-r border-border flex flex-col z-50">
      {/* Logo */}
      <div className="p-6 border-b border-border">
        <Link href="/" className="font-serif text-lg text-text-primary hover:text-accent transition-colors">
          Learn Anything
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <ul className="space-y-1">
          <li>
            <Link
              href="/"
              className={`flex items-center gap-3 px-3 py-2 rounded text-sm transition-colors ${
                pathname === "/"
                  ? "bg-accent text-white"
                  : "text-text-secondary hover:text-text-primary hover:bg-border/50"
              }`}
            >
              <Home className="w-4 h-4" />
              Explore
            </Link>
          </li>
          <SignedIn>
            <li>
              <Link
                href="/dashboard"
                className={`flex items-center gap-3 px-3 py-2 rounded text-sm transition-colors ${
                  pathname === "/dashboard"
                    ? "bg-accent text-white"
                    : "text-text-secondary hover:text-text-primary hover:bg-border/50"
                }`}
              >
                <BookOpen className="w-4 h-4" />
                My Learning
              </Link>
            </li>
          </SignedIn>
        </ul>
      </nav>

      {/* User section */}
      <div className="p-4 border-t border-border">
        <SignedIn>
          <div className="flex items-center gap-3">
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "w-8 h-8",
                },
              }}
            />
            <span className="text-sm text-text-secondary">Account</span>
          </div>
        </SignedIn>
        <SignedOut>
          <SignInButton mode="modal">
            <Button variant="secondary" className="w-full text-sm">
              Sign In
            </Button>
          </SignInButton>
        </SignedOut>
      </div>
    </aside>
  );
}
