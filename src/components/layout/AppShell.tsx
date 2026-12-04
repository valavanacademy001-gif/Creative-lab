"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Home,
  Gamepad2,
  Target,
  Trophy,
  Sparkles,
  Award,
  User,
  QrCode,
  Users,
  ClipboardCheck,
  BarChart3,
  Layers,
  Settings,
  Wand2,
  BookOpen,
  Zap,
  LogOut,
  Menu,
  X,
  Search,
  Bell,
  Plus,
  Sun,
} from "lucide-react";
import type { Profile, UserRole } from "@/types/database";
import { ThemeToggle } from "./ThemeToggle";
import { cn } from "@/components/ui/DesignSystem";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STUDENT_NAV: NavItem[] = [
  { label: "Home", href: "/student", icon: Home },
  { label: "Games", href: "/student/games", icon: Gamepad2 },
  { label: "Missions", href: "/student/missions", icon: Target },
  { label: "Leaderboard", href: "/student/leaderboard", icon: Trophy },
  { label: "Creativity", href: "/student/creativity", icon: Sparkles },
  { label: "Badges", href: "/student/achievements", icon: Award },
  { label: "QR Join", href: "/student/qr", icon: QrCode },
  { label: "Profile", href: "/student/profile", icon: User },
];

const TRAINER_NAV: NavItem[] = [
  { label: "Overview", href: "/trainer", icon: Home },
  { label: "Batches", href: "/trainer/batches", icon: Layers },
  { label: "Students", href: "/trainer/students", icon: Users },
  { label: "Activities", href: "/trainer/activities", icon: BookOpen },
  { label: "Reviews", href: "/trainer/submissions", icon: ClipboardCheck },
  { label: "QR", href: "/trainer/qr", icon: QrCode },
  { label: "Reports", href: "/trainer/reports", icon: BarChart3 },
];

const ADMIN_NAV: NavItem[] = [
  { label: "Overview", href: "/admin", icon: Home },
  { label: "Students", href: "/admin/students", icon: Users },
  { label: "Batches", href: "/admin/batches", icon: Layers },
  { label: "Games", href: "/admin/games", icon: Gamepad2 },
  { label: "Challenges", href: "/admin/challenges", icon: Target },
  { label: "Reviews", href: "/admin/reviews", icon: ClipboardCheck },
  { label: "QR", href: "/admin/qr", icon: QrCode },
  { label: "XP Ledger", href: "/admin/xp", icon: Zap },
  { label: "AI Drafts", href: "/admin/ai-generator", icon: Wand2 },
  { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

function getNavForRole(role: UserRole): NavItem[] {
  if (role === "admin") return ADMIN_NAV;
  if (role === "trainer") return TRAINER_NAV;
  return STUDENT_NAV;
}

export function AppShell({
  role,
  profile,
  xpBadge,
  previewMode = false,
  children,
}: {
  role: UserRole;
  profile: Profile | null;
  xpBadge?: { xp: number; level: number; streak: number };
  previewMode?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const navItems = getNavForRole(role);

  const isPlayful = role === "student";
  const displayName = profile?.display_name ?? (role === "admin" ? "Admin" : "Explorer");
  const quickAction =
    role === "admin"
      ? { label: "Add challenge", href: "/admin/challenges" }
      : { label: "Play game", href: "/student/games" };

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    const match = navItems.find((item) => item.label.toLowerCase().includes(q));
    if (match) {
      router.push(match.href);
      setSearchQuery("");
    }
  }

  const isGamePlayRoute = /^\/student\/games\/.+/.test(pathname);

  return (
    <div className="relative min-h-screen bg-[#F5F5F5] dark:bg-[#09090B] p-2 sm:p-3 lg:py-4 lg:pl-2 lg:pr-5 text-[#111113] dark:text-zinc-100">
      {/* Outer Rounded App Frame */}
      <div className="relative mx-auto flex min-h-[calc(100vh-2rem)] w-full max-w-[1540px] overflow-visible rounded-[34px] bg-[#F5F5F5] dark:bg-[#111113]">
        {/* Left Sticky Floating Obsidian Black Pill Rail (Desktop) */}
        <aside className="hidden lg:sticky lg:top-4 lg:z-30 lg:flex lg:h-[calc(100vh-2rem)] lg:self-start w-[84px] shrink-0 flex-col items-center justify-between py-4 pl-0">
          {/* Top Circular Black Logo */}
          <motion.div whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.92 }}>
            <Link
              href="/"
              title="Creative Lab™ Home"
              className="flex h-14 w-14 items-center justify-center rounded-full bg-[#111113] dark:bg-white text-base font-extrabold text-white dark:text-[#111113] shadow-md"
            >
              CL
            </Link>
          </motion.div>

          {/* Floating Black Pill Navigation Rail with Trending Spring-Slide Pill */}
          <nav
            aria-label="Sidebar icon rail"
            className="my-3 flex flex-col items-center gap-1.5 rounded-full bg-[#111113] dark:bg-[#19191E] dark:border dark:border-zinc-800 px-2.5 py-3.5 shadow-lg"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === `/${role}`
                  ? pathname === item.href
                  : pathname.startsWith(item.href);

              return (
                <motion.div
                  key={item.href}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.86 }}
                  transition={{ type: "spring", stiffness: 500, damping: 25 }}
                  className="relative"
                >
                  <Link
                    href={item.href}
                    title={item.label}
                    aria-label={item.label}
                    className={cn(
                      "group relative flex h-11 w-11 items-center justify-center rounded-full transition-colors",
                      active ? "text-[#111113]" : "text-zinc-400 hover:text-white"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId={`sidebar-active-pill-${role}`}
                        transition={{ type: "spring", stiffness: 420, damping: 30, mass: 0.8 }}
                        className="absolute inset-0 rounded-full bg-white shadow-[0_2px_14px_rgba(220,249,102,0.45)]"
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -right-3 top-1/2 -translate-y-1/2 h-9 w-3.5 rounded-r-full bg-[#F5F5F5] dark:bg-[#111113]"
                        />
                      </motion.span>
                    )}
                    <Icon className="relative z-10 h-5 w-5" />
                    {/* Clean Hover Tooltip */}
                    <span className="pointer-events-none absolute left-14 z-50 whitespace-nowrap rounded-full bg-[#111113] dark:bg-white px-3.5 py-1.5 text-xs font-bold text-white dark:text-[#111113] opacity-0 shadow-lg transition-all duration-150 group-hover:opacity-100 group-hover:translate-x-1">
                      {item.label}
                    </span>
                  </Link>
                </motion.div>
              );
            })}
          </nav>

          {/* Bottom User & Sign-out Pill */}
          <div className="flex flex-col items-center gap-2 rounded-full bg-[#111113] dark:bg-[#19191E] dark:border dark:border-zinc-800 p-2 shadow-lg">
            <motion.div whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.9 }}>
              <Link
                href={role === "student" ? "/student/profile" : "/admin/settings"}
                title={displayName}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-xs font-extrabold text-[#111113]"
              >
                {displayName.slice(0, 2).toUpperCase()}
              </Link>
            </motion.div>
            {previewMode ? (
              <motion.div whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.9 }}>
                <Link
                  href="/"
                  title="Switch Role / Gateway"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800"
                >
                  <LogOut className="h-4.5 w-4.5" />
                </Link>
              </motion.div>
            ) : (
              <form action="/api/auth/logout" method="POST">
                <motion.button
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.9 }}
                  type="submit"
                  title="Sign Out"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
                >
                  <LogOut className="h-4.5 w-4.5" />
                </motion.button>
              </form>
            )}
          </div>
        </aside>

        {/* Main Workspace Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Clean Minimal Top Header matching screenshot (hidden inside active game play route) */}
          {!isGamePlayRoute && (
          <header className="flex flex-wrap items-center justify-between gap-3 px-4 pt-6 pb-3 sm:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-zinc-900 shadow-xs lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <div className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                  Hi {displayName} 👋
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Glad to see you again!
                </div>
              </div>
            </div>

            {/* Center Segmented Home / + Action Pill */}
            <div className="hidden md:flex items-center gap-1 rounded-full bg-white dark:bg-zinc-900 p-1 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
              <Link
                href={`/${role}`}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
                  pathname === `/${role}`
                    ? "bg-[#F7F8FA] text-[#111113] dark:bg-zinc-800 dark:text-white shadow-2xs"
                    : "text-zinc-500 hover:text-[#111113]"
                )}
              >
                <Home className="h-3.5 w-3.5" /> Home
              </Link>
              <Link
                href={quickAction.href}
                className="inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-[#E7FA8C] hover:text-[#111113] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" /> {quickAction.label}
              </Link>
            </div>

            {/* Right Search + Bell + XP/Time Pill + Preview Switcher */}
            <div className="flex items-center gap-2.5">
              <form
                onSubmit={handleSearchSubmit}
                className="hidden xl:flex items-center gap-2 rounded-full bg-white dark:bg-zinc-900 px-3.5 py-2 shadow-[0_2px_10px_rgba(0,0,0,0.03)]"
              >
                <Search className="h-3.5 w-3.5 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search"
                  className="w-24 bg-transparent text-xs focus:outline-none placeholder:text-zinc-400"
                />
              </form>

              <Link
                href={role === "student" ? "/student/achievements" : "/admin/analytics"}
                aria-label="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-zinc-900 shadow-xs hover:bg-zinc-50"
              >
                <Bell className="h-4 w-4 text-zinc-700 dark:text-zinc-300" />
                <span className="absolute right-2.5 top-2 h-2 w-2 rounded-full bg-[#F3824C]" />
              </Link>

              {xpBadge ? (
                <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-bold shadow-xs">
                  <span>{xpBadge.xp.toLocaleString()} XP</span>
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-bold shadow-xs">
                  <Sun className="h-3.5 w-3.5 text-[#F3824C]" />
                  <span>Admin</span>
                </div>
              )}

              <ThemeToggle />
            </div>
          </header>
          )}

          <main
            className={cn(
              "flex-1 px-4 pt-2 pb-6 sm:px-8",
              isPlayful && "pb-24 lg:pb-8",
              isGamePlayRoute && "px-3 pt-2 pb-20 sm:px-4 lg:py-2",
            )}
          >
            {children}
          </main>
        </div>
      </div>

      {/* Student Mobile Bottom Bar */}
      {isPlayful && (
        <nav
          aria-label="Mobile quick navigation"
          className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-5 rounded-full bg-[#111113] py-2 px-2 text-white shadow-xl lg:hidden"
        >
          {[
            STUDENT_NAV[0],
            STUDENT_NAV[1],
            STUDENT_NAV[2],
            STUDENT_NAV[6],
            STUDENT_NAV[3],
          ].map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/student" ? pathname === "/student" : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold transition-colors",
                  active ? "text-[#111113]" : "text-zinc-400"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-active-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-white"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" />
                <span className="relative z-10 truncate max-w-[56px]">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-zinc-950/60" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 flex w-72 flex-col bg-[#111113] p-5 text-white shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <span className="font-display text-base font-bold">Creative Lab™</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-full p-1.5 hover:bg-zinc-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-1.5 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === `/${role}` ? pathname === item.href : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold",
                      active ? "bg-white text-[#111113]" : "text-zinc-300 hover:bg-zinc-800"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
