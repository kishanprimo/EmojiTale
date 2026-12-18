import axios from "@/lib/axiosConfiguration";

/** First-party product analytics (backend: /api/admin/analytics/*). Days are UTC. */

export interface DailyRow {
    day: string;
    active: number;
    sessions: number;
    installs: number;
    signups: number;
    purchases: number;
    crashes: number;
}

export interface Overview {
    daily: DailyRow[];
    totals: {
        active: number;
        sessions: number;
        installs: number;
        signups: number;
        trials: number;
        paid: number;
        renewals: number;
        cancellations: number;
        stories_finished: number;
        stories_created: number;
        crash_free_sessions_pct: number;
        median_session_s: number;
        avg_session_s: number;
    };
    stickiness: { dau: number; wau: number; mau: number; dau_mau_pct: number };
}

export interface ErrorRow {
    kind: string | null;
    message: string;
    fatal: boolean;
    count: number;
    people: number;
    last_seen: string;
    top_screen: string | null;
    versions: string[] | null;
    platforms: string[] | null;
    sample_stack: string | null;
}
export interface ApiErrorRow {
    method: string | null;
    path: string | null;
    status: string | null;
    count: number;
    people: number;
    avg_ms: number;
    last_seen: string;
}
export interface FeatureFailureRow {
    name: string;
    reason: string;
    count: number;
    people: number;
    last_seen: string;
}
export interface Errors {
    errors: ErrorRow[];
    api: ApiErrorRow[];
    feature_failures: FeatureFailureRow[];
}

export interface FunnelStep {
    step: string;
    name: string;
    count: number;
    pct_of_start: number;
    pct_of_previous: number;
    dropped: number;
    median_time_from_previous_s: number | null;
}
export interface FunnelDef {
    key: string;
    title: string;
    steps: { name: string; label?: string; prop?: string; value?: string }[];
}

export interface ScreenRow {
    screen: string;
    views: number;
    people: number;
    exits: number;
    exit_share_pct: number;
    exit_rate_pct: number;
    median_time_s: number | null;
}

export interface FeatureRow {
    key: string;
    title: string;
    used: number;
    used_pct: number;
    used_return_pct: number;
    not_used_return_pct: number;
    lift_points: number;
}
export interface Features {
    cohort: number;
    cohort_return_pct: number;
    note: string;
    features: FeatureRow[];
}

export interface UsageRow {
    key: string;
    title: string;
    /** feature = something people do; place = a screen they open. */
    group: "feature" | "place";
    people: number;
    /** Share of everyone who opened the app in the range. */
    reach_pct: number;
    /** Share of the people paying (or on trial) today, and of everyone else. */
    paid_pct: number;
    free_pct: number;
    sessions: number;
    times: number;
    /** Same number of days before the range; null when tracking did not cover them. */
    previous_reach_pct: number | null;
}
export interface Usage {
    active: number;
    active_paid: number;
    active_free: number;
    features: UsageRow[];
}

export interface RetentionRow {
    cohort: string;
    size: number;
    weeks: number[];
}

export interface DailyRetention {
    /** One row per first day; days[0] is the first day itself. partial = today, still running. */
    cohorts: { cohort: string; size: number; days: { people: number; pct: number; partial: boolean }[] }[];
    /** Over finished days only; null when no group is old enough yet. */
    average: ({ size: number; pct: number } | null)[];
}

export type PeopleSegment = "regular" | "returning" | "quiet" | "one_day" | "new";
export interface ActivePerson {
    user_id: number | null;
    install_id: string | null;
    name: string | null;
    email: string | null;
    is_premium: boolean | null;
    joined_at: string | null;
    platform: string | null;
    app_version: string | null;
    segment: PeopleSegment;
    first_day: string;
    last_seen: string;
    days_active: number;
    sessions: number;
    active_days: string[];
}
export interface ActivePeople {
    total: number;
    segments: Record<PeopleSegment, number>;
    matching: number;
    people: ActivePerson[];
}

export interface CountRow {
    value: string | null;
    count: number;
    people: number;
    story_type?: string | null;
}
export interface Feedback {
    ratings: CountRow[];
    ratings_by_type: CountRow[];
    paywall_reasons: CountRow[];
    cancel_reasons: CountRow[];
    least_liked_stories: { story_type: string | null; story_id: string | null; meh: number; ratings: number }[];
}

export interface EventRow {
    name: string;
    source: string;
    count: number;
    people: number;
}

export interface TimelineRow {
    occurred_at: string;
    name: string;
    source: string;
    screen: string | null;
    session_id: string | null;
    member_id: number | null;
    platform: string | null;
    app_version: string | null;
    props: Record<string, string | number | boolean> | null;
}

export type Range = { from: string; to: string };

const data = <T,>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);
const get = <T,>(path: string, params: object) => data<T>(axios.get(`/admin/analytics${path}`, { params }));

export const analyticsApi = {
    overview: (r: Range) => get<Overview>("/overview", r),
    errors: (r: Range) => get<Errors>("/errors", r),
    screens: (r: Range) => get<ScreenRow[]>("/screens", r),
    features: (r: Range) => get<Features>("/features", r),
    usage: (r: Range) => get<Usage>("/usage", r),
    feedback: (r: Range) => get<Feedback>("/feedback", r),
    events: (r: Range) => get<EventRow[]>("/events", r),
    funnels: () => get<{ funnels: FunnelDef[] }>("/funnels", {}),
    funnel: (r: Range, opts: { key?: string; steps?: string; window_days?: number }) =>
        get<{ window_days: number; steps: FunnelStep[] }>("/funnel", { ...r, ...opts }),
    retention: (weeks = 8) => get<RetentionRow[]>("/retention", { weeks }),
    dailyRetention: (r: Range) => get<DailyRetention>("/retention/daily", r),
    activePeople: (r: Range, opts: { segment?: PeopleSegment; first_day?: string; search?: string; limit?: number; offset?: number }) =>
        get<ActivePeople>("/active-people", { ...r, ...opts }),
    timeline: (who: { user_id?: number; install_id?: string }, limit = 300) => get<TimelineRow[]>("/timeline", { ...who, limit }),
};

/** Plain words for screen route names the app reports. */
export const screenLabel = (s: string | null) => {
    if (!s) return "—";
    return s.replace(/^\//, "").replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
};

export const duration = (s: number | null | undefined) => {
    if (s === null || s === undefined || Number.isNaN(s)) return "—";
    if (s < 60) return `${Math.round(s)} s`;
    if (s < 3600) return `${Math.floor(s / 60)} m ${Math.round(s % 60)} s`;
    return `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} m`;
};

export const ago = (iso: string) => {
    const ms = Date.now() - new Date(iso).getTime();
    const m = Math.round(ms / 60000);
    if (m < 60) return `${m} min ago`;
    const h = Math.round(m / 60);
    if (h < 48) return `${h} h ago`;
    return `${Math.round(h / 24)} days ago`;
};
