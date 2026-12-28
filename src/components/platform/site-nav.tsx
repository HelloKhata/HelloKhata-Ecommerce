"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteNav({ links }: { links: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav className="mt-3 mb-8 flex gap-6 overflow-x-auto border-b border-ink/20">
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className="-mb-px border-b-4 border-transparent py-3 whitespace-nowrap hover:border-ink/20 aria-[current=page]:border-khata aria-[current=page]:font-bold"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
