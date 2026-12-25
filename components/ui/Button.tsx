import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "ghost";

const VARIANT_STYLES: Record<Variant, string> = {
  primary:
    "bg-accent text-accent-foreground hover:brightness-110",
  ghost:
    "text-muted-foreground hover:text-foreground hover:bg-foreground/5",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
}

export default function Button({
  variant = "primary",
  children,
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={`px-4 py-2 rounded-full text-sm font-medium cursor-pointer transition-all duration-200 disabled:cursor-default disabled:opacity-50 ${VARIANT_STYLES[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
