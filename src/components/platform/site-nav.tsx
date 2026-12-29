"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type Props = { links: { href: string; label: string }[]; children: ReactNode };

/** Sidebar down the left edge, with `children` on top; on a phone, a row above the page. */
export function SiteNav({ links, children }: Props) {
  const pathname = usePathname();
  return (
    <div className="border-b border-rule bg-white md:min-h-dvh md:w-56 md:shrink-0 md:border-r md:border-b-0">
      <div className="md:sticky md:top-0">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4 pt-4 pb-1 md:block md:space-y-1 md:border-b md:border-rule md:px-6 md:py-5">
          {children}
        </div>
        <nav className="flex gap-6 overflow-x-auto overflow-y-hidden px-4 md:flex-col md:gap-1 md:px-0 md:py-4">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className="border-b-4 border-transparent py-3 whitespace-nowrap hover:border-ink/20 aria-[current=page]:border-khata aria-[current=page]:font-bold md:border-b-0 md:border-l-4 md:px-5 md:hover:bg-page md:aria-[current=page]:bg-page"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
