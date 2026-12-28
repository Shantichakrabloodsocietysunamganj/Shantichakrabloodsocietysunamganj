import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "blood" | "outline" | "ghost" | "white" | "dark";
type Size = "sm" | "md" | "lg" | "icon";

const VARIANT: Record<Variant, string> = {
  primary: "btn-primary",
  blood: "btn-blood",
  outline: "btn-outline",
  ghost: "btn-ghost",
  white: "btn-white",
  dark: "btn-dark",
};

const SIZE: Record<Size, string> = {
  sm: "btn-sm",
  md: "",
  lg: "btn-lg",
  icon: "btn-icon",
};

function classes(variant: Variant, size: Size, className?: string) {
  /* `.btn-sm` / `.btn-lg` already include `.btn`, so we always emit `.btn` once. */
  const base = size === "md" ? "btn" : SIZE[size];
  return [base, VARIANT[variant], className].filter(Boolean).join(" ");
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  loading = false,
  disabled,
  ...props
}: {
  variant?: Variant;
  size?: Size;
  /** লোডিং অবস্থা — স্পিনার + disabled, ডাবল-সাবমিট প্রতিরোধ। */
  loading?: boolean;
} & ComponentProps<"button">) {
  return (
    <button
      className={classes(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  children: ReactNode;
} & Omit<ComponentProps<typeof Link>, "href" | "children">) {
  return (
    <Link href={href} className={classes(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}
