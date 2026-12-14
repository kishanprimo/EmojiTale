"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import DashboardLayout from "@/layouts/DashboardLayout";
import StatsCards from "@/components/common/StatsCard";
import GraphCard from "@/components/Dashboard/GraphCard";
import TableHeader from "@/components/common/TableHeader";
import TableSkeleton from "@/components/common/TableSkeleton";
import Pagination from "@/components/common/Pagination";
import Tags from "@/components/common/Tag";
import DateTime from "@/components/common/DateTime";
import { Users, BookOpen, IndianRupee, SearchX } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getDashboardStats, getUserGraph, getMemberGraph } from "@/store/slices/DashboardSlice/dashboardThunk";
import { getPopularAuthors } from "@/store/slices/PopularAuthorSlices/popularAuthorThunk";
import { getSubscriptions } from "@/store/slices/SubscriptionSlices/subscriptionThunk";
import { GraphPeriod, GrowthStats } from "@/types/DashboardTypes/dashboardTypes";
import { proxiedImage } from "@/lib/imageProxy";
import { EmptyState } from "@/components/ui/kit";
import BlurOrbChart from "@/components/ui/BlurOrbChart";
import HeatTile from "@/components/ui/HeatTile";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/api$/, "");
const authorImage = (path: string) => proxiedImage(`${API_BASE}/${path}`);

const statusVariant = (status: string): "green" | "red" | "blue" | "purple" => {
  const map: Record<string, "green" | "red" | "blue" | "purple"> = {
    active: "green", expired: "red", cancelled: "red", trial: "blue", pending: "purple",
  };
  return map[status?.toLowerCase()] ?? "purple";
};

const platformVariant = (platform: string): "blue" | "green" | "purple" => {
  if (platform === "ios") return "blue";
  if (platform === "android") return "green";
  return "purple";
};

const growthChange = (growth?: GrowthStats) => {
  if (!growth) return 0;
  const percent = Math.round(Math.abs(growth.change_percent) * 100) / 100;
  return growth.trend === "down" ? -percent : percent;
};

const Dashboard = () => {
  const dispatch = useAppDispatch();

  const { stats, loading, userGraph, userGraphLoading } = useAppSelector((state) => state.dashboard);
  const { authors, meta: authorMeta, loading: authorsLoading } = useAppSelector((state) => state.popularAuthors);
  const { subscriptions, loading: subsLoading } = useAppSelector((state) => state.subscription);

  const [userPeriod, setUserPeriod] = useState<GraphPeriod>("month");
  // greeting name: the admin saved at login (read only, no request)
  const [adminName, setAdminName] = useState("Admin");
  useEffect(() => {
    try {
      const a = JSON.parse(localStorage.getItem("emotale_admin") || "null");
      if (a?.full_name) setAdminName(String(a.full_name).split(" ")[0]);
    } catch { /* keep "Admin" */ }
  }, []);
  const [userRange, setUserRange] = useState({ from: "", to: "" });
  const [authorPage, setAuthorPage] = useState(1);
  const [authorLimit, setAuthorLimit] = useState(5);

  useEffect(() => { dispatch(getDashboardStats()); }, [dispatch]);

  useEffect(() => {
    dispatch(getUserGraph({ period: userPeriod, date_from: userRange.from || undefined, date_to: userRange.to || undefined }));
  }, [dispatch, userPeriod, userRange]);

  useEffect(() => {
    dispatch(getPopularAuthors({ page: authorPage, limit: authorLimit }));
  }, [dispatch, authorPage, authorLimit]);

  useEffect(() => {
    dispatch(getSubscriptions({ page: 1, limit: 5 }));
  }, [dispatch]);

  const dashboardStats = [
    { label: "Total Users", value: stats.total_users, change: growthChange(stats.users_growth), icon: <Users size={24} className="text-[#6A3DB0]" />, bg: "bg-[#F1ECFA]" },
    { label: "Total Stories", value: stats.total_stories, change: growthChange(stats.stories_growth), icon: <BookOpen size={24} className="text-[#12B76A]" />, bg: "bg-[#ECFDF3]" },
    { label: "Total Revenue", value: `₹${stats.total_revenue}`, change: growthChange(stats.revenue_growth), icon: <IndianRupee size={24} className="text-[#F97316]" />, bg: "bg-[#FFF7ED]" },
  ];

  return (
    <DashboardLayout>
      <div className="et-page">

        <header className="et-rise mb-[26px]">
          <h1 className="et-greet">Hi, {adminName}!</h1>
          <p className="et-subtitle">
            {`How EmoTales is doing as of ${new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}.`}
          </p>
        </header>

        {/* Row 1: tinted hero (circle area = growth this month) + the three StatsCards */}
        <section className="et-bento">
          <article className="et-card et-card-tint et-rise col-span-12 min-h-[330px] min-[1181px]:col-span-8">
            <div className="grid h-full gap-2.5 min-[1181px]:grid-cols-[minmax(190px,0.8fr)_1.4fr]">
              <div className="flex flex-col justify-between gap-5">
                <div>
                  <h2 className="et-section-title !text-[19px]">This month<br />at a glance</h2>
                  <p className="et-section-sub">Circle size is growth this month</p>
                </div>
                <div className="flex flex-col gap-3">
                  {[
                    { k: "Users", c: "var(--color-sun)", g: dashboardStats[0].change },
                    { k: "Stories", c: "var(--color-coral)", g: dashboardStats[1].change },
                    { k: "Revenue", c: "var(--color-ink)", g: dashboardStats[2].change },
                  ].map((l) => (
                    <div key={l.k} className="flex items-center gap-2.5 text-[13px] text-[var(--color-ink-2)]">
                      <span className="et-legend-pill" style={{ background: l.c }} />
                      {l.k}
                      <b className="tabular-nums text-[var(--color-ink)]">{l.g >= 0 ? "+" : "−"}{Math.abs(l.g)}%</b>
                    </div>
                  ))}
                </div>
              </div>
              {loading ? (
                <div className="grid min-h-[260px] place-items-center"><span className="h-48 w-48 animate-pulse rounded-full bg-[var(--color-taupe-2,#c3b9a7)]" /></div>
              ) : (
                <BlurOrbChart
                  orbs={[
                    { key: "users", label: "Users", display: Number(stats.total_users ?? 0).toLocaleString(), size: dashboardStats[0].change, color: "var(--color-sun)" },
                    { key: "stories", label: "Stories", display: Number(stats.total_stories ?? 0).toLocaleString(), size: dashboardStats[1].change, color: "var(--color-coral)" },
                    { key: "revenue", label: "Revenue", display: `₹${Number(stats.total_revenue ?? 0).toLocaleString()}`, size: dashboardStats[2].change, color: "var(--color-ink)", dark: true },
                  ]}
                />
              )}
            </div>
          </article>
          <div className="col-span-12 min-[1181px]:col-span-4">
            <StatsCards stats={dashboardStats} cols={3} loading={loading} layout="stack" />
          </div>
        </section>

        {/* Row 2: dark heat tile (same points as the chart) + User Growth */}
        <section className="et-bento">
          <div className="col-span-12 min-[861px]:col-span-5 min-[1181px]:col-span-4">
            <HeatTile data={userGraph} period={userPeriod} loading={userGraphLoading} />
          </div>
          <div className="col-span-12 min-[861px]:col-span-7 min-[1181px]:col-span-8">
            <GraphCard
              title="User Growth"
              subtitle="New users registered over time"
              data={userGraph}
              period={userPeriod}
              onPeriodChange={setUserPeriod}
              loading={userGraphLoading}
              color="#6A3DB0"
              dateRange={userRange}
              onDateRangeChange={setUserRange}
            />
          </div>
        </section>

        {/* Popular Authors */}
        <div className="mt-8 et-rise">
          <div className="mb-3.5 flex items-end justify-between gap-3">
            <div>
              <h2 className="et-section-title">Popular authors</h2>
              <p className="et-section-sub">Ranked by reads, likes and comments on their stories</p>
            </div>
          </div>

          <div className="et-panel overflow-hidden">
            <div className="w-full overflow-x-auto">
              <table className="et-table min-w-[800px]">
                <TableHeader
                  showCheckbox={false}
                  columns={[
                    { label: "Author" },
                    { label: "Stories" },
                    { label: "Total Reads" },
                    { label: "Likes" },
                    { label: "Comments" },
                    { label: "Score" },
                  ]}
                />
                <tbody>
                  {authorsLoading ? (
                    <TableSkeleton rows={authorLimit} />
                  ) : authors.length > 0 ? (
                    authors.map((author, idx) => (
                      <tr key={author.author_id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <span className="et-id w-5 text-right">{(authorPage - 1) * authorLimit + idx + 1}</span>
                            <div className="h-9 w-9 rounded-full overflow-hidden ring-1 ring-[#E8E4EF] flex-shrink-0">
                              {author.profile_image ? (
                                <Image
                                  src={authorImage(author.profile_image) ?? ""}
                                  alt={author.author_name}
                                  width={36}
                                  height={36}
                                  unoptimized
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="h-full w-full bg-[#F1ECFA] flex items-center justify-center text-[#6A3DB0] text-xs font-bold">
                                  {author.author_name?.[0]?.toUpperCase()}
                                </div>
                              )}
                            </div>
                            <span className="font-medium text-[#221A30]">{author.author_name}</span>
                          </div>
                        </td>
                        <td className="tabular-nums">{author.story_count}</td>
                        <td className="tabular-nums">{author.total_reads}</td>
                        <td className="tabular-nums">{author.total_likes}</td>
                        <td className="tabular-nums">{author.total_comments}</td>
                        <td>
                          <span className="et-chip !bg-[#F1ECFA] !text-[#552F92] tabular-nums">
                            {author.score}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="!p-0">
                        <EmptyState icon={<SearchX size={24} />} title="No authors to rank yet" body="Authors appear here once families start reading their stories." />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4">
            <Pagination
              currentPage={authorMeta.page}
              totalPages={authorMeta.totalPages}
              rowsPerPage={authorLimit}
              onPageChange={(p) => setAuthorPage(p)}
              onRowsPerPageChange={(rows) => { setAuthorLimit(rows); setAuthorPage(1); }}
              rowsPerPageOptions={[5, 10, 20, 50]}
              showRowsPerPage
              showPageInfo
            />
          </div>
        </div>

        {/* Top Subscriptions */}
        <div className="mt-8 et-rise">
          <div className="mb-3.5">
            <h2 className="et-section-title">Latest subscriptions</h2>
            <p className="et-section-sub">The five most recent subscriptions</p>
          </div>

          <div className="et-panel overflow-hidden">
            <div className="w-full overflow-x-auto">
              <table className="et-table min-w-[1000px]">
                <TableHeader
                  showCheckbox={false}
                  columns={[
                    { label: "ID" },
                    { label: "User" },
                    { label: "Plan" },
                    { label: "Platform" },
                    { label: "Status" },
                    { label: "Renewals" },
                    { label: "Start Date" },
                    { label: "End Date" },
                  ]}
                />
                <tbody>
                  {subsLoading ? (
                    <TableSkeleton rows={5} />
                  ) : subscriptions.length > 0 ? (
                    subscriptions.map((sub) => (
                      <tr key={sub.subscription_id}>
                        <td className="et-id">#{sub.subscription_id}</td>
                        <td>
                          <p className="font-medium text-[#221A30]">{sub.user?.fullname ?? sub.user?.username ?? "—"}</p>
                          <p className="text-xs text-[#6C6580]">{sub.user?.email}</p>
                        </td>
                        <td>
                          <p className="font-medium text-[#221A30] capitalize">{sub.plan?.plan_type ?? "—"}</p>
                          <p className="text-xs text-[#6C6580]">{sub.plan?.price} {sub.plan?.currency}</p>
                        </td>
                        <td>
                          <Tags text={sub.platform} variant={platformVariant(sub.platform)} />
                        </td>
                        <td>
                          <Tags text={sub.status} variant={statusVariant(sub.status)} />
                        </td>
                        <td className="tabular-nums">{sub.renewal_count}</td>
                        <td>
                          <DateTime
                            date={new Date(sub.start_date).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                            time={new Date(sub.start_date).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                          />
                        </td>
                        <td>
                          <DateTime
                            date={new Date(sub.end_date).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                            time={new Date(sub.end_date).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                          />
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="!p-0">
                        <EmptyState icon={<SearchX size={24} />} title="No subscriptions yet" />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
