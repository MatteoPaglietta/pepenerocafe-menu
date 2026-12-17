import { useState, useEffect, useRef } from 'react';
import '../party.css';
import partyPoster from '../assets/party/poster-purple-christmas.webp';
import partyPosterWide from '../assets/party/poster-purple-christmas-wide.webp';

// Purple Christmas: tema attivo solo in questa finestra
const PARTY_START = new Date(2026, 11, 17, 0, 0);
const PARTY_END = new Date(2026, 11, 26, 12, 0);
const PARTY_COUNTDOWN_TARGET = new Date(2026, 11, 25, 22, 0);

const SCROLL_HINT = {
  it: 'Scorri per il menù',
  en: 'Scroll for the menu',
  fr: 'Faites défiler pour le menu',
};

export function isPartyActive() {
  const now = new Date();
  return now >= PARTY_START && now < PARTY_END;
}

const pad = (n) => String(n).padStart(2, '0');

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// Scroll animato di "from -> to" px sul container; si interrompe se l'utente tocca/scrolla
function animateScroll(container, from, to, duration, isCancelled) {
  return new Promise((resolve) => {
    const start = performance.now();
    const step = (now) => {
      if (isCancelled()) return resolve();
      const t = Math.min(1, (now - start) / duration);
      container.scrollTop = from + (to - from) * easeInOut(t);
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// "Sbirciata": scende di qualche px per far capire che il menu e' sotto, poi torna su
function usePeekMenu(heroRef, trigger) {
  useEffect(() => {
    const hero = heroRef.current;
    const container = hero?.closest('.app-main-container');
    if (!container) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let cancelled = false;
    const cancel = () => { cancelled = true; };
    const events = ['wheel', 'touchstart', 'keydown', 'mousedown'];
    events.forEach((e) => container.addEventListener(e, cancel, { passive: true }));

    const run = async () => {
      await wait(700);
      if (cancelled || container.scrollTop > 10) return;
      // Quanto basta per far affiorare il titolo del menu, tra 140 e 300px
      const title = container.querySelector('.section-title');
      const needed = title
        ? title.getBoundingClientRect().top - container.getBoundingClientRect().bottom + 140
        : 170;
      const distance = Math.min(300, Math.max(140, needed));
      await animateScroll(container, 0, distance, 700, () => cancelled);
      if (cancelled) return;
      await wait(350);
      if (cancelled) return;
      await animateScroll(container, container.scrollTop, 0, 650, () => cancelled);
    };
    run();

    return () => {
      cancelled = true;
      events.forEach((e) => container.removeEventListener(e, cancel));
    };
  }, [heroRef, trigger]);
}

function getRemaining() {
  const diff = Math.max(0, PARTY_COUNTDOWN_TARGET - new Date());
  return {
    done: diff === 0,
    d: Math.floor(diff / 86400000),
    h: Math.floor(diff / 3600000) % 24,
    m: Math.floor(diff / 60000) % 60,
    s: Math.floor(diff / 1000) % 60,
  };
}

const PartyHero = ({ currentLang, peekKey }) => {
  const [remaining, setRemaining] = useState(getRemaining);
  const fadeRef = useRef(null);
  const heroRef = useRef(null);
  usePeekMenu(heroRef, peekKey);

  useEffect(() => {
    const id = setInterval(() => setRemaining(getRemaining()), 1000);
    return () => clearInterval(id);
  }, []);

  const scrollToMenu = () => {
    const fade = fadeRef.current;
    const container = fade?.closest('.app-main-container');
    const header = container?.querySelector('.main-header');
    if (!container || !header) return;
    const offset = fade.getBoundingClientRect().bottom - header.getBoundingClientRect().bottom;
    container.scrollBy({ top: offset, behavior: 'smooth' });
  };

  return (
    <div className="party-hero" ref={heroRef}>
      <div className="party-poster">
        <picture>
          {/* Tablet e desktop: versione orizzontale; mobile: verticale */}
          <source media="(min-width: 481px)" srcSet={partyPosterWide} width="1344" height="756" />
          <img
            src={partyPoster}
            alt="Purple Christmas at Pepe Nero - 25 December - Music curated by Andrew Mox. - Free entry from 22:00"
            width="906"
            height="1280"
            fetchPriority="high"
          />
        </picture>
        {remaining.done ? (
          <div className="party-countdown party-live">LIVE NOW ✶</div>
        ) : (
          <div className="party-countdown" role="timer" aria-label="Countdown 22:00">
            {remaining.d > 0 && <span>{remaining.d}<small>D</small></span>}
            <span>{pad(remaining.h)}<small>H</small></span>
            <span>{pad(remaining.m)}<small>M</small></span>
            <span>{pad(remaining.s)}<small>S</small></span>
          </div>
        )}
      </div>
      <div className="party-fur" aria-hidden="true" />
      <div className="party-fade" ref={fadeRef}>
        <button type="button" className="party-scroll-hint" onClick={scrollToMenu}>
          {SCROLL_HINT[currentLang] || SCROLL_HINT.it}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default PartyHero;
