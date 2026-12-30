import { useEffect, useRef, useState } from 'react';
import backgroundImage from '../../assets/landing/Background.png';
import foregroundImage from '../../assets/landing/Foreground.png';
import foregroundBaseProto from '../../assets/landing/wind-proto/foreground-base.png';
import bannerClothProto from '../../assets/landing/wind-proto/banner-cloth.png';
import crestImage from '../../assets/belmonts-crest.png';
import './Hero.css';

// Flip to false to compare side-by-side against the untouched original Foreground.png
const ENABLE_BANNER_WIND_PROTO = true;

// Subtle in-place breeze for hanging vine leaves baked into foreground-base.png.
// Mirrored by --hero-vine-wind-duration and --hero-vine-wind-scale in Hero.css
// (those CSS vars override these defaults on mount).
const VINE_WIND_CONFIG = {
  durationSec: 8,
  scalePx: 3.2,
  numOctaves: 1,
  seed: 7,
  baseFrequencyStart: '0.011 0.018',
  baseFrequencyValues: '0.011 0.018;0.015 0.024;0.012 0.017;0.011 0.018',
};

// Feathered radial mask ellipses in exact 2016x1140 foreground-base.png coordinates.
// White = leaf breeze displacement; outside ellipses = pure neutral gray (0px shift).
const VINE_MASK_WIDTH = 2016;
const VINE_MASK_HEIGHT = 1140;
const VINE_MASK_REGIONS = [
  // Left stone pillar / arch / hanging sprays (clear of banner rod, tassel & knight)
  { id: 'L1', cx: 232, cy: 108, rx: 72, ry: 60, opacity: 0.9 },
  { id: 'L2', cx: 190, cy: 290, rx: 92, ry: 82, opacity: 0.95 },
  { id: 'L3', cx: 363, cy: 535, rx: 54, ry: 52, opacity: 1 },
  { id: 'L4', cx: 190, cy: 522, rx: 64, ry: 56, opacity: 0.9 },
  { id: 'L5', cx: 390, cy: 622, rx: 28, ry: 32, opacity: 0.95 },
  { id: 'L6', cx: 338, cy: 668, rx: 48, ry: 42, opacity: 0.95 },
  // Right framing pillar edge clusters protruding into open sky
  { id: 'R1', cx: 1848, cy: 188, rx: 70, ry: 74, opacity: 1 },
  { id: 'R2', cx: 1884, cy: 590, rx: 48, ry: 46, opacity: 0.95 },
  { id: 'R3', cx: 1862, cy: 692, rx: 38, ry: 44, opacity: 0.95 },
  { id: 'R4', cx: 1850, cy: 796, rx: 50, ry: 50, opacity: 0.9 },
];

const VINE_LEAF_MASK_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${VINE_MASK_WIDTH}" height="${VINE_MASK_HEIGHT}" viewBox="0 0 ${VINE_MASK_WIDTH} ${VINE_MASK_HEIGHT}"><defs><radialGradient id="vg" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff" stop-opacity="1"/><stop offset="55%" stop-color="#fff" stop-opacity="0.85"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>${VINE_MASK_REGIONS.map(
    ({ cx, cy, rx, ry, opacity }) =>
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#vg)" fill-opacity="${opacity}"/>`
  ).join('')}</svg>`
)}`;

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
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const heroRef = useRef(null);
  const foregroundRef = useRef(null);
  const bannerRef = useRef(null);
  const vineAnimateRef = useRef(null);
  const vineDisplacementRef = useRef(null);
  const manualLockRef = useRef(null);
  const lockTimerRef = useRef(null);

  // Sync vine breeze settings from CSS custom properties and respect reduced motion
  useEffect(() => {
    const heroEl = heroRef.current;
    if (heroEl) {
      const styles = window.getComputedStyle(heroEl);
      const rawDuration = styles.getPropertyValue('--hero-vine-wind-duration').trim();
      const rawScale = styles.getPropertyValue('--hero-vine-wind-scale').trim();
      const parsedDuration = rawDuration.endsWith('ms')
        ? parseFloat(rawDuration) / 1000
        : parseFloat(rawDuration);
      const parsedScale = parseFloat(rawScale);

      const durationSec =
        Number.isFinite(parsedDuration) && parsedDuration > 0
          ? parsedDuration
          : VINE_WIND_CONFIG.durationSec;
      const scalePx =
        Number.isFinite(parsedScale) && parsedScale >= 0
          ? parsedScale
          : VINE_WIND_CONFIG.scalePx;

      if (vineAnimateRef.current) {
        vineAnimateRef.current.setAttribute('dur', `${durationSec}s`);
      }
      if (vineDisplacementRef.current) {
        vineDisplacementRef.current.setAttribute(
          'scale',
          prefersReducedMotion ? '0' : `${scalePx}`
        );
      }
    }

    if (typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event) => setPrefersReducedMotion(event.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, [prefersReducedMotion]);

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

    // Allow the Introduction section to handle direct jumps cleanly (e.g. skip closed animation)
    const navEvent = new CustomEvent('belmonts:navigate', {
      cancelable: true,
      detail: { href, navId },
    });
    if (!window.dispatchEvent(navEvent)) return;

    const target = document.querySelector(href);
    if (target) {
      if (href === '#members') {
        // Position "Our Fellowship" heading ~40px below the fixed 76px navbar without altering normal spacing
        const navHeight = document.querySelector('.hero-nav')?.getBoundingClientRect().height || 76;
        const heading = target.querySelector('.section-title') || target;
        const targetY = heading.getBoundingClientRect().top + window.scrollY - (navHeight + 40);
        window.scrollTo({ top: Math.max(0, Math.round(targetY)), behavior: 'auto' });
        return;
      }
      const behavior = href === '#hero' || href === '#about' ? 'smooth' : 'auto';
      target.scrollIntoView({ behavior, block: 'start' });
    }
  };

  return (
    <section ref={heroRef} id="hero" className={`hero ${isReady ? 'is-ready' : ''}`}>
      {ENABLE_BANNER_WIND_PROTO && (
        <svg className="hero-svg-defs" aria-hidden="true" focusable="false">
          <defs>
            <filter
              id="hero-vine-breeze"
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              filterUnits="objectBoundingBox"
              primitiveUnits="userSpaceOnUse"
              colorInterpolationFilters="sRGB"
            >
              <feFlood floodColor="rgb(128, 128, 128)" floodOpacity="1" result="neutral" />
              <feTurbulence
                type="fractalNoise"
                baseFrequency={VINE_WIND_CONFIG.baseFrequencyStart}
                numOctaves={VINE_WIND_CONFIG.numOctaves}
                seed={VINE_WIND_CONFIG.seed}
                result="rawNoise"
              >
                {!prefersReducedMotion && (
                  <animate
                    ref={vineAnimateRef}
                    attributeName="baseFrequency"
                    values={VINE_WIND_CONFIG.baseFrequencyValues}
                    dur={`${VINE_WIND_CONFIG.durationSec}s`}
                    repeatCount="indefinite"
                  />
                )}
              </feTurbulence>
              <feColorMatrix
                in="rawNoise"
                type="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1"
                result="opaqueNoise"
              />
              <feImage
                href={VINE_LEAF_MASK_URI}
                x="0%"
                y="0%"
                width="100%"
                height="100%"
                preserveAspectRatio="none"
                result="leafMask"
              />
              <feComposite
                in="opaqueNoise"
                in2="leafMask"
                operator="in"
                result="maskedNoise"
              />
              <feMerge result="dispMap">
                <feMergeNode in="neutral" />
                <feMergeNode in="maskedNoise" />
              </feMerge>
              <feDisplacementMap
                ref={vineDisplacementRef}
                in="SourceGraphic"
                in2="dispMap"
                scale={prefersReducedMotion ? 0 : VINE_WIND_CONFIG.scalePx}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}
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

