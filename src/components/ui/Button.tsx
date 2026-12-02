import Link, { type LinkProps } from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import styles from "./Button.module.css";

export type ButtonVariant =
  | "primary"
  | "coral"
  | "secondary"
  | "ghost"
  | "official"
  | "redeemable";

export type ButtonSize = "sm" | "md" | "lg";

interface BaseButtonVisualProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
  children: ReactNode;
}

type ButtonProps = BaseButtonVisualProps & ButtonHTMLAttributes<HTMLButtonElement>;

type ButtonLinkProps = BaseButtonVisualProps &
  LinkProps & {
    ariaLabel?: string;
  };

function buildButtonClasses({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
}: Pick<BaseButtonVisualProps, "variant" | "size" | "fullWidth" | "className">) {
  return [
    styles.button,
    styles[variant],
    styles[size],
    fullWidth ? styles.fullWidth : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buildButtonClasses({ variant, size, fullWidth, className })}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Link styled identically to Button without nesting interactive elements. */
export function ButtonLink({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  ariaLabel,
  children,
  ...linkProps
}: ButtonLinkProps) {
  return (
    <Link
      aria-label={ariaLabel}
      className={buildButtonClasses({ variant, size, fullWidth, className })}
      {...linkProps}
    >
      {children}
    </Link>
  );
}
