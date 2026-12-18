const WIDTH = 280;
const HEIGHT = 400;
const DEVICES = { phone: 375, computer: 640 } as const;
export type Device = keyof typeof DEVICES;

/** The top of the real email, as a picture: no scripts, no links. */
export default function MailThumb({ html, title, device }: { html: string | null; title: string; device: Device }) {
    const width = DEVICES[device];
    const scale = WIDTH / width;
    return (
        <div className="relative max-w-full overflow-hidden rounded-[14px] border border-[var(--color-line)]" style={{ width: WIDTH, height: HEIGHT }}>
            {html ? (
                <iframe
                    title={title}
                    sandbox=""
                    tabIndex={-1}
                    srcDoc={html}
                    className="pointer-events-none absolute left-0 top-0 border-0"
                    style={{ width, height: HEIGHT / scale, transform: `scale(${scale})`, transformOrigin: "0 0" }}
                />
            ) : (
                <span className="et-sk h-full w-full" />
            )}
        </div>
    );
}
