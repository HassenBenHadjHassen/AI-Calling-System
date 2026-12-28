'use client';

import Link from 'next/link';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import styles from '@/app/home.module.css';

export function Wordmark() {
  return (
    <Link href="/" className={styles.logo} aria-label="VoxFlow AI, accueil">
      <span aria-hidden="true" className={styles.wave}>
        {[9, 18, 30, 21, 12, 24, 15].map((height, index) => <i key={index} style={{height}} />)}
      </span>
      VoxFlow<span>AI</span>
    </Link>
  );
}

export default function Navbar() {
  const path = usePathname();
  const home = path === '/';
  const [open, setOpen] = useState(false);
  return (
    <header className={styles.header} onKeyDown={event => { if (event.key === 'Escape') setOpen(false); }}>
      <div className={styles.wrap}>
        <Wordmark />
        <nav aria-label="Navigation principale" className={open ? styles.open : ''} onClick={() => setOpen(false)}>
          <Link href={home ? '#comment-ca-marche' : '/#comment-ca-marche'}>Comment ça marche</Link>
          <Link href={home ? '#solutions' : '/solutions'} aria-current={path === '/solutions' ? 'page' : undefined}>Métiers</Link>
          <Link href={home ? '#pricing' : '/pricing'} aria-current={path === '/pricing' ? 'page' : undefined}>Tarifs</Link>
          <Link href={home ? '#faq' : '/#faq'}>FAQ</Link>
          <Link href={home ? '#contact' : '/contact'}>Contact</Link>
          <Link href="/login">Espace client</Link>
        </nav>
        <div className={styles.headerActions}>
          <Link href="/login">Connexion</Link>
          <Link href={home ? '#demo' : '/#demo'} className={styles.primary} onClick={() => setOpen(false)}>Démonstration <ArrowUpRight size={17} /></Link>
          <button type="button" className={styles.menu} onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
