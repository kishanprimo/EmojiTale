import { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
};

const Card = ({ children, className = "" }: Props) => {
  return (
    <div
      className={`rounded-[12px] border border-[var(--color-line)] bg-white ${className}`}
    >
      {children}
    </div>
  );
};

export default Card;