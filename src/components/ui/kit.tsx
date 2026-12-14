import type { ReactNode } from "react";

/*
  Shared page pieces for the admin panel. Styling only: they take content and
  render it, no state or data of their own. Classes live in app/globals.css.
*/

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** optional element shown above the title, e.g. a back link */
  back?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-line)] pb-4">
      <div className="min-w-0">
        {back ? <div className="mb-3">{back}</div> : null}
        <h1 className="et-title">{title}</h1>
        {description ? <p className="et-subtitle">{description}</p> : null}
      </div>
      {actions ? <div className="et-head-actions flex flex-wrap items-center gap-2.5">{actions}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  footer,
  className = "",
  bodyClassName = "et-panel-body",
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`et-panel ${className}`}>
      {title || actions ? (
        <div className="et-panel-head">
          <div className="min-w-0">
            {title ? <h2 className="et-section-title">{title}</h2> : null}
            {description ? <p className="et-section-sub">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className={bodyClassName}>{children}</div>
      {footer ? <div className="et-panel-foot">{footer}</div> : null}
    </section>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="et-empty">
      {icon ? <div className="et-empty-icon">{icon}</div> : null}
      <p className="mt-4 font-[family-name:var(--font-display)] text-[15px] font-semibold text-[#221A30]">{title}</p>
      {body ? <p className="mt-1 max-w-[42ch] text-[14px] text-[#6C6580]">{body}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/** One row of a form: label and help on the left, the field on the right (stacks on small screens). */
export function FormRow({
  label,
  help,
  htmlFor,
  required,
  children,
}: {
  label: ReactNode;
  help?: ReactNode;
  htmlFor?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-3 border-b border-[#F2EFF6] py-5 last:border-b-0 md:grid-cols-[minmax(180px,240px)_1fr] md:gap-8">
      <div>
        <label htmlFor={htmlFor} className="et-label mb-0">
          {label}
          {required ? <span className="ml-0.5 text-[#C8324A]">*</span> : null}
        </label>
        {help ? <p className="et-help mt-1">{help}</p> : null}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
