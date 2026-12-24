"use client";

import { useRouter } from "next/navigation";
import { BackButton } from "@/client/ui/back-button";
import styles from "./dev-page-header.module.scss";

// The top of the dashboard and of each lab.
export function DevPageHeader({ title, backTo }: { title: string; backTo: "/" | "/dashboard" }) {
  const router = useRouter();

  return (
    <header className={styles.header}>
      <h1>{title}</h1>
      <BackButton onClick={() => router.push(backTo)} />
    </header>
  );
}
