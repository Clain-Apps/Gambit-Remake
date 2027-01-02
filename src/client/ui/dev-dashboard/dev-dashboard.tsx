import Link from "next/link";
import styles from "./dev-dashboard.module.scss";
import { DevPageHeader } from "./dev-page-header";

export function DevDashboard() {
  return (
    <div className={styles.dashboard}>
      <DevPageHeader title="Dev" backTo="/" />
      <Link href="/cinematic-lab">Cinematic lab</Link>
      <Link href="/fight-lab">Fight lab</Link>
      <Link href="/fighter-model-lab">Fighter models</Link>
      <Link href="/journey-report">Player journey</Link>
      <Link href="/manager-options-lab">Manager options lab</Link>
      <Link href="/news-lab">News lab</Link>
      <Link href="/player-connections-lab">Player connections</Link>
    </div>
  );
}
