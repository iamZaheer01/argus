"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BarChart3, Bell, FlaskConical, Gauge, Info, ShieldAlert } from "lucide-react";
import { Pill } from "./ui";

const NAV = [
  { href: "/", label: "Live monitor", icon: Activity },
  { href: "/alerts", label: "Alerts", icon: Bell },
  { href: "/model", label: "Model", icon: BarChart3 },
  { href: "/drift", label: "Drift", icon: Gauge },
  { href: "/playground", label: "Playground", icon: FlaskConical },
  { href: "/how-it-works", label: "How it works", icon: Info },
];

/** Figma: Sidebar + Nav Item */
export function Sidebar() {
  const path = usePathname();
  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col gap-1 border-r border-line bg-surface px-4 py-5 max-lg:hidden">
      <Link href="/" className="flex items-center gap-2.5 pb-5 pl-2">
        <span className="grid size-[30px] place-items-center rounded-md bg-brand">
          <ShieldAlert size={18} strokeWidth={2} />
        </span>
        <span className="text-xl font-semibold tracking-[-0.01em]">Vigil</span>
        <Pill tone="brand">demo</Pill>
      </Link>
      <nav className="flex flex-col gap-1">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link key={href} href={href}
              className={`relative flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] leading-5 transition-colors ${active ? "bg-raised font-medium text-fg" : "text-fg-2 hover:bg-raised/60 hover:text-fg"}`}>
              {active && <span className="absolute left-0 top-[9px] h-[18px] w-[3px] rounded-sm bg-brand" />}
              <Icon size={18} strokeWidth={2} className="text-fg-2" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="flex-1" />
      <div className="flex flex-col gap-1.5 rounded-[10px] bg-raised p-3">
        <span className="label">Simulated bank</span>
        <span className="text-[13px] leading-5 text-fg-2">6,000 customers · 4 fraud patterns · time ×60. No real customer data.</span>
      </div>
    </aside>
  );
}

export function MobileNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-line bg-surface px-3 py-2 lg:hidden">
      {NAV.map(({ href, label }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link key={href} href={href} className={`whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] ${active ? "bg-raised text-fg" : "text-fg-2"}`}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
