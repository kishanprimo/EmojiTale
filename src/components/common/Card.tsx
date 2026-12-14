import { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
};

const Card = ({ children, className = "" }: Props) => {
  return (
    <div
      className={`rounded-[22px] bg-white shadow-[var(--shadow-card)] ${className}`}
    >
      {children}
    </div>
  );
};

export default Card;