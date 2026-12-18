"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function ClientSubNav({ clientId }: { clientId: string }) {
  const pathname = usePathname();
  const base = `/coach/clients/${clientId}`;
  const links = [
    { href: base, label: "Overview" },
    { href: `${base}/builder`, label: "Session Builder" },
    { href: `${base}/breath-builder`, label: "Breath Builder" },
    { href: `${base}/calendar`, label: "Calendar" },
    { href: `${base}/hrv`, label: "HRV" },
  ];

  return (
    <div className="mb-6 flex gap-1 overflow-x-auto border-b border-off-white/10">
      {links.map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex-shrink-0 whitespace-nowrap px-3 py-2 font-body text-sm transition ${
              active
                ? "border-b-2 border-iron-orange text-off-white"
                : "border-b-2 border-transparent text-off-white/50 hover:text-off-white/80"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </div>
  );
}
