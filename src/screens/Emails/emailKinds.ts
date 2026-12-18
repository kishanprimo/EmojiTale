import type { EmailKind, EmailSettings } from "@/lib/emailsApi";

export interface KindInfo {
    kind: EmailKind;
    name: string;
    /** Who gets it and when, with the current settings. */
    when: (s: EmailSettings) => string;
}

const list = (days: number[]) => (days.length > 1 ? `${days.slice(0, -1).join(", ")} or ${days[days.length - 1]}` : String(days[0]));
const away = (s: EmailSettings) => `${list(s.comeback_steps)} days without opening the app`;

export const KIND_GROUPS: { title: string; description: string; kinds: KindInfo[] }[] = [
    {
        title: "Getting started",
        description: "For people who just signed up. Each goes out once.",
        kinds: [
            { kind: "welcome", name: "Welcome", when: () => "About an hour after sign-up, between 09:00 and 20:00 their time." },
            { kind: "setup", name: "Add a child profile", when: () => "Two days after sign-up, only if there is still no child profile." },
        ],
    },
    {
        title: "Coming back",
        description: "For families who stopped opening the app. They get one of these three, whichever fits; with nothing to show, no email goes out.",
        kinds: [
            { kind: "unfinished", name: "Unfinished story", when: (s) => `After ${away(s)}, if they left a library story part-way.` },
            { kind: "new_stories", name: "New stories", when: (s) => `After ${away(s)}, if stories were added since their last visit.` },
            { kind: "picked", name: "A story they haven't read", when: (s) => `After ${away(s)}, when the other two don't fit.` },
        ],
    },
    {
        title: "Subscription",
        description: "Sent once for each plan that ends.",
        kinds: [{ kind: "plan_ended", name: "Plan ended", when: () => "Three days after a plan ends, if they haven't taken one again." }],
    },
];

/** Written in code: people can't sign in or give consent without them, so they have no switch. */
export const SERVICE_EMAILS = [
    { name: "Sign-up code", when: "Right after signing up with an email address." },
    { name: "Password reset code", when: "When someone asks for a new password." },
    { name: "Parent PIN reset", when: "When a parent forgot the PIN." },
    { name: "Parental consent", when: "Before the first child profile, and once more a day after the parent agrees." },
    { name: "Website contact form", when: "To your support inbox, for each message sent from emotales.com." },
];

export const ALL_KINDS = KIND_GROUPS.flatMap((g) => g.kinds);
export const kindName = (kind: string) => ALL_KINDS.find((k) => k.kind === kind)?.name ?? kind;

const languageNames = new Intl.DisplayNames(["en"], { type: "language" });
export const languageName = (code: string) => languageNames.of(code) ?? code;
