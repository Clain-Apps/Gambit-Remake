import Link from "next/link";
import styles from "./dev-dashboard.module.scss";
import { DevPageHeader } from "./dev-page-header";

export function DevDashboard() {
  return (
    <div className={styles.dashboard}>
      <DevPageHeader title="Dev" backTo="/" />
      <Link href="/cinematic-lab">Cinematic lab</Link>
      <Link href="/fight-lab">Fight lab</Link>
    </div>
  );
}
