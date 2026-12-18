"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/coach", label: "Dashboard" },
  { href: "/coach/library", label: "Strength Library" },
  { href: "/coach/breath-library", label: "Breath Library" },
  { href: "/coach/clients", label: "Clients" },
];

export default function CoachNav() {
  const pathname = usePathname();

  return (
    <nav className="mb-8 flex gap-1 overflow-x-auto border-b border-off-white/10">
      {LINKS.map((link) => {
        const active =
          link.href === "/coach" ? pathname === "/coach" : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex-shrink-0 whitespace-nowrap px-4 py-2.5 font-body text-sm transition ${
              active
                ? "border-b-2 border-iron-orange text-off-white"
                : "border-b-2 border-transparent text-off-white/50 hover:text-off-white/80"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
