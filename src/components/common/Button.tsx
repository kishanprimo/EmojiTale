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
      className={`w-full cursor-pointer bg-[#6A3DB0] hover:bg-[#552F92] transition-all text-white rounded-xl py-3 font-semibold shadow-[0_8px_18px_-10px_rgba(106,61,176,0.8)] active:translate-y-px flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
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