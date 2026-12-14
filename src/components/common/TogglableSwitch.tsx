interface TogglableSwitchProps {
    isActive: boolean;
    onToggle: () => void;
    activeLabel?: string;
    inactiveLabel?: string;
    activeClassName?: string;
    inactiveClassName?: string;
    badgeClassName?: string;
    showLabel?: boolean;
}

export default function TogglableSwitch({
    isActive,
    onToggle,
    activeLabel = "Active",
    inactiveLabel = "Inactive",
    activeClassName = "bg-[var(--color-sun-soft)] text-[var(--color-ink)]",
    inactiveClassName = "bg-[var(--color-tile)] text-[var(--color-muted)]",
    showLabel = true,
}: TogglableSwitchProps) {
    return (
        <div className="flex items-center gap-3">
            <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={onToggle}
                className="et-switch"
            />
            {showLabel && (
                <span
                    className={`px-2.5 py-0.5 rounded-full text-[12.5px] font-semibold text-center min-w-[72px] ${isActive ? activeClassName : inactiveClassName
                        }`}
                >
                    {isActive ? activeLabel : inactiveLabel}
                </span>
            )}
        </div>
    );
}
