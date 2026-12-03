import StudioFrame from './StudioFrame';
import styles from './Studio.module.css';

export default function LoadingStudio() {
  return <StudioFrame active="home">
    <main className={styles.main}>
      <p className={styles.panel} role="status">Loading photographer studio…</p>
    </main>
  </StudioFrame>;
}
