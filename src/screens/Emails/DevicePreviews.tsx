import { useEffect, useRef, useState } from "react";
import MailFrame from "./MailFrame";

const SCALE = 0.68;
const DESKTOP = 640;
const PHONE = 375;
const HEIGHT = 620;

const Avatar = ({ size }: { size: number }) => (
    <span aria-hidden="true" className="grid flex-none place-items-center rounded-full bg-[#7C4DBE] font-semibold text-white" style={{ width: size, height: size, fontSize: size * 0.45 }}>
        E
    </span>
);

/** The email as it opens on a computer and on a phone, next to each other. */
export default function DevicePreviews({ mail, sender }: { mail: { subject: string; html: string } | null; sender: string }) {
    const box = useRef<HTMLDivElement>(null);
    const [room, setRoom] = useState(DESKTOP);
    useEffect(() => {
        if (!box.current) return;
        const watch = new ResizeObserver(([entry]) => setRoom(entry.contentRect.width));
        watch.observe(box.current);
        return () => watch.disconnect();
    }, []);
    // On a narrow screen the computer view shrinks, so all of it stays visible.
    const desktopScale = Math.min(SCALE, (room - 2) / DESKTOP);

    return (
        <div ref={box} className="flex flex-wrap items-start justify-center gap-6">
            {mail ? <Devices mail={mail} sender={sender} desktopScale={desktopScale} /> : (
                <>
                    <span className="et-sk" style={{ width: DESKTOP * desktopScale, height: HEIGHT }} />
                    <span className="et-sk" style={{ width: PHONE * SCALE, height: HEIGHT }} />
                </>
            )}
        </div>
    );
}

function Devices({ mail, sender, desktopScale }: { mail: { subject: string; html: string }; sender: string; desktopScale: number }) {
    return (
        <>
            <figure className="max-w-full">
                <div className="max-w-full overflow-hidden rounded-[12px] border border-[#D9DCE3] bg-white shadow-[0_18px_40px_-24px_rgb(20_30_55/0.45)]" style={{ width: DESKTOP * desktopScale + 2 }}>
                    <div aria-hidden="true" className="flex h-7 items-center gap-1.5 border-b border-[#E6E8EE] bg-[#F3F4F7] px-3">
                        {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 rounded-full bg-[#CFD3DC]" />)}
                    </div>
                    <div className="overflow-y-auto" style={{ height: HEIGHT - 28 }} tabIndex={0} aria-label="Email on a computer">
                        <div className="px-4 py-3">
                            <p dir="auto" className="text-[15px] font-semibold leading-snug">{mail.subject}</p>
                            <div className="mt-2.5 flex items-center gap-2.5">
                                <Avatar size={28} />
                                <p className="min-w-0 truncate text-[12px]"><span className="font-semibold">EmoTales</span> <span className="text-[#6C6580]">{sender}</span></p>
                            </div>
                        </div>
                        <MailFrame html={mail.html} width={DESKTOP} scale={desktopScale} title="Email on a computer" />
                    </div>
                </div>
                <figcaption className="mt-3 text-center text-[13px] text-[#6C6580]">Computer</figcaption>
            </figure>
            <figure>
                <div className="rounded-[34px] bg-[#1C2230] p-[7px] shadow-[0_18px_40px_-24px_rgb(20_30_55/0.6)]">
                    <div className="overflow-hidden rounded-[27px] bg-white" style={{ width: PHONE * SCALE }}>
                        <div aria-hidden="true" className="flex h-7 items-center justify-center bg-white">
                            <span className="h-[13px] w-[58px] rounded-full bg-[#1C2230]" />
                        </div>
                        <div className="overflow-y-auto [scrollbar-width:none]" style={{ height: HEIGHT - 42 }} tabIndex={0} aria-label="Email on a phone">
                            <div className="flex items-start gap-2 border-b border-[#EDEFF3] px-3 pb-2.5 pt-1">
                                <Avatar size={26} />
                                <div className="min-w-0">
                                    <p className="text-[11.5px] font-semibold">EmoTales</p>
                                    <p dir="auto" className="text-[12px] leading-snug">{mail.subject}</p>
                                </div>
                            </div>
                            <MailFrame html={mail.html} width={PHONE} scale={SCALE} title="Email on a phone" />
                        </div>
                    </div>
                </div>
                <figcaption className="mt-3 text-center text-[13px] text-[#6C6580]">Phone</figcaption>
            </figure>
        </>
    );
}
