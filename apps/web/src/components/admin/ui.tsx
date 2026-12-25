import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import Icon from "@/components/ui/Icon";
import type { IconName } from "@/types/home";

// Small presentational pieces shared by every admin screen.

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {back && (
          <Link
            href={back.href}
            className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-royal-700"
          >
            <Icon name="arrow-left" className="h-4 w-4" />
            {back.label}
          </Link>
        )}
        <h1 className="font-display text-3xl font-semibold tracking-tight text-royal-950">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-slate-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  children,
  className = "",
  title,
  action,
  padded = true,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  action?: ReactNode;
  padded?: boolean;
}) {
  return (
    <section className={`rounded-2xl bg-white ring-1 ring-royal-100/80 ${className}`}>
      {title && (
        <header className="flex items-center justify-between gap-4 border-b border-royal-50 px-5 py-4">
          <h2 className="font-bold text-royal-950">{title}</h2>
          {action}
        </header>
      )}
      <div className={padded ? "p-5" : ""}>{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = "royal",
}: {
  label: string;
  value: string | number;
  icon: IconName;
  hint?: string;
  tone?: "royal" | "gold" | "green" | "red";
}) {
  const tones = {
    royal: "bg-royal-50 text-royal-700",
    gold: "bg-gold-100 text-gold-600",
    green: "bg-emerald-50 text-emerald-600",
    red: "bg-rose-50 text-rose-600",
  };
  return (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-royal-100/80">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon name={icon} className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-2 font-display text-3xl font-semibold text-royal-950">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

const badgeTones = {
  royal: "bg-royal-50 text-royal-700 ring-royal-200",
  gold: "bg-gold-50 text-gold-600 ring-gold-300",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  red: "bg-rose-50 text-rose-700 ring-rose-200",
  slate: "bg-slate-100 text-slate-600 ring-slate-200",
};
export type BadgeTone = keyof typeof badgeTones;

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: BadgeTone }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${badgeTones[tone]}`}
    >
      {children}
    </span>
  );
}

/** Status words used across screens, mapped to a consistent colour. */
export function statusTone(status: string): BadgeTone {
  switch (status) {
    case "Active":
    case "Paid":
    case "Offered":
    case "Published":
    case "present":
      return "green";
    case "Part paid":
    case "Contacted":
    case "Draft":
    case "late":
      return "gold";
    case "Owing":
    case "Withdrawn":
    case "absent":
      return "red";
    case "New":
    case "Visit booked":
    case "excused":
      return "royal";
    default:
      return "slate";
  }
}

const AVATAR_COLOURS = [
  "bg-royal-100 text-royal-800",
  "bg-gold-100 text-royal-900",
  "bg-emerald-100 text-emerald-800",
  "bg-sky-100 text-sky-800",
  "bg-violet-100 text-violet-800",
  "bg-rose-100 text-rose-800",
];

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const words = name.replace(/^(Mr|Mrs|Ms|Dr)\.?\s+/i, "").split(/\s+/);
  const initials = (words[0][0] + (words.at(-1)?.[0] ?? "")).toUpperCase();
  const colour = AVATAR_COLOURS[name.length % AVATAR_COLOURS.length];
  const sizes = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-16 w-16 text-xl" };
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full font-bold ${colour} ${sizes[size]}`}>
      {initials}
    </span>
  );
}

const buttonVariants = {
  primary: "bg-royal-700 text-white shadow-sm hover:bg-royal-600",
  gold: "bg-gold-400 text-royal-950 shadow-sm hover:bg-gold-300",
  outline: "bg-white text-royal-900 ring-1 ring-inset ring-royal-200 hover:bg-royal-50",
  ghost: "text-slate-600 hover:bg-royal-50 hover:text-royal-900",
  danger: "bg-white text-rose-700 ring-1 ring-inset ring-rose-200 hover:bg-rose-50",
};

export function Button({
  variant = "primary",
  icon,
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonVariants; icon?: IconName }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${buttonVariants[variant]} ${className}`}
    >
      {icon && <Icon name={icon} className="h-4 w-4" />}
      {children}
    </button>
  );
}

export function ButtonLinkSmall({
  href,
  icon,
  children,
  variant = "primary",
}: {
  href: string;
  icon?: IconName;
  children: ReactNode;
  variant?: keyof typeof buttonVariants;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${buttonVariants[variant]}`}
    >
      {icon && <Icon name={icon} className="h-4 w-4" />}
      {children}
    </Link>
  );
}

export const inputCls =
  "w-full rounded-xl border border-royal-100 bg-white px-3.5 py-2.5 text-sm text-royal-950 placeholder:text-slate-400 outline-none transition focus:border-royal-500 focus:ring-4 focus:ring-royal-100";

export function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative w-full sm:w-72">
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={`${inputCls} pl-9`}
      />
    </div>
  );
}

export function Select({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  label: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      // inputCls is full width; dropdowns should only be as wide as their longest option.
      className={`${inputCls.replace("w-full ", "")} w-auto cursor-pointer pr-8`}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-royal-950">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function EmptyState({ icon = "search", title, children }: { icon?: IconName; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-royal-50 text-royal-600">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <p className="mt-4 font-bold text-royal-950">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-slate-500">{children}</p>}
    </div>
  );
}

/** Table wrapper: horizontal scroll on small screens, consistent header styling. */
export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-royal-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
            {head.map((h, i) => (
              <th key={i} scope="col" className="whitespace-nowrap px-5 py-3">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-royal-50">{children}</tbody>
      </table>
    </div>
  );
}

export function Progress({ value, tone = "royal" }: { value: number; tone?: "royal" | "gold" | "green" | "red" }) {
  const tones = { royal: "bg-royal-600", gold: "bg-gold-500", green: "bg-emerald-500", red: "bg-rose-500" };
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-royal-50" role="presentation">
      <div className={`h-full rounded-full ${tones[tone]}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}
