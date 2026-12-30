import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import membersData from '../../data/members.json';
import leadersData from '../../data/leaders.json';
import membersBg from '../../assets/members/bg.webp';
import './Members.css';

// Import existing member & leader portrait images
import adhiImage from '../../assets/members image/adhi.webp';
import amruthaImage from '../../assets/members image/amrutha.webp';
import andreaImage from '../../assets/members image/andrea.webp';
import ancyImage from '../../assets/members image/ancy.webp';
import jeshwinImage from '../../assets/members image/jeshwin.webp';
import maxwellImage from '../../assets/members image/maxwell.webp';
import michalImage from '../../assets/members image/michal.webp';
import primImage from '../../assets/members image/prim.webp';
import samuelImage from '../../assets/members image/samuel.webp';
import sowmiyaImage from '../../assets/members image/sowmiya.webp';
import geoImage from '../../assets/members image/geo.webp';
import harshiniImage from '../../assets/members image/harshini.webp';

const memberImageMap = {
  'Aadhithya Mahesh': adhiImage,
  'Amrutha': amruthaImage,
  'Andrea Betrina': andreaImage,
  'Ancy': ancyImage,
  'Jeshwin Antony': jeshwinImage,
  'Maxwell Rubert': maxwellImage,
  'Michal Nithesh': michalImage,
  'Prim Sajun': primImage,
  'Samuel Morris': samuelImage,
  'Sowmiya': sowmiyaImage,
};

const leaderImageMap = {
  'Geo Nithin': geoImage,
  'Sriharshini': harshiniImage,
};

const MAX_TILT_DEG = 3.5;
const TAB_STORAGE_KEY = 'belmonts_members_tab';

const TABS = [
  { id: 'leadership', label: 'Leaders' },
  { id: 'members', label: 'Members' },
  { id: 'legacy', label: 'Legacy Members' },
];

const EMBER_SEEDS = [
  { id: 1, left: '8%',  size: '3px', duration: '11s', delay: '-1s' },
  { id: 2, left: '16%', size: '2px', duration: '14s', delay: '-6s' },
  { id: 3, left: '26%', size: '2.5px', duration: '12.5s', delay: '-3s' },
  { id: 4, left: '41%', size: '2px', duration: '15s', delay: '-9s' },
  { id: 5, left: '58%', size: '2.5px', duration: '13s', delay: '-4s' },
  { id: 6, left: '72%', size: '3px', duration: '11.5s', delay: '-8s' },
  { id: 7, left: '84%', size: '2px', duration: '14.5s', delay: '-2s' },
  { id: 8, left: '92%', size: '2.5px', duration: '12s', delay: '-5s' },
];

function getInitialTab() {
  try {
    const saved = window.sessionStorage.getItem(TAB_STORAGE_KEY);
    if (saved === 'leadership' || saved === 'members' || saved === 'legacy') return saved;
  } catch {
    // Ignore storage errors (e.g. private browsing)
  }
  return 'leadership';
}

function PortraitCard({ person, profilePath }) {
  const cardRef = useRef(null);
  const rafRef = useRef(null);

  const studyMeta = [
    person.yearStudying,
    person.department,
    person.yearJoined ? `Since ${person.yearJoined}` : null,
  ]
    .filter(Boolean)
    .join(' • ');
  const displayTitle = person.title || person.role || 'Member';
  const notableWork =
    Array.isArray(person.projects) && person.projects.filter(Boolean).length > 0
      ? person.projects.filter(Boolean).join(', ')
      : null;

  const canTrackPointer = () => {
    if (typeof window === 'undefined') return false;
    const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return Boolean(finePointer && !reduced);
  };

  const handlePointerMove = (e) => {
    if (!canTrackPointer() || !cardRef.current) return;
    const card = cardRef.current;
    const rect = card.getBoundingClientRect();
    const clientX = e.clientX;
    const clientY = e.clientY;

    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const nx = (px - 0.5) * 2;
      const ny = (py - 0.5) * 2;

      card.style.setProperty('--rx', `${(-ny * MAX_TILT_DEG).toFixed(2)}deg`);
      card.style.setProperty('--ry', `${(nx * MAX_TILT_DEG).toFixed(2)}deg`);
      card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      card.classList.add('is-tilting');
    });
  };

  const resetPointer = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const card = cardRef.current;
    if (!card) return;
    card.classList.remove('is-tilting');
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
    card.style.setProperty('--mx', '50%');
    card.style.setProperty('--my', '36%');
  };

  return (
    <div className="portrait-slot">
      <Link
        ref={cardRef}
        to={profilePath}
        className="portrait-card"
        onPointerMove={handlePointerMove}
        onPointerLeave={resetPointer}
        onBlur={resetPointer}
        aria-label={`View profile for ${person.name}, ${displayTitle}`}
      >
        {/* Full-bleed portrait anchored at top */}
        {person.image ? (
          <img
            src={person.image}
            alt={person.name}
            loading="lazy"
            draggable={false}
            className="portrait-image"
          />
        ) : <span className="portrait-placeholder" aria-hidden="true" />}

        {/* Cursor-following warm candlelight glow */}
        <span className="portrait-candlelight" aria-hidden="true" />

        {/* Smooth transparent-to-dark bottom gradient scrim */}
        <span className="portrait-scrim" aria-hidden="true" />

        {/* Rectangular gothic inner double border & corner brackets */}
        <span className="card-gothic-frame" aria-hidden="true">
          <span className="portrait-corner portrait-corner-tl" />
          <span className="portrait-corner portrait-corner-tr" />
          <span className="portrait-corner portrait-corner-bl" />
          <span className="portrait-corner portrait-corner-br" />
        </span>

        {/* Bottom-left typography with staggered hover reveal */}
        <div className="portrait-overlay">
          <h4 className="portrait-name">{person.name}</h4>
          <p className="portrait-role-text">{displayTitle}</p>
          {person.leadershipDesignation === 'CB' && (
            <span className={`portrait-cb-badge ${person.leadershipStatus === 'Former' ? 'is-former' : ''}`}>
              {person.leadershipStatus === 'Former' ? 'Former CB · Captain Bash' : 'CB · Captain Bash'}
            </span>
          )}

          <div className="portrait-reveal">
            <div className="portrait-reveal-inner">
              {studyMeta && (
                <p className="portrait-detail portrait-detail-meta">{studyMeta}</p>
              )}
              {notableWork && (
                <p className="portrait-detail portrait-detail-work">
                  <span className="portrait-detail-label">Notable work: </span>
                  {notableWork}
                </p>
              )}
              <span className="portrait-profile-link">
                <span>View Profile</span>
                <span className="portrait-profile-arrow" aria-hidden="true">→</span>
              </span>
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}

export default function Members() {
  const sectionRef = useRef(null);
  const tabRefs = useRef([]);
  const [isVisible, setIsVisible] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [activeTab, setActiveTab] = useState(getInitialTab);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(TAB_STORAGE_KEY, activeTab);
    } catch {
      // Ignore storage errors
    }
    const raf = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [activeTab]);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return undefined;

    if (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setIsVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const intersecting = Boolean(entries[0]?.isIntersecting);
        setIsInView(intersecting);
        if (intersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.04 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const handleTabKeyDown = (e, index) => {
    let nextIndex = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = (index + 1) % TABS.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = TABS.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      setActiveTab(TABS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const leadersWithImages = membersData
    .filter((member) => member.leadershipDesignation === 'CB' && member.leadershipStatus === 'Current')
    .map((leader) => ({
    ...leader,
    image: memberImageMap[leader.name] || leaderImageMap[leader.name] || null,
  }));

  const allMemberRecords = [
    ...membersData,
    ...leadersData.map((leader) => ({ ...leader, membershipStatus: 'Active Member' })),
  ];
  const membersWithImages = allMemberRecords
    .filter((member) => member.membershipStatus !== 'Legacy')
    .filter((member) => !(member.leadershipDesignation === 'CB' && member.leadershipStatus === 'Current'))
    .map((member) => ({
      ...member,
      image: memberImageMap[member.name] || leaderImageMap[member.name] || null,
      profilePath: member.profilePath || (leadersData.some((leader) => leader.id === member.id && leader.name === member.name)
        ? `/member/leader/${member.id}`
        : `/member/${member.id}`),
    }));
  const legacyMembers = membersData
    .filter((member) => member.membershipStatus === 'Legacy')
    .map((member) => ({ ...member, image: memberImageMap[member.name] || null }));
  const sortByName = (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  const sortedMembers = [...membersWithImages].sort(sortByName);
  const sortedLegacyMembers = legacyMembers.sort(sortByName);

  return (
    <section
      id="members"
      ref={sectionRef}
      className={`members ${isVisible ? 'is-visible' : ''} ${isInView ? 'is-in-view' : ''}`}
    >
      {/* Sticky full-bleed gothic hall background covering the entire section */}
      <div className="members-bg-track" aria-hidden="true">
        <div className="members-bg-sticky">
          <img
            src={membersBg}
            alt=""
            draggable={false}
            loading="lazy"
            decoding="async"
            className="members-bg-img"
          />
          <div className="members-overlay" />
          <div className="members-warm-glow" />
          <div className="members-embers">
            {EMBER_SEEDS.map((ember) => (
              <span
                key={ember.id}
                className={`members-ember ${ember.id > 4 ? 'members-ember-extra' : ''}`}
                style={{
                  left: ember.left,
                  width: ember.size,
                  height: ember.size,
                  animationDuration: ember.duration,
                  animationDelay: ember.delay,
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Dedicated top & bottom #12100e fades (avoids App.css section::before collision) */}
      <div className="members-blend members-blend-top" aria-hidden="true" />
      <div className="members-blend members-blend-bottom" aria-hidden="true" />

      <div className="members-container">
        <header className="members-header">
          <h2 className="section-title">
            <span className="title-accent">━━━</span>
            Our Fellowship
            <span className="title-accent">━━━</span>
          </h2>
          <p className="members-intro">
            Each warrior brings unique strength to our brotherhood.
            United by honor, driven by purpose.
          </p>
        </header>

        {/* Accessible pill toggle */}
        <div className="members-toggle-wrap">
          <div
            className="members-toggle"
            role="tablist"
            aria-label="Leaders, members, and legacy members"
          >
            {TABS.map((tab, index) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  className={`members-toggle-btn ${isSelected ? 'is-active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected tab panel with smooth fade */}
        <div className="members-panel-stage">
          {activeTab === 'leadership' ? (
            <div
              key="leadership"
              id="panel-leadership"
              role="tabpanel"
              aria-labelledby="tab-leadership"
              className="members-tab-panel"
            >
              <h3 className="leaders-title">
                <span className="leader-accent">◈━━</span>
                Our Leaders
                <span className="leader-accent">━━◈</span>
              </h3>
              <div className="leaders-grid">
                {leadersWithImages.map((leader) => (
                  <PortraitCard
                    key={`leader-${leader.id}`}
                    person={leader}
                    profilePath={`/member/${leader.id}`}
                  />
                ))}
              </div>
            </div>
          ) : activeTab === 'members' ? (
            <div
              key="members"
              id="panel-members"
              role="tabpanel"
              aria-labelledby="tab-members"
              className="members-tab-panel"
            >
              <h3 className="members-subtitle">
                <span className="subtitle-accent">⚔</span>
                Fellowship Members
                <span className="subtitle-accent">⚔</span>
              </h3>
              <div className="members-grid">
                {sortedMembers.map((member) => (
                  <PortraitCard
                    key={`member-${member.name}-${member.id}`}
                    person={member}
                    profilePath={member.profilePath}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div
              key="legacy"
              id="panel-legacy"
              role="tabpanel"
              aria-labelledby="tab-legacy"
              className="members-tab-panel"
            >
              <h3 className="members-subtitle">
                <span className="subtitle-accent">⚔</span>
                Legacy Members
                <span className="subtitle-accent">⚔</span>
              </h3>
              <div className="members-grid">
                {sortedLegacyMembers.map((member) => (
                  <PortraitCard
                    key={`legacy-${member.id}`}
                    person={member}
                    profilePath={`/member/${member.id}`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
