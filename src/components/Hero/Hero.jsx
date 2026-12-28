import { useEffect, useRef, useState } from 'react';
import backgroundImage from '../../assets/landing/Background.png';
import foregroundImage from '../../assets/landing/Foreground.png';
import foregroundBaseProto from '../../assets/landing/wind-proto/foreground-base.png';
import bannerClothProto from '../../assets/landing/wind-proto/banner-cloth.png';
import crestImage from '../../assets/belmonts-crest.png';
import './Hero.css';

// Flip to false to compare side-by-side against the untouched original Foreground.png
const ENABLE_BANNER_WIND_PROTO = true;

const NAV_ITEMS = [
  { id: 'home', label: 'Home', href: '#hero' },
  { id: 'introduction', label: 'Introduction', href: '#about' },
  { id: 'members', label: 'Members', href: '#members' },
  { id: 'gatherings', label: 'Gatherings', href: '#gallery' },
  { id: 'history', label: 'History Map', href: '#timeline' },
  { id: 'archives', label: 'Archives', href: '#treasure-ritual' },
];

export default function Hero() {
  const [activeNav, setActiveNav] = useState('home');
  const [isScrolled, setIsScrolled] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const foregroundRef = useRef(null);
  const bannerRef = useRef(null);
  const manualLockRef = useRef(null);
  const lockTimerRef = useRef(null);

  // Pre-decode foreground (and prototype banner layer) before starting the entrance animation
  useEffect(() => {
    let cancelled = false;
    const targets = [
      foregroundRef.current,
      ENABLE_BANNER_WIND_PROTO ? bannerRef.current : null,
    ].filter(Boolean);

    const startSequence = () => {
      if (!cancelled) {
        window.requestAnimationFrame(() => {
          if (!cancelled) setIsReady(true);
        });
      }
    };

    if (targets.length === 0) {
      startSequence();
      return () => {
        cancelled = true;
      };
    }

    const waitForImage = (img) =>
      new Promise((resolve) => {
        const decode = () => {
          if (typeof img.decode === 'function') {
            img.decode().then(resolve).catch(resolve);
          } else {
            resolve();
          }
        };
        if (img.complete && img.naturalWidth > 0) {
          decode();
        } else {
          img.addEventListener('load', decode, { once: true });
          img.addEventListener('error', resolve, { once: true });
        }
      });

    Promise.all(targets.map(waitForImage)).then(startSequence);

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const sections = NAV_ITEMS
      .map((item) => {
        const el = document.querySelector(item.href);
        return el ? { id: item.id, el } : null;
      })
      .filter(Boolean);

    if (sections.length === 0) return undefined;

    // Sort by actual DOM order (e.g. #gallery appears before #timeline)
    sections.sort((a, b) => {
      const pos = a.el.compareDocumentPosition(b.el);
      if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
      if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
      return 0;
    });

    const visibleIds = new Set();
    let rafId = null;

    const resolveActiveSection = () => {
      const scrollY = window.scrollY;
      setIsScrolled(scrollY > 40);

      // Keep the clicked link highlighted while smooth scrolling to it
      if (manualLockRef.current) {
        const target = sections.find((s) => s.id === manualLockRef.current);
        if (target) {
          const rect = target.el.getBoundingClientRect();
          if (Math.abs(rect.top) <= 24) {
            manualLockRef.current = null;
            if (lockTimerRef.current) {
              clearTimeout(lockTimerRef.current);
              lockTimerRef.current = null;
            }
          } else {
            return;
          }
        }
      }

      if (scrollY < 40) {
        setActiveNav('home');
        return;
      }

      const triggerY = Math.min(window.innerHeight * 0.35, 280);

      // Prefer sections intersecting the observer reading band
      const intersecting = sections.filter((s) => visibleIds.has(s.id));
      if (intersecting.length > 0) {
        const best = intersecting.reduce((closest, current) => {
          const currentDist = Math.abs(current.el.getBoundingClientRect().top - triggerY);
          const closestDist = Math.abs(closest.el.getBoundingClientRect().top - triggerY);
          return currentDist < closestDist ? current : closest;
        });
        setActiveNav(best.id);
        return;
      }

      // Fallback for tall sections or gaps (e.g. CastleWallGallery)
      let currentActive = sections[0].id;
      for (const section of sections) {
        if (section.el.getBoundingClientRect().top <= triggerY) {
          currentActive = section.id;
        } else {
          break;
        }
      }
      setActiveNav(currentActive);
    };

    const scheduleResolve = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        resolveActiveSection();
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const match = sections.find((s) => s.el === entry.target);
          if (!match) continue;
          if (entry.isIntersecting) {
            visibleIds.add(match.id);
          } else {
            visibleIds.delete(match.id);
          }
        }
        scheduleResolve();
      },
      {
        rootMargin: '-25% 0px -55% 0px',
        threshold: 0,
      }
    );

    for (const section of sections) {
      observer.observe(section.el);
    }

    const releaseManualLock = () => {
      if (manualLockRef.current) {
        manualLockRef.current = null;
      }
      if (lockTimerRef.current) {
        clearTimeout(lockTimerRef.current);
        lockTimerRef.current = null;
      }
    };

    window.addEventListener('scroll', scheduleResolve, { passive: true });
    window.addEventListener('resize', scheduleResolve, { passive: true });
    window.addEventListener('wheel', releaseManualLock, { passive: true });
    window.addEventListener('touchmove', releaseManualLock, { passive: true });

    resolveActiveSection();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', scheduleResolve);
      window.removeEventListener('resize', scheduleResolve);
      window.removeEventListener('wheel', releaseManualLock);
      window.removeEventListener('touchmove', releaseManualLock);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    };
  }, []);

  const scrollToSection = (href, navId) => {
    if (navId) {
      setActiveNav(navId);
      manualLockRef.current = navId;
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
      lockTimerRef.current = window.setTimeout(() => {
        manualLockRef.current = null;
        lockTimerRef.current = null;
      }, 950);
    }
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section id="hero" className={`hero ${isReady ? 'is-ready' : ''}`}>
      <img
        src={backgroundImage}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="sync"
        fetchPriority="high"
        className="hero-background"
      />
      {ENABLE_BANNER_WIND_PROTO ? (
        <div className="hero-foreground hero-foreground-stage" aria-hidden="true">
          <img
            ref={foregroundRef}
            src={foregroundBaseProto}
            alt=""
            draggable={false}
            decoding="async"
            fetchPriority="high"
            className="hero-stage-img hero-foreground-base"
          />
          <img
            ref={bannerRef}
            src={bannerClothProto}
            alt=""
            draggable={false}
            decoding="async"
            fetchPriority="high"
            className="hero-stage-img hero-banner-cloth"
          />
        </div>
      ) : (
        <img
          ref={foregroundRef}
          src={foregroundImage}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          fetchPriority="high"
          className="hero-foreground"
        />
      )}

      <div className="hero-scrim" aria-hidden="true" />

      <header className={`hero-nav ${isScrolled ? 'is-scrolled' : ''}`}>
        <a
          href="#hero"
          className="hero-brand"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('#hero', 'home');
          }}
        >
          <img
            src={crestImage}
            alt=""
            aria-hidden="true"
            className="hero-brand-crest"
          />
          <span className="hero-brand-text">BELMONTS</span>
        </a>

        <nav className="hero-nav-links" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              className={`hero-nav-link ${activeNav === item.id ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                scrollToSection(item.href, item.id);
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <span className="hero-nav-accent" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
            <path
              d="M12 3L21 12L12 21L3 12L12 3Z"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            <path
              d="M12 8.5L15.5 12L12 15.5L8.5 12L12 8.5Z"
              fill="currentColor"
              fillOpacity="0.45"
            />
          </svg>
        </span>
      </header>

      <div className="hero-content-wrap">
        <div className="hero-emblem" aria-hidden="true">
          <svg
            className="hero-emblem-rays"
            viewBox="0 0 220 110"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M42 104 A68 68 0 0 1 178 104"
              stroke="url(#heroRayGrad)"
              strokeWidth="1"
              strokeOpacity="0.65"
            />
            <g stroke="url(#heroRayGrad)" strokeWidth="0.9" strokeOpacity="0.55">
              <line x1="110" y1="36" x2="110" y2="10" />
              <line x1="86" y1="40" x2="77" y2="18" />
              <line x1="134" y1="40" x2="143" y2="18" />
              <line x1="65" y1="53" x2="49" y2="35" />
              <line x1="155" y1="53" x2="171" y2="35" />
              <line x1="50" y1="73" x2="29" y2="62" />
              <line x1="170" y1="73" x2="191" y2="62" />
              <line x1="43" y1="94" x2="24" y2="90" />
              <line x1="177" y1="94" x2="196" y2="90" />
            </g>
            <defs>
              <linearGradient id="heroRayGrad" x1="110" y1="10" x2="110" y2="104" gradientUnits="userSpaceOnUse">
                <stop stopColor="#e8cfa0" />
                <stop offset="1" stopColor="#8c6d3f" stopOpacity="0.2" />
              </linearGradient>
            </defs>
          </svg>
          <img src={crestImage} alt="" className="hero-emblem-crest" />
        </div>

        <h1 className="hero-title">BELMONTS</h1>
        <p className="hero-subtitle">THE CLAN OF CREATORS</p>

        <div className="hero-divider" aria-hidden="true">
          <span className="hero-divider-line hero-divider-line-left" />
          <span className="hero-divider-diamond">◈</span>
          <span className="hero-divider-line hero-divider-line-right" />
        </div>

        <p className="hero-description">
          A medieval realm for gamers, developers, artists and
          <br className="hero-description-break" /> learners — bound by creativity, competition and community.
        </p>

        <div className="hero-actions">
          <button
            type="button"
            className="hero-btn hero-btn-primary"
            onClick={() => scrollToSection('#about', 'introduction')}
          >
            <span>Enter the Clan</span>
            <span className="hero-btn-arrow" aria-hidden="true">›</span>
          </button>
          <button
            type="button"
            className="hero-btn hero-btn-secondary"
            onClick={() => scrollToSection('#timeline', 'history')}
          >
            <span>Our Story</span>
          </button>
        </div>
      </div>

      <button
        type="button"
        className="hero-scroll-indicator"
        onClick={() => scrollToSection('#about', 'introduction')}
        aria-label="Scroll to Introduction"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
          <path
            d="M7 10L12 15L17 10"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </section>
  );
}

