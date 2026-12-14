/*
  The sign-in poster: the book spine of the panel, opened wide. Its hero is an
  emoji tale itself — the thing every EmoTales story starts from.
*/
const TALE = ["🦊", "🌲", "🌙", "✨", "🏰"];

const LeftSection = () => {
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[var(--color-ink)] p-12 xl:p-14">
      {/* soft page-edge light on the right, where the paper begins */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-[linear-gradient(90deg,transparent,rgba(255,216,77,0.06))]"
      />

      <p className="font-[family-name:var(--font-display)] text-[15px] font-medium text-[var(--color-on-ink-muted)]">
        EmoTales admin
      </p>

      <div>
        <div className="flex flex-wrap gap-3" aria-label="An emoji story: fox, forest, moon, sparkle, castle">
          {TALE.map((e, i) => (
            <span
              key={i}
              className="flex h-[68px] w-[68px] items-center justify-center rounded-[20px] bg-[var(--color-ink-raised)] text-[38px] ring-1 ring-white/5"
              style={{ transform: `rotate(${[-4, 3, -2, 4, -3][i]}deg)` }}
            >
              {e}
            </span>
          ))}
        </div>

        <h2 className="mt-10 max-w-[13ch] font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.08] tracking-[-0.02em] text-[var(--color-on-ink)] xl:text-[52px]">
          Every story starts as a row of emoji.
        </h2>
        <p className="mt-5 max-w-[34ch] text-[17px] leading-relaxed text-[var(--color-on-ink-muted)]">
          Curate the library, shape the pets and plans, and keep an eye on how families are reading.
        </p>
      </div>

      <p className="text-[13px] text-[var(--color-on-ink-muted)]">For the EmoTales team only.</p>
    </div>
  );
};

export default LeftSection;
