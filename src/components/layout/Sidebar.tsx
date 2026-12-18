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
  Send,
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

// Standard 2026 look: quiet rows, lavender tint on the active one, plum icon.
const rowBase =
  "relative flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-[7px] text-[13.5px] font-medium transition-colors duration-150";
const rowIdle = "text-[var(--color-ink-2)] hover:bg-[var(--color-tile)] hover:text-[var(--color-ink)]";
const rowActive = "bg-[var(--color-plum-soft)] text-[var(--color-plum)] font-semibold";

/** The curved notches that join the active tab to the page. */
function TabNotches() {
  return null;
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
      <Icon size={16} strokeWidth={1.9} className={active ? "text-[var(--color-plum)]" : "text-[var(--color-muted)]"} />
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
        className={`${rowBase} justify-between ${active ? "text-[var(--color-ink)]" : rowIdle}`}
      >
        <span className="flex items-center gap-3">
          <Icon size={16} strokeWidth={1.9} className={active ? "text-[var(--color-plum)]" : "text-[var(--color-muted)]"} />
          {label}
        </span>
        <ChevronDown
          size={14}
          className={`text-[var(--color-faint)] transition-transform duration-200 ${open ? "" : "-rotate-90"}`}
        />
      </button>
      {open && (
        <div className="relative ml-[17px] mt-0.5 mb-1 border-l border-[var(--color-line)] pl-2">
          {links.map((link) => {
            const linkActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                ref={linkActive ? activeRef : undefined}
                aria-current={linkActive ? "page" : undefined}
                className={`relative block rounded-[8px] px-2.5 py-[6px] text-[13px] transition-colors duration-150 ${linkActive
                  ? "bg-[var(--color-plum-soft)] font-semibold text-[var(--color-plum)]"
                  : "text-[var(--color-ink-2)] hover:bg-[var(--color-tile)] hover:text-[var(--color-ink)]"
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
      <p className="mb-1 px-2.5 text-[11.5px] font-medium text-[var(--color-muted)]">
        {title}
      </p>
      <div className="space-y-px">{children}</div>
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
          className="fixed inset-0 z-30 bg-[rgb(9_9_11/0.4)] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-40 flex h-screen w-[240px] flex-col border-r border-[var(--color-line)] bg-[#fafafa] transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        {/* Logo on a paper label, like the title on a book's spine */}
        <div className="flex h-[56px] shrink-0 items-center px-4">
          <Link href="/dashboard" className="flex items-center">
            <Image src="/Login/login_logo.png" alt="EmoTales" width={122} height={28} priority />
          </Link>
        </div>

        {/* Menu */}
        <div ref={scrollRef} className="sidebar-scroll flex-1 overflow-y-auto px-3 pt-2 pb-6">
          <nav className="space-y-5">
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

            <Group title="Emails">
              <NavLink href="/emails" label="Emails" icon={Send} active={pathname.startsWith("/emails")} activeRef={activeRef} />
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
