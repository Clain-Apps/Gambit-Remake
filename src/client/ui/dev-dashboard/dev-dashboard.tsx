import Link from "next/link";
import styles from "./dev-dashboard.module.scss";

export function DevDashboard() {
  return (
    <nav className={styles.dashboard} aria-labelledby="dev-dashboard-title">
      <h1 id="dev-dashboard-title">Dev</h1>
      <Link href="/cinematic-lab">Cinematic lab</Link>
      <Link href="/fight-lab">Fight lab</Link>
    </nav>
  );
}
