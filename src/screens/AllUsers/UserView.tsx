"use client";

import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getMembers } from "@/store/slices/UserSlice/memberThunk";
import { AppDispatch, RootState } from "@/store/store";
import { getUserById } from "@/store/slices/UserSlice/userViewThunk";
import { clearUserView } from "@/store/slices/UserSlice/userViewSlice";
import DashboardLayout from "@/layouts/DashboardLayout";
import { useRouter } from "next/navigation";
import {
    ArrowLeft, Mail, User, Globe, Calendar,
    Flame, BookOpen, Users, Zap, Crown, Receipt,
    Star, Hash, Smartphone, CreditCard, CheckCircle2,
    XCircle, ShieldCheck, Sparkles, MapPin,
} from "lucide-react";
import Tags from "@/components/common/Tag";
import Pagination from "@/components/common/Pagination";
import TableHeader from "@/components/common/TableHeader";
import DateTime from "@/components/common/DateTime";
import { proxiedImage } from "@/lib/imageProxy";
import { getMemberStories } from "@/store/slices/UserSlice/memberStoriesThunk";
import StatsCards from "@/components/common/StatsCard";
import TableSkeleton from "@/components/common/TableSkeleton";
import { EmptyState } from "@/components/ui/kit";
import UserActivity from "./UserActivity";

interface Props { userId: number; }

export default function UserView({ userId }: Props) {
    const router = useRouter();
    const dispatch = useDispatch<AppDispatch>();
    const { user, loading, error } = useSelector((state: RootState) => state.userView);
    const {
        members,
        pagination,
        loading: membersLoading,
    } = useSelector(
        (state: RootState) => state.members
    );
    const {
        stories,
        pagination: storyPagination,
        loading: storiesLoading,
    } = useSelector(
        (state: RootState) => state.memberStories
    );
    const [memberPage, setMemberPage] = useState(1);
    const [storyPage, setStoryPage] = useState(1);
    const [membersPerPage, setMembersPerPage] = useState(5);
    const [storiesPerPage, setStoriesPerPage] = useState(5);
    const [selectedStory, setSelectedStory] = useState<any>(null);
    const [isStoryModalOpen, setIsStoryModalOpen] = useState(false);

    useEffect(() => {
        dispatch(getUserById(userId));
        return () => { dispatch(clearUserView()); };
    }, [userId, dispatch]);
    useEffect(() => {
        dispatch(
            getMembers({
                userId,
                page: memberPage,
                limit: membersPerPage,
            })
        );
    }, [
        dispatch,
        userId,
        memberPage,
        membersPerPage,
    ]);
    useEffect(() => {
        dispatch(
            getMemberStories({
                userId,
                page: storyPage,
                limit: storiesPerPage,
            })
        );
    }, [
        dispatch,
        userId,
        storyPage,
        storiesPerPage,
    ]);
    const memberData = members[userId] ?? [];

    const pagedMembers = memberData;

    const storyData = stories[userId] ?? [];

    const pagedStories = storyData;

    const initials = (user?.fullname || user?.username || "U").charAt(0).toUpperCase();
    const joinDate = user ? new Date(user.createdAt).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" }) : "";
    const joinTime = user ? new Date(user.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }) : "";

    const sub = user?.current_plan?.subscription;
    const plan = user?.current_plan?.plan;
    const isActiveSub = sub?.status === "active";
    const subEndDate = sub?.end_date
        ? new Date(sub.end_date).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" })
        : null;
    const subStartDate = sub?.start_date
        ? new Date(sub.start_date).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" })
        : null;

    return (
        <DashboardLayout>
            <div className="et-page">

                {/* Back */}
                <button
                    onClick={() => router.push("/users")}
                    className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#6A3DB0] transition-colors hover:text-[#552F92]"
                >
                    <ArrowLeft size={16} />
                    Back to users
                </button>

                {loading && (
                    <div className="space-y-6">

                        {/* Profile Skeleton */}
                        <div className="et-panel h-[150px] animate-pulse" />

                        {/* Stats Skeleton */}
                        <StatsCards
                            loading
                            cols={3}
                            stats={[
                                {
                                    label: "",
                                    value: "",
                                    icon: <Users size={24} />,
                                    bg: "bg-[#F3EEFB]",
                                },
                                {
                                    label: "",
                                    value: "",
                                    icon: <BookOpen size={24} />,
                                    bg: "bg-[#ECFDF5]",
                                },
                                {
                                    label: "",
                                    value: "",
                                    icon: <Zap size={24} />,
                                    bg: "bg-amber-50",
                                },
                            ]}
                        />

                        {/* Detail Skeletons */}
                        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                            <div className="et-panel overflow-hidden">
                                <table className="w-full">
                                    <tbody>
                                        <TableSkeleton rows={6} />
                                    </tbody>
                                </table>
                            </div>
                            <div className="et-panel overflow-hidden">
                                <table className="w-full">
                                    <tbody>
                                        <TableSkeleton rows={6} />
                                    </tbody>
                                </table>
                            </div>
                        </div>

                    </div>
                )}
                {error && (
                    <div className="mb-4 rounded-[14px] border border-[#F4CDD4] bg-[#FDF1F3] px-4 py-3 text-sm text-[#C8324A]">{error}</div>
                )}

                {user && (
                    <>
                        {/* ── Profile header ── */}
                        <section className="et-panel mb-6">
                            <div className="flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between">

                                <div className="flex min-w-0 items-center gap-5">
                                    {/* Avatar */}
                                    <div className="relative shrink-0">
                                        {user.avatar?.avatar_media ? (
                                            <img
                                                src={proxiedImage(user.avatar.avatar_media)}
                                                alt={user.avatar.name}
                                                className="h-[76px] w-[76px] rounded-[18px] bg-[#FAF8FC] object-cover ring-1 ring-[#E8E4EF]"
                                            />
                                        ) : (
                                            <div className="flex h-[76px] w-[76px] items-center justify-center rounded-[18px] bg-[#F1ECFA] font-[family-name:var(--font-display)] text-[30px] font-semibold text-[#552F92]">
                                                {initials}
                                            </div>
                                        )}
                                        {/* Status dot */}
                                        <span className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-[3px] border-white ${user.is_deleted ? "bg-[#E0607A]" : "bg-emerald-500"}`} />
                                    </div>

                                    {/* Name + identity */}
                                    <div className="min-w-0">
                                        <h1 className="et-title truncate !text-[24px]">
                                            {user.fullname || "—"}
                                        </h1>
                                        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-[#6C6580]">
                                            <span className="truncate">{user.email}</span>
                                            <span className="text-[#D6D0E0]">·</span>
                                            <span>@{user.username || "—"}</span>
                                        </p>
                                        <div className="mt-3 flex flex-wrap items-center gap-2">
                                            <Tags text={user.is_deleted ? "Inactive" : "Active"} variant={user.is_deleted ? "red" : "green"} />
                                            <Tags text={user.login_type} variant="blue" />
                                            {user.is_premium && (
                                                <span className="et-chip !bg-amber-50 !text-amber-700">
                                                    <Sparkles size={12} />
                                                    Premium
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="shrink-0">
                                    <button
                                        onClick={() => router.push(`/users/xp-history/${userId}`)}
                                        className="et-btn et-btn-secondary"
                                    >
                                        <Receipt size={16} />
                                        XP and billing history
                                    </button>
                                </div>

                            </div>
                        </section>

                        {/* ── At a glance ── */}
                        <StatsCards
                            cols={3}
                            stats={[
                                {
                                    label: "Children",
                                    value: pagination?.total ?? 0,
                                    icon: <Users size={24} className="text-[#6A3DB0]" />,
                                    bg: "bg-[#F3EEFB]",
                                },
                                {
                                    label: "Stories created",
                                    value: storyPagination?.total ?? 0,
                                    icon: <BookOpen size={24} className="text-emerald-600" />,
                                    bg: "bg-[#ECFDF5]",
                                },
                                {
                                    label: "XP balance",
                                    value: user.xp.toLocaleString(),
                                    icon: <Zap size={24} className="text-amber-500" />,
                                    bg: "bg-amber-50",
                                },
                            ]}
                        />

                        {/* ── Account + Plan ── */}
                        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">

                            {/* Account details */}
                            <section className="et-panel">
                                <div className="et-panel-head">
                                    <div>
                                        <h2 className="et-section-title">Account</h2>
                                        <p className="et-section-sub">Who this parent is and how they signed up</p>
                                    </div>
                                </div>
                                <dl className="grid grid-cols-1 gap-x-8 px-[22px] py-2 sm:grid-cols-2">
                                    <DetailRow icon={<Mail size={15} />} label="Email" value={<span className="break-all">{user.email}</span>} />
                                    <DetailRow icon={<User size={15} />} label="Username" value={`@${user.username || "—"}`} />
                                    <DetailRow
                                        icon={<Calendar size={15} />}
                                        label="Joined"
                                        value={<>{joinDate} <span className="text-[#A39DB3]">· {joinTime}</span></>}
                                    />
                                    <DetailRow icon={<ShieldCheck size={15} />} label="Sign-in method" value={<span className="capitalize">{user.login_type}</span>} />
                                    {user.age && (
                                        <DetailRow icon={<User size={15} />} label="Age" value={user.age} />
                                    )}
                                    {user.gender && (
                                        <DetailRow icon={<ShieldCheck size={15} />} label="Gender" value={<span className="capitalize">{user.gender}</span>} />
                                    )}
                                    {(user.city || user.region || user.country) && (
                                        <DetailRow
                                            icon={<MapPin size={15} />}
                                            label="Location"
                                            value={
                                                <>
                                                    {[user.city, user.region, user.country].filter(Boolean).join(", ")}
                                                    {user.postal_code && (
                                                        <span className="text-[#A39DB3]"> · {user.postal_code}</span>
                                                    )}
                                                </>
                                            }
                                        />
                                    )}
                                    {user.referral_code && (
                                        <DetailRow
                                            icon={<Hash size={15} />}
                                            label="Referral code"
                                            value={<span className="font-mono font-semibold tracking-wide">{user.referral_code}</span>}
                                        />
                                    )}
                                    {user.device_token && (
                                        <DetailRow
                                            icon={<Smartphone size={15} />}
                                            label="Device token"
                                            value={<span className="block max-w-full truncate text-xs text-[#8A8399]">{user.device_token}</span>}
                                        />
                                    )}
                                </dl>
                            </section>

                            {/* Plan */}
                            <section className="et-panel">
                                <div className="et-panel-head">
                                    <div className="flex items-center gap-2.5">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-amber-50">
                                            <Crown size={15} className="text-amber-500" />
                                        </div>
                                        <h2 className="et-section-title">Plan</h2>
                                    </div>
                                    {isActiveSub ? (
                                        <span className="et-chip !bg-emerald-50 !text-emerald-700">
                                            <CheckCircle2 size={12} />
                                            Active
                                        </span>
                                    ) : (
                                        <span className="et-chip !bg-[#F2EFF6] !text-[#6C6580]">
                                            Free
                                        </span>
                                    )}
                                </div>

                                <div className="et-panel-body">
                                    {/* Plan name + price */}
                                    <p className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#221A30] break-words">
                                        {plan?.revenuecat_product_id || `${user.current_plan.tier_label} Plan`}
                                    </p>
                                    {plan && (
                                        <p className="mt-1 text-sm text-[#6C6580]">
                                            <span className="font-semibold text-[#6A3DB0]">
                                                {plan.currency} {plan.price}
                                            </span>
                                            <span className="ml-1">/ {plan.plan_type}</span>
                                        </p>
                                    )}

                                    {/* Subscription details */}
                                    {sub && (
                                        <div className="et-well mt-5 divide-y divide-[#EFEBF4] px-4">
                                            {subStartDate && (
                                                <div className="flex items-center justify-between py-2.5 text-sm">
                                                    <span className="text-[#8A8399]">Started</span>
                                                    <span className="font-medium text-[#3E3650]">{subStartDate}</span>
                                                </div>
                                            )}
                                            {subEndDate && (
                                                <div className="flex items-center justify-between py-2.5 text-sm">
                                                    <span className="text-[#8A8399]">Renews</span>
                                                    <span className="font-medium text-[#3E3650]">{subEndDate}</span>
                                                </div>
                                            )}
                                            {sub.platform && (
                                                <div className="flex items-center justify-between py-2.5 text-sm">
                                                    <span className="text-[#8A8399]">Platform</span>
                                                    <span className="font-medium capitalize text-[#3E3650]">{sub.platform}</span>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </section>

                        </div>
                    </>
                )}

                {/* ── Activity ── */}
                <UserActivity userId={userId} />

                {/* ── Children ── */}
                <div className="mt-10">
                    <div className="mb-3.5 flex items-end justify-between gap-3">
                        <div>
                            <h2 className="et-section-title">Children ({pagination?.total ?? 0})</h2>
                            <p className="et-section-sub">Child profiles on this account and their reading streaks</p>
                        </div>
                    </div>
                    <div className="et-panel overflow-hidden">
                        <div className="w-full overflow-x-auto">
                            <table className="et-table min-w-[760px]">
                                <TableHeader
                                    showCheckbox={false}
                                    columns={[
                                        { label: "Avatar" },
                                        { label: "Name" },
                                        { label: "Gender" },
                                        { label: "Age group" },
                                        { label: "Relation" },
                                        { label: "Streak" },
                                        { label: "Last story" },
                                    ]}
                                />
                                <tbody>

                                    {membersLoading ? (

                                        <TableSkeleton rows={5} />

                                    ) : pagedMembers.length > 0 ? (

                                        pagedMembers.map((member) => (

                                            <tr key={member.member_id}>

                                                {/* IMAGE */}
                                                <td>
                                                    {member.avatar?.avatar_media ? (
                                                        <img
                                                            src={proxiedImage(member.avatar.avatar_media)}
                                                            alt={member.fullname}
                                                            className="h-10 w-10 rounded-full bg-[#FAF8FC] object-cover ring-1 ring-[#E8E4EF]"
                                                        />
                                                    ) : (
                                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F1ECFA] font-[family-name:var(--font-display)] text-sm font-semibold text-[#552F92]">
                                                            {member.fullname.charAt(0).toUpperCase()}
                                                        </div>
                                                    )}
                                                </td>

                                                {/* NAME */}
                                                <td className="font-medium text-[#221A30]">
                                                    {member.fullname}
                                                </td>

                                                {/* GENDER */}
                                                <td>
                                                    <Tags
                                                        text={
                                                            member.gender.charAt(0).toUpperCase() +
                                                            member.gender.slice(1)
                                                        }
                                                        variant={
                                                            member.gender === "male"
                                                                ? "blue"
                                                                : "purple"
                                                        }
                                                    />
                                                </td>

                                                {/* AGE */}
                                                <td className="text-[#544C66]">
                                                    {member.age_group ?? "N/A"} yrs
                                                </td>

                                                {/* RELATION */}
                                                <td className="text-[#544C66]">
                                                    {member.relationships?.relationship_type ?? "N/A"}
                                                </td>

                                                {/* STREAK */}
                                                <td>
                                                    <div className="flex items-center gap-1">
                                                        <Flame
                                                            size={14}
                                                            className="text-orange-500"
                                                        />
                                                        <span className="tabular-nums font-semibold text-orange-600">
                                                            {member.current_streak}
                                                        </span>
                                                    </div>
                                                </td>

                                                {/* LAST STORY */}
                                                <td>
                                                    {member.last_story_at ? (
                                                        <DateTime
                                                            date={new Date(
                                                                member.last_story_at
                                                            ).toLocaleDateString("en-US", {
                                                                month: "short",
                                                                day: "2-digit",
                                                                year: "numeric",
                                                            })}
                                                            time={new Date(
                                                                member.last_story_at
                                                            ).toLocaleTimeString("en-US", {
                                                                hour: "numeric",
                                                                minute: "2-digit",
                                                                hour12: true,
                                                            })}
                                                        />
                                                    ) : (
                                                        <span className="text-[#A39DB3]">
                                                            N/A
                                                        </span>
                                                    )}
                                                </td>

                                            </tr>

                                        ))

                                    ) : (

                                        <tr>
                                            <td colSpan={7} className="!p-0">
                                                <EmptyState
                                                    icon={<Users size={24} />}
                                                    title="No children yet"
                                                    body="This parent hasn't added a child profile in the app."
                                                />
                                            </td>
                                        </tr>

                                    )}

                                </tbody>
                            </table>
                        </div>
                    </div>
                    <div className="mt-4">
                        <Pagination
                            currentPage={
                                pagination?.total
                                    ? pagination.page
                                    : 1
                            }
                            totalPages={
                                pagination?.total
                                    ? pagination.totalPages
                                    : 1
                            }
                            rowsPerPage={membersPerPage}
                            onPageChange={setMemberPage}
                            onRowsPerPageChange={(rows) => { setMembersPerPage(rows); setMemberPage(1); }}
                            showRowsPerPage
                            showPageInfo
                        />
                    </div>
                </div>

                {/* ── Stories ── */}
                <div className="mt-10">
                    <div className="mb-3.5 flex items-end justify-between gap-3">
                        <div>
                            <h2 className="et-section-title">Stories ({storyPagination?.total ?? 0})</h2>
                            <p className="et-section-sub">AI stories this family has created, newest first</p>
                        </div>
                    </div>
                    <div className="et-panel overflow-hidden">
                        <div className="w-full overflow-x-auto">
                            <table className="et-table min-w-[900px] table-fixed">
                                <TableHeader
                                    showCheckbox={false}
                                    columns={[
                                        { label: "Avatar", className: "w-[84px]" },
                                        { label: "Child", className: "w-[160px]" },
                                        { label: "Title", className: "w-[220px]" },
                                        { label: "Story" },
                                        { label: "Visibility", className: "w-[120px]" },
                                        { label: "Created", className: "w-[140px]" },

                                    ]}
                                />
                                <tbody>

                                    {storiesLoading ? (

                                        <TableSkeleton rows={5} />

                                    ) : pagedStories.length > 0 ? (

                                        pagedStories.map((story) => (

                                            <tr key={story.aigeneratedstory_id}>

                                                {/* IMAGE */}
                                                <td>
                                                    {story.member.avatar?.avatar_media ? (
                                                        <img
                                                            src={proxiedImage(
                                                                story.member.avatar.avatar_media
                                                            )}
                                                            alt={story.member.fullname}
                                                            className="h-10 w-10 rounded-full bg-[#FAF8FC] object-cover ring-1 ring-[#E8E4EF]"
                                                        />
                                                    ) : (
                                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F1ECFA] font-[family-name:var(--font-display)] text-sm font-semibold text-[#552F92]">
                                                            {story.member.fullname.charAt(0).toUpperCase()}
                                                        </div>
                                                    )}
                                                </td>

                                                {/* MEMBER */}
                                                <td className="truncate font-medium text-[#221A30]">
                                                    {story.member.fullname}
                                                </td>

                                                {/* STORY TITLE */}
                                                <td>
                                                    <p className="truncate font-medium text-[#221A30]">
                                                        {story.title}
                                                    </p>
                                                </td>

                                                {/* CONTENT */}
                                                <td>
                                                    <div className="w-full">
                                                        <p className="truncate text-[#6C6580]">
                                                            {story.content}
                                                        </p>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedStory(story);
                                                                setIsStoryModalOpen(true);
                                                            }}
                                                            className="mt-1 text-xs font-semibold text-[#6A3DB0] hover:underline"
                                                        >
                                                            Read story
                                                        </button>
                                                    </div>
                                                </td>

                                                {/* PUBLIC */}
                                                <td>
                                                    <Tags
                                                        text={story.public ? "Public" : "Private"}
                                                        variant={story.public ? "green" : "red"}
                                                    />
                                                </td>

                                                {/* Created At */}
                                                <td>
                                                    <span className="whitespace-nowrap text-[#544C66]">
                                                        {new Date(story.created_at).toLocaleDateString("en-US", {
                                                            month: "short",
                                                            day: "2-digit",
                                                            year: "numeric",
                                                        })}
                                                    </span>
                                                </td>


                                            </tr>

                                        ))

                                    ) : (

                                        <tr>
                                            <td colSpan={7} className="!p-0">
                                                <EmptyState
                                                    icon={<BookOpen size={24} />}
                                                    title="No stories yet"
                                                    body="Stories this family creates in the app will be listed here."
                                                />
                                            </td>
                                        </tr>

                                    )}

                                </tbody>
                            </table>
                        </div>
                    </div>
                    <div className="mt-4">
                        <Pagination
                            currentPage={
                                storyPagination?.total
                                    ? storyPagination.page
                                    : 1
                            }
                            totalPages={
                                storyPagination?.total
                                    ? storyPagination.totalPages
                                    : 1
                            }
                            rowsPerPage={storiesPerPage}
                            onPageChange={setStoryPage}
                            onRowsPerPageChange={(rows) => { setStoriesPerPage(rows); setStoryPage(1); }}
                            showRowsPerPage
                            showPageInfo
                        />
                    </div>
                </div>
            </div>
            {/* Story Details Modal */}

            {isStoryModalOpen && selectedStory && (

                <div
                    className="et-backdrop animate-in fade-in duration-200"
                >

                    <div
                        className="et-modal relative max-w-4xl overflow-hidden animate-in zoom-in-95 duration-300"
                    >

                        {/* Header */}
                        <div className="flex items-start justify-between gap-4 border-b border-[#EFEBF4] px-7 py-5">
                            <div>
                                <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#221A30]">
                                    Story details
                                </h2>
                                <p className="mt-0.5 text-sm text-[#6C6580]">
                                    An AI story this family created in the app
                                </p>
                            </div>

                            <button
                                onClick={() => {
                                    setIsStoryModalOpen(false);
                                    setSelectedStory(null);
                                }}
                                aria-label="Close"
                                className="et-icon-btn"
                            >
                                <XCircle size={20} />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="max-h-[75vh] space-y-7 overflow-y-auto px-7 py-6">

                            {/* Member */}
                            <div className="et-well flex items-center gap-4 p-4">

                                {selectedStory.member.avatar?.avatar_media ? (

                                    <img
                                        src={proxiedImage(
                                            selectedStory.member.avatar.avatar_media
                                        )}
                                        alt={selectedStory.member.fullname}
                                        className="h-14 w-14 rounded-full bg-white object-cover ring-1 ring-[#E8E4EF]"
                                    />

                                ) : (

                                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F1ECFA] font-[family-name:var(--font-display)] text-xl font-semibold text-[#552F92]">
                                        {selectedStory.member.fullname.charAt(0)}
                                    </div>

                                )}

                                <div>
                                    <h3 className="font-[family-name:var(--font-display)] text-base font-semibold text-[#221A30]">
                                        {selectedStory.member.fullname}
                                    </h3>
                                    <p className="mt-0.5 text-sm text-[#6C6580]">
                                        Child ID #{selectedStory.member.member_id}
                                    </p>
                                </div>

                            </div>

                            {/* Story */}
                            <div>
                                <h3 className="mb-3 font-[family-name:var(--font-display)] text-2xl font-semibold text-[#221A30]">
                                    {selectedStory.title}
                                </h3>
                                <div className="rounded-[16px] border border-[#EFEBF4] bg-[#FCFBFE] p-6">
                                    <p className="whitespace-pre-wrap text-[15px] leading-8 text-[#3E3650]">
                                        {selectedStory.content}
                                    </p>
                                </div>
                            </div>

                            {/* AI Details */}
                            <div>
                                <h3 className="et-section-title mb-3">
                                    Generation details
                                </h3>
                                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">

                                    <InfoCard
                                        title="AI cost"
                                        value={`$${selectedStory.ai_cost_usd}`}
                                    />

                                    <InfoCard
                                        title="Reads"
                                        value={selectedStory.read_count}
                                    />

                                    <InfoCard
                                        title="Visibility"
                                        value={
                                            selectedStory.public
                                                ? "Public"
                                                : "Private"
                                        }
                                    />

                                    <InfoCard
                                        title="Created"
                                        value={new Date(
                                            selectedStory.created_at
                                        ).toLocaleString()}
                                    />

                                </div>
                            </div>

                        </div>

                    </div>

                </div>

            )}

        </DashboardLayout>
    );
}
function InfoCard({
    title,
    value,
}: {
    title: string;
    value: React.ReactNode;
}) {
    return (
        <div className="et-well px-4 py-3.5">
            <p className="text-xs font-medium text-[#8A8399]">
                {title}
            </p>

            <p className="mt-1 text-[15px] font-semibold text-[#221A30] break-all">
                {value}
            </p>
        </div>
    );
}

function DetailRow({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: React.ReactNode;
}) {
    return (
        <div className="flex min-w-0 items-start gap-3 border-b border-[#F2EFF6] py-3.5">
            <span className="mt-0.5 shrink-0 text-[#A39DB3]">{icon}</span>
            <div className="min-w-0">
                <dt className="text-xs font-medium text-[#8A8399]">{label}</dt>
                <dd className="mt-0.5 text-sm text-[#221A30]">{value}</dd>
            </div>
        </div>
    );
}
