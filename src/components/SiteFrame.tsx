import type { ReactNode } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import styles from '@/app/home.module.css';

export default function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <div className={styles.home}>
      <Navbar />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
