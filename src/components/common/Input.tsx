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
                className={`w-full rounded-[8px] border bg-white ${error
                    ? "border-[#dc2626] focus:shadow-[0_0_0_3px_rgba(220,38,38,0.15)]"
                    : "border-[var(--color-line)] hover:border-[var(--color-line-strong)] focus:border-[var(--color-plum)] focus:shadow-[0_0_0_3px_rgba(106,61,176,0.15)]"
                    } py-2.5 pl-10 pr-10 text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-faint)] outline-none transition-[border-color,box-shadow] duration-150 ${className}`}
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