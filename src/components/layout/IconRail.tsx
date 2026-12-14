"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Users, Mail, Gem, BadgeCent, Image as ImageIcon, Smile, BookOpen, MessageSquare,
  CreditCard, Bell, Settings, GitMerge, Globe2, PawPrint, Trophy, Wallet, LineChart, Scale, Newspaper,
  LogOut, User, Menu, X,
} from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import { logout } from "@/store/slices/AuthSlice/loginSlice";

/*
  Floating icon rail (bento theme). Every entry of the old Sidebar is here with
  the same label and route; sections with sub-pages open a grouped flyout.
  Visual only: navigation is plain links, logout is the same action as before.
*/

type NavLinkItem = { href: string; label: string; icon?: React.ElementType; match?: (p: string) => boolean };
type NavItem =
  | { kind: "link"; id: string; label: string; icon: React.ElementType; href: string; match: (p: string) => boolean }
  | { kind: "group"; id: string; label: string; icon: React.ElementType; prefixes: string[]; sections: { title?: string; links: NavLinkItem[] }[] };

const NAV: NavItem[] = [
  { kind: "link", id: "dashboard", label: "Dashboard", icon: LayoutDashboard, href: "/dashboard", match: (p) => p === "/dashboard" },
  {
    kind: "group", id: "users", label: "Users", icon: Users, prefixes: ["/users", "/newsletters", "/plans"],
    sections: [{ links: [
      { href: "/users", label: "All Users", icon: Users },
      { href: "/newsletters", label: "Newsletter List", icon: Mail },
      { href: "/plans", label: "Subscription Plan", icon: Gem },
      { href: "/plans_xp", label: "XP Plan", icon: BadgeCent },
    ] }],
  },
  {
    kind: "group", id: "catalog", label: "Avatars and emoji", icon: Smile, prefixes: ["/avatar", "/emoji-categories", "/emojis", "/themes"],
    sections: [
      { title: "Avatar", links: [{ href: "/avatar", label: "Avatar List" }, { href: "/avatar/add", label: "Add Avatar" }] },
      { title: "Emoji Categories", links: [{ href: "/emoji-categories", label: "All Categories" }, { href: "/emoji-categories/add", label: "Add Category" }] },
      { title: "Emoji", links: [{ href: "/emojis", label: "Emoji List" }, { href: "/emojis/add", label: "Add Emoji" }] },
    ],
  },
  {
    kind: "group", id: "pets", label: "Story pets", icon: PawPrint, prefixes: ["/pets"],
    sections: [{ links: [
      { href: "/pets?tab=species", label: "Pets" },
      { href: "/pets?tab=accessories", label: "Accessories" },
      { href: "/pets?tab=events", label: "Events" },
      { href: "/pets?tab=settings", label: "Growth" },
      { href: "/pets?tab=insights", label: "Insights" },
    ] }],
  },
  {
    kind: "group", id: "library", label: "Library and content", icon: BookOpen, prefixes: ["/story-category", "/admin-story", "/language"],
    sections: [
      { title: "Admin Story Category", links: [{ href: "/story-category/all", label: "Story Category List" }, { href: "/story-category/add", label: "Add Story Category" }] },
      { title: "Admin Story", links: [
        { href: "/admin-story/all", label: "All Stories" },
        { href: "/admin-story/generate", label: "Generate Story" },
        { href: "/admin-story/ai", label: "Write with AI" },
        { href: "/admin-story/elevenlabs", label: "ElevenLabs key" },
      ] },
      { title: "Language", links: [{ href: "/language/all", label: "Language List" }, { href: "/language/add", label: "Add Language" }] },
    ],
  },
  {
    kind: "group", id: "website", label: "Website", icon: Globe2, prefixes: ["/website-content", "/articles", "/legal-pages"],
    sections: [{ links: [
      { href: "/website-content", label: "Website content", icon: Globe2, match: (p) => p.startsWith("/website-content") },
      { href: "/articles", label: "Articles", icon: Newspaper, match: (p) => p.startsWith("/articles") },
      { href: "/legal-pages", label: "Legal pages", icon: Scale, match: (p) => p.startsWith("/legal-pages") },
    ] }],
  },
  {
    kind: "group", id: "growth", label: "Growth", icon: LineChart,
    prefixes: ["/analytics", "/feedback", "/subscriptions", "/member-config", "/achievements", "/referrals", "/costs", "/reports"],
    sections: [
      { links: [
        { href: "/analytics", label: "Analytics", icon: LineChart, match: (p) => p.startsWith("/analytics") },
        { href: "/feedback", label: "Feedback", icon: MessageSquare },
        { href: "/subscriptions", label: "Subscriptions", icon: CreditCard },
        { href: "/achievements", label: "Achievements", icon: Trophy, match: (p) => p.startsWith("/achievements") },
        { href: "/referrals", label: "Referrals & Earn", icon: GitMerge },
        { href: "/costs", label: "Costs", icon: Wallet, match: (p) => p.startsWith("/costs") },
      ] },
      { title: "Badges", links: [{ href: "/member-config/all", label: "Badges List" }, { href: "/member-config/add", label: "Add Badges" }] },
      { title: "Reports", links: [{ href: "/reports/all", label: "All Reports" }, { href: "/reports/add", label: "Add Report" }] },
    ],
  },
];

const NAV2: NavItem[] = [
  {
    kind: "group", id: "notify", label: "Admin Notification", icon: Bell, prefixes: ["/notifications"],
    sections: [{ links: [{ href: "/notifications/all", label: "All Notifications" }, { href: "/notifications/add", label: "Add Notification" }] }],
  },
  { kind: "link", id: "config", label: "Admin Configurations", icon: Settings, href: "/admin-config/all", match: (p) => p.startsWith("/admin-config") },
];

const isActiveGroup = (item: NavItem, p: string) =>
  item.kind === "link" ? item.match(p) : item.prefixes.some((pre) => p === pre || p.startsWith(pre + "/") || p.startsWith(pre + "_"));
const isActiveLink = (l: NavLinkItem, p: string) => (l.match ? l.match(p) : p === l.href.split("?")[0] && !l.href.includes("?"));

function readAdmin(): { name: string; email: string } {
  if (typeof window === "undefined") return { name: "Admin", email: "" };
  try {
    const raw = localStorage.getItem("emotale_admin");
    const a = raw ? JSON.parse(raw) : null;
    return { name: a?.full_name || "Admin", email: a?.email || "" };
  } catch {
    return { name: "Admin", email: "" };
  }
}

const btn =
  "relative grid h-11 w-11 place-items-center rounded-full text-[var(--color-ink-2)] transition-colors duration-150 hover:bg-[var(--color-tile)] hover:text-[var(--color-ink)]";
const btnActive = "!bg-[var(--color-ink)] !text-[var(--color-sun)]";
const groupBox = "flex flex-col gap-1.5 rounded-full bg-white p-[7px] shadow-[var(--shadow-card)]";

function Tip({ children }: { children: React.ReactNode }) {
  return (
    <span className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-50 -translate-x-1 -translate-y-1/2 whitespace-nowrap rounded-[9px] bg-[var(--color-ink)] px-2.5 py-1.5 text-[12.5px] font-semibold text-[var(--color-on-ink)] opacity-0 transition duration-150 group-hover/rail:translate-x-0 group-hover/rail:opacity-100 group-focus-visible/rail:opacity-100">
      {children}
    </span>
  );
}

function Flyout({ item, pathname, onNavigate }: { item: Extract<NavItem, { kind: "group" }>; pathname: string; onNavigate: () => void }) {
  return (
    <div className="w-[248px] rounded-[20px] bg-white p-3.5 shadow-[var(--shadow-pop)]" role="menu">
      <p className="mb-2 ml-1.5 text-[13px] font-bold text-[var(--color-ink)]">{item.label}</p>
      {item.sections.map((s, si) => (
        <div key={si}>
          {s.title ? <p className="mb-1 ml-1.5 mt-2.5 text-[12px] font-semibold text-[var(--color-muted)]">{s.title}</p> : null}
          {s.links.map((l) => {
            const on = isActiveLink(l, pathname);
            const Icon = l.icon;
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={onNavigate}
                aria-current={on ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] font-medium transition-colors duration-150 ${
                  s.title ? "pl-[34px] text-[13px]" : ""
                } ${on ? "bg-[var(--color-ink)] text-[var(--color-on-ink)]" : "text-[var(--color-ink-2)] hover:bg-[var(--color-tile)] hover:text-[var(--color-ink)]"}`}
              >
                {Icon && !s.title ? <Icon size={17} strokeWidth={1.9} className={on ? "text-[var(--color-sun)]" : ""} /> : null}
                {l.label}
              </Link>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function RailItem({ item, pathname, openId, setOpenId }: { item: NavItem; pathname: string; openId: string | null; setOpenId: (v: string | null) => void }) {
  const active = isActiveGroup(item, pathname);
  const Icon = item.icon;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  if (item.kind === "link") {
    return (
      <div className="relative">
        <Link href={item.href} aria-label={item.label} aria-current={active ? "page" : undefined} className={`group/rail ${btn} ${active ? btnActive : ""}`}>
          <Icon size={19} strokeWidth={1.9} />
          <Tip>{item.label}</Tip>
        </Link>
      </div>
    );
  }
  const open = openId === item.id;
  return (
    <div
      className="relative"
      onMouseEnter={() => { if (timer.current) clearTimeout(timer.current); setOpenId(item.id); }}
      onMouseLeave={() => { timer.current = setTimeout(() => setOpenId(null), 180); }}
    >
      <button
        type="button"
        aria-label={item.label}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpenId(open ? null : item.id)}
        className={`group/rail ${btn} ${active ? btnActive : ""}`}
      >
        <Icon size={19} strokeWidth={1.9} />
        {!open ? <Tip>{item.label}</Tip> : null}
      </button>
      <div
        className={`absolute left-[calc(100%+14px)] top-[-8px] z-[60] transition duration-150 ${
          open ? "pointer-events-auto translate-x-0 opacity-100" : "pointer-events-none -translate-x-1.5 opacity-0"
        }`}
      >
        <Flyout item={item} pathname={pathname} onNavigate={() => setOpenId(null)} />
      </div>
    </div>
  );
}

export default function IconRail({ drawerOpen, setDrawerOpen }: { drawerOpen: boolean; setDrawerOpen: React.Dispatch<React.SetStateAction<boolean>> }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [openId, setOpenId] = useState<string | null>(null);
  const [admin, setAdmin] = useState({ name: "Admin", email: "" });
  const railRef = useRef<HTMLElement>(null);

  useEffect(() => { setAdmin(readAdmin()); }, []);
  useEffect(() => { setOpenId(null); setDrawerOpen(false); }, [pathname, setDrawerOpen]);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (railRef.current && !railRef.current.contains(e.target as Node)) setOpenId(null); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpenId(null); setDrawerOpen(false); } };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [setDrawerOpen]);

  const signOut = () => {
    dispatch(logout());
    router.replace("/login");
  };
  const initial = admin.name.trim().charAt(0).toUpperCase() || "A";
  const accountOpen = openId === "account";

  return (
    <>
      {/* desktop rail */}
      <nav ref={railRef} aria-label="Main" className="sticky top-5 z-40 hidden h-[calc(100vh-40px)] flex-col items-center gap-3.5 py-6 min-[861px]:flex">
        <Link href="/dashboard" aria-label="EmoTales admin" className="mb-2 grid h-11 w-11 place-items-center overflow-hidden rounded-[14px] bg-white shadow-[var(--shadow-card)]">
          <Image src="/Login/login_logo.png" alt="" width={158} height={36} priority className="h-9 w-auto max-w-none self-center justify-self-start" style={{ marginLeft: 2 }} />
        </Link>
        <div className={groupBox}>{NAV.map((i) => <RailItem key={i.id} item={i} pathname={pathname} openId={openId} setOpenId={setOpenId} />)}</div>
        <div className={groupBox}>{NAV2.map((i) => <RailItem key={i.id} item={i} pathname={pathname} openId={openId} setOpenId={setOpenId} />)}</div>
        <div className="flex-1" />
        <div className={groupBox}>
          <div className="relative">
            <button type="button" onClick={signOut} aria-label="Sign out" className={`group/rail ${btn}`}>
              <LogOut size={19} strokeWidth={1.9} />
              <Tip>Sign out</Tip>
            </button>
          </div>
        </div>
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenId(accountOpen ? null : "account")}
            aria-label="Account menu"
            aria-expanded={accountOpen}
            className="grid h-[46px] w-[46px] place-items-center rounded-full border-[3px] border-white bg-[var(--color-taupe)] text-[15px] font-bold text-[var(--color-ink)] shadow-[var(--shadow-card)]"
          >
            {initial}
          </button>
          <div className={`absolute bottom-0 left-[calc(100%+14px)] z-[60] w-[248px] rounded-[20px] bg-white p-3.5 shadow-[var(--shadow-pop)] transition duration-150 ${accountOpen ? "opacity-100" : "pointer-events-none -translate-x-1.5 opacity-0"}`}>
            <div className="flex items-center gap-2.5 px-1.5 pb-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--color-ink)] text-[13px] font-bold text-[var(--color-sun)]">{initial}</span>
              <span className="min-w-0">
                <b className="block truncate text-[14.5px] text-[var(--color-ink)]">{admin.name}</b>
                {admin.email ? <small className="block truncate text-[12.5px] text-[var(--color-muted)]">{admin.email}</small> : null}
              </span>
            </div>
            <button type="button" className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13.5px] font-medium text-[var(--color-ink-2)] hover:bg-[var(--color-tile)]">
              <User size={17} /> My Profile
            </button>
            <button type="button" onClick={signOut} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13.5px] font-semibold text-[var(--color-coral-ink)] hover:bg-[var(--color-coral-soft)]">
              <LogOut size={17} /> Sign Out
            </button>
          </div>
        </div>
      </nav>

      {/* mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between bg-[color-mix(in_srgb,var(--color-shell)_88%,transparent)] px-4 py-3 backdrop-blur min-[861px]:hidden">
        <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Open menu" className={btn}>
          <Menu size={21} />
        </button>
        <Image src="/Login/login_logo.png" alt="EmoTales" width={130} height={30} priority />
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--color-taupe)] text-[14px] font-bold">{initial}</span>
      </div>

      {/* mobile drawer: same entries */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-[70] min-[861px]:hidden">
          <div className="absolute inset-0 bg-[rgb(31_30_28/0.38)] backdrop-blur-[3px]" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[290px] overflow-y-auto rounded-r-[26px] bg-white p-4 shadow-[var(--shadow-pop)]">
            <div className="mb-3 flex items-center justify-between">
              <Image src="/Login/login_logo.png" alt="EmoTales" width={130} height={30} />
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close menu" className={btn}><X size={19} /></button>
            </div>
            {[...NAV, ...NAV2].map((i) =>
              i.kind === "link" ? (
                <Link key={i.id} href={i.href} className={`mb-1 flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[14px] font-semibold ${i.match(pathname) ? "bg-[var(--color-ink)] text-[var(--color-on-ink)]" : "text-[var(--color-ink)]"}`}>
                  <i.icon size={18} /> {i.label}
                </Link>
              ) : (
                <div key={i.id} className="mb-2">
                  <p className="ml-2.5 mt-3 flex items-center gap-2 text-[12.5px] font-semibold text-[var(--color-muted)]"><i.icon size={15} /> {i.label}</p>
                  <div className="[&>div>p:first-child]:mt-1">
                    <Flyout item={i} pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
                  </div>
                </div>
              )
            )}
            <button type="button" onClick={signOut} className="mt-3 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[14px] font-semibold text-[var(--color-coral-ink)]">
              <LogOut size={18} /> Sign Out
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
