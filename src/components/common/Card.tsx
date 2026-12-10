import { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
};

const Card = ({ children, className = "" }: Props) => {
  return (
    <div
      className={`rounded-[22px] bg-white border border-[#E8E4EF] shadow-[0_1px_2px_rgba(42,31,61,0.04),0_24px_48px_-24px_rgba(42,31,61,0.22)] ${className}`}
    >
      {children}
    </div>
  );
};

export default Card;