import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./layout.module.css";

export default function AuthGroupLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.authWrapper}>
      <Link href="/" className={styles.brandBar}>
        <Image
          src="/assets/emblem-yuvaan.svg"
          alt="Yuvaan 2027 Game Platform"
          width={40}
          height={40}
        />
        <span className={styles.brandText}>Yuvaan 2027 — Game Platform</span>
      </Link>
      <main className={styles.cardSlot}>{children}</main>
    </div>
  );
}
