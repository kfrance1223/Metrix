// Replaces the sidebar below `lg`. Logging out on small screens is in Settings.

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_LINKS, isActiveLink } from "./Sidebar";

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-sidebar-border bg-sidebar pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {NAV_LINKS.map(({ href, label, icon: Icon }) => {
          const isActive = isActiveLink(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
                  isActive
                    ? "text-sidebar-foreground"
                    : "text-muted-foreground hover:text-sidebar-foreground"
                }`}
              >
                <Icon size={20} aria-hidden className={isActive ? "text-accent" : undefined} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
