import { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
    icon?: React.ReactNode;
    rightIcon?: React.ReactNode;
    error?: boolean;
};

const Input = ({
    icon,
    rightIcon,
    error = false,
    className = "",
    ...props
}: Props) => {
    return (
        <div className="relative">
            {icon && (
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-muted)]">
                    {icon}
                </div>
            )}

            <input
                {...props}
                className={`w-full rounded-[14px] border-0 ${error
                    ? "bg-[#fff7f5] shadow-[inset_0_0_0_1.5px_var(--color-coral)]"
                    : "bg-[var(--color-tile)] hover:bg-[var(--color-tile-2)] focus:bg-white focus:shadow-[inset_0_0_0_1.5px_var(--color-plum),0_0_0_4px_rgba(106,61,176,0.12)]"
                    } py-3.5 pl-11 pr-11 text-[14.5px] text-[var(--color-ink)] placeholder:text-[var(--color-faint)] outline-none transition-[box-shadow,background-color] duration-150 ${className}`}
            />

            {rightIcon && (
                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center">
                    {rightIcon}
                </div>
            )}
        </div>
    );
};

export default Input;