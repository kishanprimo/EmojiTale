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
      className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-[8px] bg-[var(--color-plum)] py-2.5 text-[14px] font-semibold text-white transition-colors duration-150 hover:bg-[var(--color-plum-hover)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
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