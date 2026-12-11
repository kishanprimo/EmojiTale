"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Mail,
  Gem,
  BadgeCent,
  Image as ImageIcon,
  Smile,
  BookOpen,
  FolderOpen,
  MessageSquare,
  CreditCard,
  Bell,
  Settings,
  ChevronDown,
  GitMerge,
  FileText,
  Globe,
  PawPrint,
  Trophy,
  Wallet,
  LineChart,
  Scale,
  Globe2,
  Newspaper,
} from "lucide-react";
import Image from "next/image";

/*
  The sidebar is the book's spine: deep plum, with the logo on a paper label.
  The open page is a paper-coloured tab that runs straight into the content
  area (same colour as the page behind the content), with curved notches above
  and below so it reads as one piece of paper.
*/

type SidebarProps = {
  sidebarOpen: boolean;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

type ActiveRef = React.RefObject<HTMLAnchorElement | null>;

const rowBase =
  "relative flex w-full items-center gap-3 rounded-l-full py-2.5 pl-4 pr-3 font-[family-name:var(--font-display)] text-[13.5px] font-medium transition-colors";
const rowIdle = "text-[#D9D0EA] hover:bg-white/[0.06] hover:text-white";
const rowActive = "bg-[#F7F5FA] text-[#221A30] font-semibold";

/** The curved notches that join the active tab to the page. */
function TabNotches() {
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute -top-4 right-0 h-4 w-4"
        style={{ background: "radial-gradient(circle at 0 0, transparent 15.5px, #F7F5FA 16px)" }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-4 right-0 h-4 w-4"
        style={{ background: "radial-gradient(circle at 0 100%, transparent 15.5px, #F7F5FA 16px)" }}
      />
    </>
  );
}

function NavLink({
  href,
  label,
  icon: Icon,
  active,
  activeRef,
}: {
  href: string;
  label: string;
  icon: React.ElementType;
  active: boolean;
  activeRef: ActiveRef;
}) {
  return (
    <Link
      href={href}
      ref={active ? activeRef : undefined}
      aria-current={active ? "page" : undefined}
      className={`${rowBase} ${active ? rowActive : rowIdle}`}
    >
      {active && <TabNotches />}
      <Icon size={19} strokeWidth={1.9} className={active ? "text-[#6A3DB0]" : "text-[#A99BC4]"} />
      {label}
    </Link>
  );
}

// Generic collapsible menu — open state driven by whether pathname matches prefix
function CollapseMenu({
  label,
  icon: Icon,
  prefix,
  links,
  activeRef,
}: {
  label: string;
  icon: React.ElementType;
  prefix: string;
  links: { href: string; label: string }[];
  activeRef: ActiveRef;
}) {
  const pathname = usePathname();
  const active = pathname.startsWith(prefix);
  // Always open if active, otherwise collapsed
  const [open, setOpen] = React.useState(active);

  // Re-open when navigating into this section
  useEffect(() => {
    if (active) setOpen(true);
  }, [active]);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`${rowBase} justify-between ${active ? "text-white" : rowIdle}`}
      >
        <span className="flex items-center gap-3">
          <Icon size={19} strokeWidth={1.9} className={active ? "text-[#CDB8F0]" : "text-[#A99BC4]"} />
          {label}
        </span>
        <ChevronDown
          size={16}
          className={`text-[#A99BC4] transition-transform duration-200 ${open ? "" : "-rotate-90"}`}
        />
      </button>
      {open && (
        <div className="relative ml-[26px] mt-0.5 mb-1.5 border-l border-white/10">
          {links.map((link) => {
            const linkActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                ref={linkActive ? activeRef : undefined}
                aria-current={linkActive ? "page" : undefined}
                className={`relative block rounded-l-full py-2 pl-5 font-[family-name:var(--font-display)] text-[13px] transition-colors ${linkActive
                  ? "bg-[#F7F5FA] font-semibold text-[#221A30]"
                  : "text-[#BFB3D6] hover:text-white"
                  }`}
              >
                {linkActive && <TabNotches />}
                {link.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 pl-4 font-[family-name:var(--font-display)] text-[12px] font-medium text-[#8E80AB]">
        {title}
      </p>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

const SCROLL_KEY = "sidebar_scroll";

const Sidebar = ({ sidebarOpen, setSidebarOpen }: SidebarProps) => {
  const pathname = usePathname();
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLAnchorElement>(null);

  // Restore scroll position on mount
  useEffect(() => {
    const saved = sessionStorage.getItem(SCROLL_KEY);
    if (saved && scrollRef.current) {
      scrollRef.current.scrollTop = parseInt(saved, 10);
    }
  }, []);

  // Save scroll position on scroll
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handler = () => sessionStorage.setItem(SCROLL_KEY, String(el.scrollTop));
    el.addEventListener("scroll", handler, { passive: true });
    return () => el.removeEventListener("scroll", handler);
  }, []);

  // Scroll active item into view without jumping to top
  useEffect(() => {
    if (!activeRef.current || !scrollRef.current) return;
    const container = scrollRef.current;
    const item = activeRef.current;
    const itemTop = item.offsetTop;
    const itemBottom = itemTop + item.offsetHeight;
    const containerTop = container.scrollTop;
    const containerBottom = containerTop + container.clientHeight;
    // Only scroll if item is outside visible area
    if (itemTop < containerTop || itemBottom > containerBottom) {
      item.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [pathname]);

  return (
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#221A30]/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-40 flex h-screen w-[280px] flex-col bg-[#2A1F3D] transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        {/* Logo on a paper label, like the title on a book's spine */}
        <div className="flex h-[70px] shrink-0 items-center px-5">
          <Link
            href="/dashboard"
            className="flex h-[46px] items-center rounded-xl bg-[#FBF9FE] px-3.5 shadow-[0_1px_0_rgba(255,255,255,0.4)_inset,0_6px_16px_rgba(10,4,24,0.35)]"
          >
            <Image src="/Login/login_logo.png" alt="EmoTales" width={150} height={40} priority />
          </Link>
        </div>

        {/* Menu */}
        <div ref={scrollRef} className="sidebar-scroll flex-1 overflow-y-auto pt-4 pb-8 pl-3">
          <nav className="space-y-6">
            <Group title="Overview">
              <NavLink href="/dashboard" label="Dashboard" icon={LayoutDashboard} active={pathname === "/dashboard"} activeRef={activeRef} />
            </Group>

            <Group title="Users">
              <NavLink href="/users" label="All Users" icon={Users} active={pathname === "/users"} activeRef={activeRef} />
              <NavLink href="/newsletters" label="Newsletter List" icon={Mail} active={pathname === "/newsletters"} activeRef={activeRef} />
              <NavLink href="/plans" label="Subscription Plan" icon={Gem} active={pathname === "/plans"} activeRef={activeRef} />
              <NavLink href="/plans_xp" label="XP Plan" icon={BadgeCent} active={pathname === "/plans_xp"} activeRef={activeRef} />
            </Group>

            <Group title="Avatars">
              <CollapseMenu label="Avatar" icon={ImageIcon} prefix="/avatar" activeRef={activeRef} links={[
                { href: "/avatar", label: "Avatar List" },
                { href: "/avatar/add", label: "Add Avatar" },
              ]} />
            </Group>

            <Group title="Emoji">
              <CollapseMenu label="Emoji Categories" icon={Smile} prefix="/emoji-categories" activeRef={activeRef} links={[
                { href: "/emoji-categories", label: "All Categories" },
                { href: "/emoji-categories/add", label: "Add Category" },
              ]} />
              <CollapseMenu label="Emoji" icon={Smile} prefix="/emojis" activeRef={activeRef} links={[
                { href: "/emojis", label: "Emoji List" },
                { href: "/emojis/add", label: "Add Emoji" },
              ]} />
            </Group>

            <Group title="Story pets">
              <CollapseMenu label="Story Pets" icon={PawPrint} prefix="/pets" activeRef={activeRef} links={[
                { href: "/pets?tab=species", label: "Pets" },
                { href: "/pets?tab=accessories", label: "Accessories" },
                { href: "/pets?tab=events", label: "Events" },
                { href: "/pets?tab=settings", label: "Growth" },
                { href: "/pets?tab=insights", label: "Insights" },
              ]} />
            </Group>

            <Group title="Library and content">
              <CollapseMenu label="Admin Story Category" icon={FolderOpen} prefix="/story-category" activeRef={activeRef} links={[
                { href: "/story-category/all", label: "Story Category List" },
                { href: "/story-category/add", label: "Add Story Category" },
              ]} />
              <CollapseMenu label="Admin Story" icon={BookOpen} prefix="/admin-story" activeRef={activeRef} links={[
                { href: "/admin-story/all", label: "All Stories" },
                { href: "/admin-story/generate", label: "Generate Story" },
                { href: "/admin-story/ai", label: "Write with AI" },
                { href: "/admin-story/elevenlabs", label: "ElevenLabs key" },
              ]} />
              <CollapseMenu label="Admin Notification" icon={Bell} prefix="/notifications" activeRef={activeRef} links={[
                { href: "/notifications/all", label: "All Notifications" },
                { href: "/notifications/add", label: "Add Notification" },
              ]} />
              <CollapseMenu label="Language" icon={Globe} prefix="/language" activeRef={activeRef} links={[
                { href: "/language/all", label: "Language List" },
                { href: "/language/add", label: "Add Language" },
              ]} />
              <NavLink href="/admin-config/all" label="Admin Configurations" icon={Settings} active={pathname.startsWith("/admin-config")} activeRef={activeRef} />
            </Group>

            <Group title="Website">
              <NavLink href="/website-content" label="Website content" icon={Globe2} active={pathname.startsWith("/website-content")} activeRef={activeRef} />
              <NavLink href="/articles" label="Articles" icon={Newspaper} active={pathname.startsWith("/articles")} activeRef={activeRef} />
              <NavLink href="/legal-pages" label="Legal pages" icon={Scale} active={pathname.startsWith("/legal-pages")} activeRef={activeRef} />
            </Group>

            <Group title="Growth">
              <NavLink href="/analytics" label="Analytics" icon={LineChart} active={pathname.startsWith("/analytics")} activeRef={activeRef} />
              <NavLink href="/feedback" label="Feedback" icon={MessageSquare} active={pathname === "/feedback"} activeRef={activeRef} />
              <NavLink href="/subscriptions" label="Subscriptions" icon={CreditCard} active={pathname === "/subscriptions"} activeRef={activeRef} />
              <CollapseMenu label="Badges" icon={Users} prefix="/member-config" activeRef={activeRef} links={[
                { href: "/member-config/all", label: "Badges List" },
                { href: "/member-config/add", label: "Add Badges" },
              ]} />
              <NavLink href="/achievements" label="Achievements" icon={Trophy} active={pathname.startsWith("/achievements")} activeRef={activeRef} />
              <NavLink href="/referrals" label="Referrals & Earn" icon={GitMerge} active={pathname === "/referrals"} activeRef={activeRef} />
              <NavLink href="/costs" label="Costs" icon={Wallet} active={pathname.startsWith("/costs")} activeRef={activeRef} />
              <CollapseMenu label="Reports" icon={FileText} prefix="/reports" activeRef={activeRef} links={[
                { href: "/reports/all", label: "All Reports" },
                { href: "/reports/add", label: "Add Report" },
              ]} />
            </Group>
          </nav>
        </div>

        <style>{`
          /* no scrollbar gutter, so the open-page tab reaches the page edge */
          .sidebar-scroll { scrollbar-width: none; }
          .sidebar-scroll::-webkit-scrollbar { display: none; }
        `}</style>
      </aside>
    </>
  );
};

export default Sidebar;
