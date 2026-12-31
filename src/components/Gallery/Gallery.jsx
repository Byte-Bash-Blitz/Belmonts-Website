import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { BookOpen, ArrowRight, ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import './Gallery.css';

// Import optimized transparent knight + forest strip cutout
import coverKnightImg from '../../assets/book/KNIGHT.webp';

// Import gallery images (preserved verbatim)
import groupPhoto1 from '../../assets/book/weeklybash18.webp';
import groupPhoto2 from '../../assets/book/weeklybash20.webp';
import participantsLineup from '../../assets/book/weeklybash20(1).webp';
import teamCollaboration from '../../assets/book/weeklybash23.webp';
import audienceView from '../../assets/book/weeklybash26.webp';
import awardCeremony from '../../assets/book/weeklybash27(2).webp';
import eventPresentation1 from '../../assets/book/weeklybash27(3).webp';
import diceGamePresentation from '../../assets/book/weeklbash27(3).webp';
import bingoActivity from '../../assets/book/badgeday25.webp';
import juniorWarriorsWelcome from '../../assets/book/junior_warriors_welcome.webp';

const galleryImages = [
  {
    id: 1,
    src: groupPhoto1,
    title: 'Belmont Clan Assembly',
    description: 'The proud members of the legendary Belmont clan gathered in unified strength',
    category: 'Events'
  },
  {
    id: 2,
    src: groupPhoto2,
    title: 'Lineage Gathering',
    description: 'A solemn gathering of warriors honoring the ancient traditions of their lineage',
    category: 'Heritage'
  },
  {
    id: 3,
    src: participantsLineup,
    title: 'Warrior\'s Lineup',
    description: 'Standing resolute, each member embodies the honor and courage of the Belmonts',
    category: 'Strongholds'
  },
  {
    id: 4,
    src: teamCollaboration,
    title: 'Brotherhood United',
    description: 'In unity lies our greatest strength, bound by blood and sacred oath',
    category: 'Events'
  },
  {
    id: 5,
    src: audienceView,
    title: 'The Assembly Convenes',
    description: 'Witnesses to history as the council of Belmonts deliberates their destiny',
    category: 'Heritage'
  },
  {
    id: 6,
    src: awardCeremony,
    title: 'Recognition of Valor',
    description: 'Honoring those who have proven themselves worthy of the Belmont name',
    category: 'Artifacts'
  },
  {
    id: 7,
    src: eventPresentation1,
    title: 'The Grand Presentation',
    description: 'A momentous occasion celebrating the achievements and legacy of our house',
    category: 'Events'
  },
  {
    id: 8,
    src: diceGamePresentation,
    title: 'Games of Chance and Skill',
    description: 'Testing wit and fortune, as warriors have done since ancient times',
    category: 'Events'
  },
  {
    id: 9,
    src: bingoActivity,
    title: 'Gathering of Merriment',
    description: 'Even in celebration, the Belmonts remain vigilant and steadfast',
    category: 'Heritage'
  },
  {
    id: 10,
    src: juniorWarriorsWelcome,
    title: 'Welcoming the New Blood',
    description: 'A proud moment as fresh junior warriors join the ranks of the legendary Belmont clan, ready to uphold our ancient traditions and forge their own legacy',
    category: 'Events'
  }
];

const categories = ['All', 'Events', 'Heritage', 'Strongholds', 'Artifacts'];

// Editable cover constants
const COVER_TITLE = 'BELMONTS';
const COVER_TAGLINE = 'The Blood of Hunters, The Oath of Legends';
const COVER_LORE =
  'Belmonts is a clan bound by blood, duty, and an unyielding oath sworn in the shadows of old. Born from ancient hunters who guarded the threshold between myth and men, they stand together as keepers of the chronicle. Through forgotten eras, ruined strongholds, and silent wars, each name etched upon this parchment represents a life dedicated to the fellowship. This codex is the living witness to their gathering, their lineage, and their timeless legacy.';
const COVER_CTA = 'OPEN CHRONICLES';

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const media = window.matchMedia(query);
    const listener = (event) => setMatches(event.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [query]);

  return matches;
}

function formatChapterNumber(num) {
  return String(num).padStart(2, '0');
}

function LedgerPlate({ entry, index, totalCount, onSelect }) {
  const plateNum = index + 1;

  return (
    <article
      className="ledger-plate"
      style={{ '--plate-delay': `${Math.min(index, 8) * 35}ms` }}
    >
      <div
        className="ledger-plate-frame"
        onClick={(event) => onSelect(entry, event.currentTarget)}
        role="button"
        tabIndex={0}
        aria-label={`Inspect proof: ${entry.title}`}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(entry, e.currentTarget);
          }
        }}
      >
        <span className="photo-corner pc-tl" aria-hidden="true" />
        <span className="photo-corner pc-tr" aria-hidden="true" />
        <span className="photo-corner pc-bl" aria-hidden="true" />
        <span className="photo-corner pc-br" aria-hidden="true" />
        <img
          src={entry.src}
          alt={entry.title}
          className="ledger-plate-img"
          loading="lazy"
          decoding="async"
        />
        <div className="ledger-plate-vignette" aria-hidden="true" />
        <div className="ledger-plate-overlay">
          <span className="album-view-pill">
            <Maximize2 size={12} aria-hidden="true" />
            <span>Inspect</span>
          </span>
        </div>
      </div>

      <div className="ledger-plate-body">
        <div className="ledger-plate-meta">
          <span className="ledger-plate-index">
            {formatChapterNumber(plateNum)} / {formatChapterNumber(totalCount)}
          </span>
          <span className="ledger-plate-category">{entry.category}</span>
        </div>

        <h3 className="ledger-plate-title">{entry.title}</h3>
        <p className="ledger-plate-caption">{entry.description}</p>
      </div>
    </article>
  );
}

function BookCoverFace({ onOpen, interactive = true, openButtonRef }) {
  return (
    <div className="chronicle-cover-front">
      {/* Layered antique gold border */}
      <div className="cover-border-outer" aria-hidden="true" />
      <div className="cover-border-inner" aria-hidden="true">
        <span className="cover-corner corner-tl" />
        <span className="cover-corner corner-tr" />
        <span className="cover-corner corner-bl" />
        <span className="cover-corner corner-br" />
      </div>

      {/* Subtle top celestial line ornament (pointer-events: none) */}
      <div className="cover-celestial" aria-hidden="true">
        <span className="celestial-line" />
        <span className="celestial-star">✦</span>
        <span className="celestial-ring" />
        <span className="celestial-star small">✦</span>
        <span className="celestial-line" />
      </div>

      {/* Back & Middle Layered Stage: dusty gold BELMONTS behind KNIGHT.png cutout */}
      <div className="cover-hero-stage">
        <div className="cover-title-block">
          <h3 className="cover-title-main">{COVER_TITLE}</h3>
        </div>

        <p className="cover-tagline">{COVER_TAGLINE}</p>

        {/* Transparent knight cutout: forest strip inside cover, helmet/shoulders pop out above */}
        <div className="cover-knight-layer" aria-hidden="true">
          <img
            src={coverKnightImg}
            alt=""
            className="cover-knight-image"
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>

      {/* Bottom Row: Left-aligned clan lore + right-aligned Open Chronicles button */}
      <div className="cover-footer-row">
        <p className="cover-lore">{COVER_LORE}</p>

        {interactive && (
          <button
            ref={openButtonRef}
            type="button"
            className="open-chronicles-btn"
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
          >
            <BookOpen size={16} aria-hidden="true" />
            <span>{COVER_CTA}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

export default function Gallery() {
  // Explicit React open/closed state (defaults to false, never opens on scroll)
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [stageActive, setStageActive] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [filter, setFilter] = useState('All');

  const isOverlayMounted = isOpen || isClosing;

  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const coverTriggerRef = useRef(null);
  const dialogRef = useRef(null);
  const chronicleCloseButtonRef = useRef(null);
  const lightboxRef = useRef(null);
  const lightboxCloseRef = useRef(null);
  const restoreFocusRef = useRef(null);
  const lightboxReturnFocusRef = useRef(null);
  const previousOverlayMountedRef = useRef(false);
  const previousSelectedImageRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const filterBarRef = useRef(null);
  const filterBtnRefs = useRef({});
  const transitionTimerRef = useRef(null);
  const rafRef = useRef(null);
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0, opacity: 0 });

  const categoryCounts = useMemo(() => {
    const counts = { All: galleryImages.length };
    for (const img of galleryImages) {
      counts[img.category] = (counts[img.category] || 0) + 1;
    }
    return counts;
  }, []);

  const filteredImages = useMemo(() => {
    if (filter === 'All') return galleryImages;
    return galleryImages.filter((img) => img.category === filter);
  }, [filter]);

  const selectedIndex = useMemo(() => {
    if (!selectedImage) return -1;
    return filteredImages.findIndex((img) => img.id === selectedImage.id);
  }, [selectedImage, filteredImages]);

  const stepSelectedImage = useCallback(
    (delta) => {
      if (selectedIndex === -1 || filteredImages.length <= 1) return;
      const nextIdx = (selectedIndex + delta + filteredImages.length) % filteredImages.length;
      setSelectedImage(filteredImages[nextIdx]);
    },
    [selectedIndex, filteredImages]
  );

  // Measure active filter button for smooth CSS sliding indicator
  useEffect(() => {
    if (!isOverlayMounted) return undefined;

    const updateIndicator = () => {
      const activeBtn = filterBtnRefs.current[filter];
      if (!activeBtn) {
        setIndicatorStyle((prev) => ({ ...prev, opacity: 0 }));
        return;
      }
      setIndicatorStyle({
        left: activeBtn.offsetLeft,
        width: activeBtn.offsetWidth,
        opacity: 1
      });
    };

    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [filter, isOverlayMounted]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Lock page scroll when fullscreen book or lightbox is active
  useEffect(() => {
    if (isOverlayMounted || selectedImage) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOverlayMounted, selectedImage]);

  useEffect(() => {
    const wasOverlayMounted = previousOverlayMountedRef.current;
    const wasSelectedImage = previousSelectedImageRef.current;

    if (!wasOverlayMounted && isOverlayMounted) {
      chronicleCloseButtonRef.current?.focus();
    } else if (isOverlayMounted && !wasSelectedImage && selectedImage) {
      lightboxCloseRef.current?.focus();
    } else if (isOverlayMounted && wasSelectedImage && !selectedImage) {
      if (lightboxReturnFocusRef.current?.isConnected) lightboxReturnFocusRef.current.focus();
      lightboxReturnFocusRef.current = null;
    } else if (wasOverlayMounted && !isOverlayMounted) {
      const returnTarget = restoreFocusRef.current;
      restoreFocusRef.current = null;
      if (returnTarget?.isConnected) returnTarget.focus();
    }

    previousOverlayMountedRef.current = isOverlayMounted;
    previousSelectedImageRef.current = selectedImage;
  }, [isOverlayMounted, selectedImage]);

  const openBook = useCallback(() => {
    if (isOpen || isClosing) return;
    restoreFocusRef.current = coverTriggerRef.current;
    if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);

    setIsOpen(true);

    if (prefersReducedMotion) {
      setStageActive(true);
      return;
    }

    setStageActive(false);

    // Trigger lightweight CSS rotateY(-100deg) + opacity transition on next paint
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = window.requestAnimationFrame(() => {
        setStageActive(true);
      });
    });
  }, [isOpen, isClosing, prefersReducedMotion]);

  const closeBook = useCallback(() => {
    if (!isOpen || isClosing) return;
    if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);

    setSelectedImage(null);

    if (prefersReducedMotion) {
      setStageActive(false);
      setIsOpen(false);
      return;
    }

    setIsClosing(true);
    setStageActive(false);

    transitionTimerRef.current = window.setTimeout(() => {
      setIsClosing(false);
      setIsOpen(false);
    }, 600);
  }, [isOpen, isClosing, prefersReducedMotion]);

  const handleFilterChange = (category) => {
    setFilter(category);
    setSelectedImage(null);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? 'auto' : 'smooth'
      });
    }
  };

  const selectProof = (entry, trigger) => {
    lightboxReturnFocusRef.current = trigger;
    setSelectedImage(entry);
  };

  // Keyboard close & proof modal Prev/Next handling while archive is open
  useEffect(() => {
    if (!isOverlayMounted) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (selectedImage) {
          setSelectedImage(null);
        } else {
          closeBook();
        }
      } else if (selectedImage && event.key === 'ArrowRight') {
        stepSelectedImage(1);
      } else if (selectedImage && event.key === 'ArrowLeft') {
        stepSelectedImage(-1);
      } else if (event.key === 'Tab') {
        const focusScope = selectedImage ? lightboxRef.current : dialogRef.current;
        if (!focusScope) return;

        const focusableElements = [...focusScope.querySelectorAll(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        )].filter((element) => element.getClientRects().length > 0);
        if (focusableElements.length === 0) {
          event.preventDefault();
          focusScope.focus();
          return;
        }

        const first = focusableElements[0];
        const last = focusableElements[focusableElements.length - 1];
        if (event.shiftKey && (document.activeElement === first || !focusScope.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !focusScope.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOverlayMounted, selectedImage, closeBook, stepSelectedImage]);

  return (
    <section id="gallery" className="gallery">
      <div className="gallery-ambient-bg" aria-hidden="true" />

      <div className="gallery-stage">
        <div className="gallery-section-header" data-reveal="fade-rise">
          <h2 className="section-title">
            Chronicles of the Belmonts
          </h2>
          <p className="gallery-intro">
            A codex of legend, bound in dark leather, bronze, and time
          </p>
        </div>

        {/* Centered Portrait/Landscape Antique Book Cover (opens only via button click) */}
        <div className="closed-book-presenter">
          <div className={`closed-book-3d ${isOpen && !isClosing ? 'is-cover-open' : ''}`}>
            {/* Book Left Spine */}
            <div className="book-edge-spine" aria-hidden="true">
              <span className="spine-rib" />
              <span className="spine-rib" />
              <span className="spine-rib" />
              <span className="spine-rib" />
            </div>

            {/* Layered Right & Bottom Page Edges */}
            <div className="book-edge-pages-right" aria-hidden="true" />
            <div className="book-edge-pages-bottom" aria-hidden="true" />

            {/* Backboard shadow depth */}
            <div className="book-back-board" aria-hidden="true" />

            {/* Front Cover */}
            <BookCoverFace onOpen={openBook} interactive openButtonRef={coverTriggerRef} />
          </div>
          <p className="closed-book-hint">Select “Open Chronicles” to enter the archive</p>
        </div>
      </div>

      {/* Fullscreen Animated 3D Archive Book Overlay (unmounted while isOpen === false) */}
      {isOverlayMounted && (
        <div
          ref={dialogRef}
          className={`chronicle-modal-overlay ${stageActive ? 'is-expanded' : ''} ${
            isClosing ? 'state-closing' : 'state-open'
          }`}
          role="dialog"
          aria-modal="true"
          aria-hidden={Boolean(selectedImage)}
          aria-label="Chronicles of the Belmonts Archive Book"
            tabIndex={-1}
          data-lenis-prevent
        >
          <div className="chronicle-backdrop" onClick={closeBook} aria-hidden="true" />

          {/* Top Bar: Title, Category Filters, Close Book */}
          <header className="chronicle-topbar">
            <div className="chronicle-topbar-title">
              <span className="topbar-label-main">The Belmonts</span>
              <span className="topbar-label-divider">·</span>
              <span className="topbar-label-sub">Ledger of Proofs</span>
            </div>

            <nav
              ref={filterBarRef}
              className="chronicle-filters"
              aria-label="Filter ledger entries"
            >
              <span
                className="filter-active-indicator"
                aria-hidden="true"
                style={{
                  transform: `translateX(${indicatorStyle.left}px)`,
                  width: `${indicatorStyle.width}px`,
                  opacity: indicatorStyle.opacity
                }}
              />
              {categories.map((category) => (
                <button
                  key={category}
                  ref={(el) => {
                    filterBtnRefs.current[category] = el;
                  }}
                  type="button"
                  className={`chronicle-filter-btn ${filter === category ? 'active' : ''}`}
                  onClick={() => handleFilterChange(category)}
                >
                  <span>{category}</span>
                  <span className="filter-count">{categoryCounts[category] || 0}</span>
                </button>
              ))}
            </nav>

            <button
              ref={chronicleCloseButtonRef}
              type="button"
              className="chronicle-close-btn"
              onClick={closeBook}
              aria-label="Close book and return to cover"
            >
              <X size={18} aria-hidden="true" />
              <span>Close Book</span>
            </button>
          </header>

          {/* 3D Book Stage */}
          <div className="chronicle-book-viewport">
            <div className={`chronicle-book-shell is-scroll-shell ${stageActive ? 'is-expanded' : ''}`}>
              {/* Hardcover leather binding behind archive */}
              <div className="open-book-casing" aria-hidden="true">
                <div className="open-book-stack left-stack" />
                <div className="open-book-stack right-stack" />
              </div>

              {/* Vertically Scrollable Cinematic Archive Interior */}
              <div
                ref={scrollContainerRef}
                className="chronicle-scroll-archive"
                data-lenis-prevent
              >
                <div className="page-surface-texture" aria-hidden="true" />

                <div className="archive-scroll-intro">
                  <span className="archive-scroll-eyebrow">The Belmonts Archive</span>
                  <h2 className="archive-scroll-heading">Ledger of Proofs</h2>
                  <p className="archive-scroll-subtext">
                    {filteredImages.length} {filteredImages.length === 1 ? 'record' : 'records'} preserved in chronological chronicle
                  </p>
                  <div className="archive-scroll-divider" aria-hidden="true">
                    <span className="info-rule-line" />
                    <span className="info-rule-glyph">◈</span>
                    <span className="info-rule-line" />
                  </div>
                </div>

                <div className="ledger-grid" key={filter}>
                  {filteredImages.map((entry, idx) => (
                    <LedgerPlate
                      key={entry.id}
                      entry={entry}
                      index={idx}
                      totalCount={filteredImages.length}
                      onSelect={selectProof}
                    />
                  ))}
                </div>

                {/* Bottom Close Book Control (triggers existing closing animation) */}
                <footer className="archive-scroll-footer">
                  <div className="archive-scroll-divider" aria-hidden="true">
                    <span className="info-rule-line" />
                    <span className="info-rule-glyph">◈</span>
                    <span className="info-rule-line" />
                  </div>
                  <p className="archive-end-note">End of the Recorded Gatherings</p>
                  <button
                    type="button"
                    className="archive-close-book-btn"
                    onClick={closeBook}
                    aria-label="Close book and return to cover"
                  >
                    <BookOpen size={16} aria-hidden="true" />
                    <span>Close Book</span>
                  </button>
                </footer>
              </div>

              {/* Swinging 3D Front Cover (rotates -100deg + fades out over 600ms ease-out) */}
              {!prefersReducedMotion && (
                <div
                  className={`transition-cover-leaf ${stageActive ? 'is-turned' : ''}`}
                  aria-hidden="true"
                >
                  <div className="leaf-face leaf-front">
                    <BookCoverFace onOpen={openBook} interactive={false} />
                  </div>
                  <div className="leaf-face leaf-back">
                    <div className="inner-cover-marble">
                      <div className="inner-cover-border" />
                      <span className="inner-cover-caption">Belmonts Archive</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lightbox for detailed photograph view */}
      {selectedImage && (
        <div
          ref={lightboxRef}
          className="codex-lightbox"
          onClick={() => setSelectedImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label={selectedImage.title}
          tabIndex={-1}
          data-lenis-prevent
        >
          <button
            ref={lightboxCloseRef}
            type="button"
            className="lightbox-close"
            onClick={() => setSelectedImage(null)}
            aria-label="Close photograph view"
          >
            <X size={24} />
          </button>
          <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-image-wrapper">
              <img
                src={selectedImage.src}
                alt={selectedImage.title}
                decoding="async"
                className="lightbox-proof-img"
              />
              {filteredImages.length > 1 && (
                <>
                  <button
                    type="button"
                    className="lightbox-nav-btn prev"
                    onClick={() => stepSelectedImage(-1)}
                    aria-label="Previous proof"
                  >
                    <ChevronLeft size={22} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="lightbox-nav-btn next"
                    onClick={() => stepSelectedImage(1)}
                    aria-label="Next proof"
                  >
                    <ChevronRight size={22} aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
            <div className="lightbox-text">
              <div className="lightbox-meta-row">
                <span className="lightbox-category">{selectedImage.category}</span>
                {selectedIndex !== -1 && (
                  <span className="lightbox-index">
                    {formatChapterNumber(selectedIndex + 1)} / {formatChapterNumber(filteredImages.length)}
                  </span>
                )}
              </div>
              <h3>{selectedImage.title}</h3>
              <p>{selectedImage.description}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
