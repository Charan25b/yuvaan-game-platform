import styles from "./SkeletonBlock.module.css";

interface SkeletonBlockProps {
  width?: string;
  height?: string;
  className?: string;
}

export function SkeletonBlock({
  width = "100%",
  height = "20px",
  className = "",
}: SkeletonBlockProps) {
  return (
    <div
      className={`${styles.skeleton} ${className}`.trim()}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}
