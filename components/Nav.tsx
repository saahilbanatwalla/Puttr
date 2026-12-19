"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const I = {
  analyse: <><rect x="3" y="6" width="13" height="12" rx="2.5" /><path d="M16 10.5l5-3v9l-5-3" /></>,
  swings: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
  plan: <><path d="M6 21V4" /><path d="M6 4h11l-3 4 3 4H6" /></>,
  lies: <><path d="M2 19c4-1 6-6 10-6s6 5 10 6" /><circle cx="12" cy="8.5" r="2.2" /></>,
};

const TABS = [
  { href: "/", label: "Analyse", icon: I.analyse },
  { href: "/library", label: "My swings", icon: I.swings },
  { href: "/plan", label: "Plan", icon: I.plan },
  { href: "/lies", label: "Lies", icon: I.lies },
];

export default function Nav() {
  const path = usePathname();
  const active = (href: string) => path === href || (href === "/library" && path.startsWith("/swing"));
  const idx = TABS.findIndex((t) => active(t.href));
  return (
    <>
      <header className="mx-auto flex max-w-md items-center px-5 pb-2 pt-[calc(env(safe-area-inset-top)+16px)]">
        <Link href="/" className="flex items-center gap-2 text-2xl font-bold tracking-tight" aria-label="Puttr home">
          <span aria-hidden className="size-4 rounded-full bg-white shadow-[0_0_14px_rgba(200,249,74,0.75)]" />
          Puttr
        </Link>
      </header>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-[rgba(5,20,10,0.88)] pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
      >
        <ul className="relative mx-auto grid max-w-md grid-cols-4">
          {/* gliding marker behind the active tab */}
          {idx >= 0 && (
            <span aria-hidden="true" className="pill-glide pointer-events-none absolute left-0 top-1.5 h-[calc(100%-12px)] w-1/4 px-3"
              style={{ transform: `translateX(${idx * 100}%)` }}>
              <span className="block size-full rounded-2xl bg-lime/15 ring-1 ring-lime/30" />
            </span>
          )}
          {TABS.map((t) => {
            const on = active(t.href);
            return (
              <li key={t.href}>
                <Link
                  href={t.href}
                  aria-current={on ? "page" : undefined}
                  className={`press relative flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors duration-200 ${on ? "text-lime" : "text-white/70"}`}
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {t.icon}
                  </svg>
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
