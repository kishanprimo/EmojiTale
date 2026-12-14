import axios from "@/lib/axiosConfiguration";

/** App running costs (backend: /api/admin/costs/*). All money is USD. */

export type CostUnit = "tokens" | "chars" | "minutes";
export type CostSource = "app" | "admin" | "system";
export type Billing = "one_time" | "monthly" | "yearly";

export interface CostSummary {
    from: string;
    to: string;
    /** The source every AI figure is limited to; null = everyone. */
    source: CostSource | null;
    /** All AI spend in the range, whatever the source filter. */
    everyone_metered_usd: number;
    metered_usd: number;
    fixed_usd: number;
    total_usd: number;
    calls: number;
    unpriced_calls: number;
    unpriced_models: string[];
    active_users: number;
    cost_per_active_user: number | null;
    stories_created: number;
    story_cost_per_story: number | null;
    daily: {
        day: string;
        metered_usd: number;
        app_usd: number;
        admin_usd: number;
        system_usd: number;
        fixed_usd: number;
        /** AI cost that day per provider (follows the source filter). */
        by_provider?: Record<string, number>;
    }[];
    /** AI cost per provider in the range (follows the source filter), most expensive first. */
    by_provider?: { provider: string; calls: number; cost_usd: number; features: { feature: string; calls: number; cost_usd: number }[] }[];
    /** Everything spent since tracking began (everyone, ignores range and source). */
    all_time?: { since: string | null; metered_usd: number; fixed_usd: number; total_usd: number };
    by_source: { source: CostSource; calls: number; cost_usd: number }[];
    top_admins: { admin_id: number; name: string | null; email: string | null; calls: number; cost_usd: number }[];
    by_feature: { feature: string; calls: number; cost_usd: number }[];
    by_model: { provider: string; model: string; unit: CostUnit; calls: number; input_units: number; output_units: number; cost_usd: number; unpriced: boolean }[];
    by_endpoint: { endpoint: string; calls: number; cost_usd: number }[];
    top_users: { user_id: number; name: string | null; email: string | null; calls: number; cost_usd: number }[];
    fixed_by_expense: { expense_id: number; name: string; category: string; cost_usd: number }[];
}

export interface MonthCost {
    month: string;
    metered_usd: number;
    app_usd: number;
    admin_usd: number;
    system_usd: number;
    fixed_usd: number;
    total_usd: number;
}

export interface StoryCost {
    adminstory_id: number;
    total_usd: number;
    /** Write with AI draft + idea calls. */
    writing_usd: number;
    /** Writing the story in its other languages. */
    languages_usd: number;
    /** Free voice, ElevenLabs and word timings. */
    voice_usd: number;
    other_usd: number;
    calls: number;
}

export interface CostRate {
    rate_id: number;
    provider: string;
    model: string;
    unit: CostUnit;
    input_price: number;
    output_price: number;
    /** Per 1M cached input tokens; null = same as input. */
    cached_price: number | null;
    note: string | null;
}

export interface CostExpense {
    expense_id: number;
    name: string;
    vendor: string | null;
    category: string;
    amount_usd: number;
    billing: Billing;
    start_date: string;
    end_date: string | null;
    notes: string | null;
}

export interface CostLogRow {
    usage_id: number;
    provider: string;
    service: string;
    feature: string;
    endpoint: string | null;
    model: string;
    unit: CostUnit;
    input_units: number;
    output_units: number;
    cost_usd: number;
    unpriced: boolean;
    user_id: number | null;
    admin_id: number | null;
    createdAt: string;
}

const data = <T,>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);

export const costsApi = {
    summary: (from: string, to: string, source?: CostSource) =>
        data<CostSummary>(axios.get("/admin/costs/summary", { params: { from, to, ...(source ? { source } : {}) } })),
    monthly: (months = 12) => data<MonthCost[]>(axios.get("/admin/costs/monthly", { params: { months } })),
    logs: (params: {
        page: number;
        limit: number;
        feature?: string;
        provider?: string;
        user_id?: number;
        admin_id?: number;
        source?: CostSource;
        adminstory_id?: number;
    }) =>
        data<{ rows: CostLogRow[]; total: number; total_cost_usd: number; page: number; limit: number }>(axios.get("/admin/costs/logs", { params })),
    /** AI spend per library story (admin story list). */
    storyCosts: (ids: number[]) => data<StoryCost[]>(axios.get("/admin/costs/stories", { params: { ids: ids.join(",") } })),
    rates: () => data<CostRate[]>(axios.get("/admin/costs/rates")),
    saveRate: (id: number | null, body: Partial<CostRate>) =>
        data<CostRate>(id ? axios.put(`/admin/costs/rates/${id}`, body) : axios.post("/admin/costs/rates", body)),
    expenses: () => data<CostExpense[]>(axios.get("/admin/costs/expenses")),
    saveExpense: (id: number | null, body: Omit<CostExpense, "expense_id">) =>
        data<CostExpense>(id ? axios.put(`/admin/costs/expenses/${id}`, body) : axios.post("/admin/costs/expenses", body)),
    removeExpense: (id: number) => data<null>(axios.delete(`/admin/costs/expenses/${id}`)),
};

/** Plain-language names for the meter's feature labels. */
export const FEATURE_LABELS: Record<string, string> = {
    story: "Story writing (AI)",
    moderation: "Safety check",
    translation: "Translation",
    narration_openai: "AI voice narration",
    narration_elevenlabs: "ElevenLabs narration",
    word_timings: "Word highlight timings",
    admin_story_ai: "Admin: Write with AI",
    story_localizer: "Library story languages",
    ai_json: "Vocabulary & small AI helpers",
    validation: "Prompt validation",
    admin_ai: "Claude (admin)",
};
export const featureLabel = (f: string) => FEATURE_LABELS[f] ?? f;

/** AI companies the server pays, in display order. `always` = shown even at $0. */
export const PROVIDERS: Record<string, { label: string; color: string; hint: string; always?: boolean }> = {
    openai: { label: "OpenAI", color: "#10A37F", hint: "stories, voice, vocabulary, safety", always: true },
    anthropic: { label: "Claude", color: "#D97757", hint: "story translation in Story Studio", always: true },
    elevenlabs: { label: "ElevenLabs", color: "#3E3650", hint: "premium story voices" },
    groq: { label: "Groq", color: "#E0A100", hint: "backup story writer" },
};
export const providerLabel = (p: string) => PROVIDERS[p]?.label ?? p;
export const providerColor = (p: string) => PROVIDERS[p]?.color ?? "#A39DB3";

/** Who caused the spend. */
export const SOURCE_LABELS: Record<CostSource, { label: string; hint: string }> = {
    app: { label: "App users", hint: "story writing, narration, translation, vocabulary in the app" },
    admin: { label: "Admin panel", hint: "Write with AI, story voices and translations made here" },
    system: { label: "Background jobs", hint: "automatic work with no one signed in, e.g. translating new library stories" },
};

export const EXPENSE_CATEGORIES: Record<string, string> = {
    server: "Server & hosting",
    storage: "Storage & CDN",
    ai_plan: "AI plan / subscription",
    app_store: "App stores",
    tools: "Tools & services",
    marketing: "Marketing",
    other: "Other",
};

export const UNIT_LABELS: Record<CostUnit, string> = {
    tokens: "per 1M tokens",
    chars: "per 1M characters",
    minutes: "per minute of audio",
};

/** $ with enough decimals that small AI costs don't show as $0.00. */
export const usd = (n: number | null | undefined) => {
    if (n === null || n === undefined) return "—";
    const abs = Math.abs(n);
    const digits = abs === 0 || abs >= 100 ? 2 : abs >= 1 ? 2 : abs >= 0.01 ? 3 : 4;
    return `$${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
};

export const units = (n: number, unit: CostUnit) => {
    if (unit === "minutes") return `${n.toLocaleString("en-US", { maximumFractionDigits: 1 })} min`;
    const label = unit === "chars" ? "chars" : "tokens";
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M ${label}`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K ${label}`;
    return `${Math.round(n)} ${label}`;
};

export const apiError = (e: unknown, fallback = "Something went wrong"): string => {
    const m = (e as { response?: { data?: { message?: unknown } } })?.response?.data?.message;
    return typeof m === "string" ? m : fallback;
};

/** YYYY-MM-DD of a date in UTC (the server reports in UTC days). */
export const isoDay = (d: Date) => d.toISOString().slice(0, 10);
