import { useEffect, useRef, useState } from "react";

/**
 * The real email at the width of a device, scaled down, at its full height. The sandbox allows no
 * scripts; same-origin only so its height can be read. It is for looking at: no clicks, no focus.
 */
export default function MailFrame({ html, width, scale, title }: { html: string; width: number; scale: number; title: string }) {
    const frame = useRef<HTMLIFrameElement>(null);
    const [height, setHeight] = useState(900);

    const measure = () => {
        const body = frame.current?.contentDocument?.body;
        if (body) setHeight(body.scrollHeight);
    };
    // Pictures and fonts can still change the height a little after loading.
    useEffect(() => {
        const timer = setTimeout(measure, 600);
        return () => clearTimeout(timer);
    }, [html, width]);

    return (
        <div className="overflow-hidden" style={{ width: width * scale, height: height * scale }}>
            <iframe
                ref={frame}
                title={title}
                sandbox="allow-same-origin"
                tabIndex={-1}
                srcDoc={html}
                onLoad={measure}
                className="pointer-events-none block border-0"
                style={{ width, height, transform: `scale(${scale})`, transformOrigin: "0 0" }}
            />
        </div>
    );
}
