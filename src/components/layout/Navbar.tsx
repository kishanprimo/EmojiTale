"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
    Menu,
    LogOut,
    User,
} from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import { logout } from "@/store/slices/AuthSlice/loginSlice";

type NavbarProps = {
    sidebarOpen: boolean;
    setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
};
const Navbar = ({
    sidebarOpen,
    setSidebarOpen,
}: NavbarProps) => {
    const router = useRouter();
    const dispatch = useAppDispatch();
    const [profileOpen, setProfileOpen] = useState(false);

    const profileRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                profileRef.current &&
                !profileRef.current.contains(event.target as Node)
            ) {
                setProfileOpen(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);

        return () =>
            document.removeEventListener(
                "mousedown",
                handleClickOutside
            );
    }, []);
    return (
        <header
            className="fixed top-0 right-0 z-30 flex h-[56px] w-full items-center justify-between border-b border-[var(--color-line)] bg-white/90 px-4 backdrop-blur lg:w-[calc(100%-240px)] lg:px-6"
        >

            <div className="flex w-full items-center justify-between">

                {/* Mobile Menu */}

                <button
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                    className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--color-line)] bg-white text-[var(--color-ink)] hover:bg-[var(--color-tile)] lg:hidden"
                    aria-label="Open menu"
                >
                    <Menu
                        size={18}
                        strokeWidth={2}
                        className="text-[var(--color-ink)]"
                    />
                </button>

                {/* Right Side */}

                <div className="ml-auto flex items-center gap-5">


                    {/* Avatar */}

                    <div
                        className="relative"
                        ref={profileRef}
                    >
                        <button
                            onClick={() => setProfileOpen(!profileOpen)}
                            aria-label="Account menu"
                            aria-expanded={profileOpen}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--color-line)] bg-[var(--color-tile)] text-[12px] font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-tile-2)]"
                        >
                            A
                        </button>

                        {profileOpen && (
                            <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-[10px] border border-[var(--color-line)] bg-white shadow-[0_10px_30px_-12px_rgba(0,0,0,0.18)]">

                                {/* Profile */}

                                <div className="flex items-center gap-3 border-b border-[var(--color-line)] px-4 py-3">

                                    <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-line)] bg-[var(--color-tile)] text-[13px] font-semibold text-[var(--color-ink)]">
                                        A
                                    </div>

                                    <div>
                                        <h3 className="text-[13.5px] font-semibold text-[var(--color-ink)]">
                                            Admin
                                        </h3>

                                        <p className="text-[12.5px] text-[var(--color-muted)]">
                                            admin@emotale.com
                                        </p>
                                    </div>

                                </div>

                                {/* My Profile */}

                                <button
                                    className="flex w-full cursor-pointer items-center gap-2.5 px-4 py-2.5 text-left text-[13.5px] text-[var(--color-ink-2)] hover:bg-[var(--color-tile)]"
                                >
                                    <User size={16} />
                                    My Profile
                                </button>

                                {/* Logout */}

                                <button
                                    onClick={() => {
                                        dispatch(logout());
                                        router.replace("/login");
                                    }}
                                    type="button"
                                    className="flex w-full cursor-pointer items-center gap-2.5 border-t border-[var(--color-line)] px-4 py-2.5 text-left text-[13.5px] font-semibold text-[#b91c1c] transition-colors hover:bg-[#fef2f2]"
                                    style={{ cursor: "pointer" }}
                                >
                                    <LogOut size={16} className="pointer-events-none" />
                                    <span className="cursor-pointer">Sign Out</span>
                                </button>

                            </div>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Navbar;