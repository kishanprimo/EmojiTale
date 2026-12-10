interface DateTimeProps {
  date: string;
  time?: string;
  dateClassName?: string;
  timeClassName?: string;
  className?: string;
}

export default function DateTime({
  date,
  time,
  dateClassName = "text-[14px] text-[#221A30] font-medium tabular-nums whitespace-nowrap",
  timeClassName = "text-[12.5px] text-[#8A8399] mt-0.5 tabular-nums whitespace-nowrap",
  className = "",
}: DateTimeProps) {
  return (
    <div className={className}>
      <p className={dateClassName}>{date}</p>
      {time && <p className={timeClassName}>{time}</p>}
    </div>
  );
}
