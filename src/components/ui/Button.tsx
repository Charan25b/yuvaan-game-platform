import Link, { type LinkProps } from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import styles from "./Button.module.css";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "quiet"
  | "destructive"
  | "coral"
  | "ghost"
  | "official"
  | "redeemable";

export type ButtonSize = "sm" | "md" | "lg";

interface BaseButtonVisualProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  isLoading?: boolean;
  trailingIcon?: ReactNode;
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
  isLoading = false,
  className = "",
}: Pick<BaseButtonVisualProps, "variant" | "size" | "fullWidth" | "isLoading" | "className">) {
  return [
    styles.button,
    styles[variant],
    styles[size],
    fullWidth ? styles.fullWidth : "",
    isLoading ? styles.loading : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

function LoadingPips() {
  return (
    <span className={styles.loadingPips} aria-hidden="true">
      <span className={styles.loadingPip} />
      <span className={styles.loadingPip} />
      <span className={styles.loadingPip} />
    </span>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  isLoading = false,
  disabled = false,
  trailingIcon,
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={buildButtonClasses({
        variant,
        size,
        fullWidth,
        isLoading,
        className,
      })}
      {...rest}
    >
      {isLoading ? <LoadingPips /> : null}
      <span className={styles.label}>{children}</span>
      {trailingIcon && !isLoading ? (
        <span className={styles.trailingIcon} aria-hidden="true">
          {trailingIcon}
        </span>
      ) : null}
    </button>
  );
}

/** Link styled identically to Button without nesting interactive elements. */
export function ButtonLink({
  variant = "primary",
  size = "md",
  fullWidth = false,
  isLoading = false,
  trailingIcon,
  className = "",
  ariaLabel,
  children,
  ...linkProps
}: ButtonLinkProps) {
  return (
    <Link
      aria-label={ariaLabel}
      aria-busy={isLoading || undefined}
      className={buildButtonClasses({
        variant,
        size,
        fullWidth,
        isLoading,
        className,
      })}
      {...linkProps}
    >
      {isLoading ? <LoadingPips /> : null}
      <span className={styles.label}>{children}</span>
      {trailingIcon && !isLoading ? (
        <span className={styles.trailingIcon} aria-hidden="true">
          {trailingIcon}
        </span>
      ) : null}
    </Link>
  );
}
