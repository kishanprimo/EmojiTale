type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
};

const Button = ({
  children,
  loading = false,
  className = "",
  ...props
}: ButtonProps) => {
  return (
    <button
      {...props}
      style={{ cursor: loading ? "not-allowed" : "pointer" }}
      className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--color-plum)] py-3 font-semibold text-white shadow-[0_8px_18px_-10px_rgba(106,61,176,0.9)] transition-colors duration-150 hover:bg-[var(--color-plum-hover)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {loading ? (
        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
      ) : (
        children
      )}
    </button>
  );
};

export default Button;