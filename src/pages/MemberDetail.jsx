import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  CalendarDays,
  FileText,
  Globe,
  GraduationCap,
  ScrollText,
  Shield,
  Sword,
  Trophy,
} from 'lucide-react';
import membersData from '../data/members.json';
import leadersData from '../data/leaders.json';
import membersBackground from '../assets/members/bg.webp';
import '../styles/MemberDetail.css';

import adhiImage from '../assets/members image/adhi.webp';
import amruthaImage from '../assets/members image/amrutha.webp';
import andreaImage from '../assets/members image/andrea.webp';
import ancyImage from '../assets/members image/ancy.webp';
import jeshwinImage from '../assets/members image/jeshwin.webp';
import maxwellImage from '../assets/members image/maxwell.webp';
import michalImage from '../assets/members image/michal.webp';
import primImage from '../assets/members image/prim.webp';
import samuelImage from '../assets/members image/samuel.webp';
import sowmiyaImage from '../assets/members image/sowmiya.webp';
import geoImage from '../assets/members image/geo.webp';
import harshiniImage from '../assets/members image/harshini.webp';

const memberImageMap = {
  'Aadhithya Mahesh': adhiImage,
  Amrutha: amruthaImage,
  'Andrea Betrina': andreaImage,
  Ancy: ancyImage,
  'Jeshwin Antony': jeshwinImage,
  'Maxwell Rubert': maxwellImage,
  'Michal Nithesh': michalImage,
  'Prim Sajun': primImage,
  'Samuel Morris': samuelImage,
  Sowmiya: sowmiyaImage,
};

const leaderImageMap = {
  'Geo Nithin': geoImage,
  Sriharshini: harshiniImage,
};

const detailTiles = [
  { label: 'Status', key: 'status', icon: BadgeCheck },
  { label: 'Battle Role', key: 'role', icon: Sword },
  { label: 'Guild', key: 'department', icon: Building2 },
  { label: 'Year of Oath', key: 'yearJoined', icon: CalendarDays },
  { label: 'Years of Training', key: 'yearStudying', icon: GraduationCap },
  { label: 'Royal Record', key: 'registerNumber', icon: FileText },
];

const actionButtons = [
  { label: 'View Chronicle', icon: ScrollText },
  { label: 'Royal Network', icon: Globe },
  { label: 'Battle Record', icon: Shield },
];

const getList = (value) => (Array.isArray(value) ? value.filter(Boolean) : []);
const getAchievementLabel = (item) => (
  typeof item === 'string' ? item : item?.title || item?.name || item?.label || ''
);
const getAchievementDescription = (item) => (
  typeof item === 'object' && item ? item.description || item.summary || '' : ''
);

export default function MemberDetail() {
  const { memberId, leaderId } = useParams();
  const navigate = useNavigate();
  const [activeAction, setActiveAction] = useState(actionButtons[0].label);

  const member = useMemo(() => {
    const id = Number.parseInt(leaderId || memberId, 10);
    const isLeader = Boolean(leaderId);
    const record = (isLeader ? leadersData : membersData).find((item) => item.id === id);
    if (!record) return null;

    return {
      ...record,
      image: (isLeader ? leaderImageMap : memberImageMap)[record.name] || null,
    };
  }, [leaderId, memberId]);

  const handleBackToMembers = () => {
    navigate('/');
    window.setTimeout(() => {
      document.getElementById('members')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  if (!member) {
    return (
      <main className="member-profile-page member-profile-not-found" style={{ '--profile-background': `url("${membersBackground}")` }}>
        <button type="button" onClick={handleBackToMembers} className="profile-back-button">
          <ArrowLeft size={18} aria-hidden="true" />
          <span>Return to the Fellowship</span>
        </button>
        <section className="profile-not-found-card">
          <p className="profile-kicker">Belmonts Clan</p>
          <h1>Chronicle not found</h1>
          <p>This member record is not available.</p>
        </section>
      </main>
    );
  }

  const role = member.title || member.role;
  const introduction = member.introduction || member.shortIntroduction || member.bio || member.description;
  const skills = getList(member.skills);
  const interests = getList(member.interests);
  const achievements = [...getList(member.projects), ...getList(member.achievements)];
  const skillTags = [...skills, ...interests];
  const personalQuote = member.quote || member.motto;
  const footerQuote = personalQuote || 'Forged in Honor • Bound by Legacy';

  return (
    <main
      className="member-profile-page"
      style={{ '--profile-background': `url("${membersBackground}")` }}
    >
      <div className="profile-backdrop" aria-hidden="true" />

      <button type="button" onClick={handleBackToMembers} className="profile-back-button">
        <ArrowLeft size={18} aria-hidden="true" />
        <span>Return to the Fellowship</span>
      </button>

      <div className="member-profile-layout">
        <section className="profile-left-column" aria-label={`${member.name} profile`}>
          <span className="profile-panel-corner top-left" aria-hidden="true" />
          <span className="profile-panel-corner top-right" aria-hidden="true" />
          <span className="profile-panel-corner bottom-left" aria-hidden="true" />
          <span className="profile-panel-corner bottom-right" aria-hidden="true" />
          <div className="profile-portrait-frame">
            <div className="profile-portrait-inner">
              {member.image ? (
                <img src={member.image} alt={member.name} className="profile-portrait" />
              ) : (
                <div className="profile-portrait-placeholder" aria-label={`Portrait unavailable for ${member.name}`} />
              )}
            </div>
            <div className="profile-portrait-caption">
              <p className="profile-kicker">Member Chronicle</p>
              <h1>{member.name}</h1>
              {role && <p className="profile-role">{role}</p>}
              {member.leadershipDesignation === 'CB' && (
                <p className="profile-designation">
                  <Shield size={15} aria-hidden="true" />
                  {member.leadershipStatus === 'Former' ? 'Former CB · Captain Bash' : 'CB · Captain Bash'}
                </p>
              )}
              {member.yearJoined && <p className="profile-since">Member since <strong>{member.yearJoined}</strong></p>}
            </div>
            <span className="profile-frame-corner profile-frame-corner-tl" aria-hidden="true" />
            <span className="profile-frame-corner profile-frame-corner-tr" aria-hidden="true" />
            <span className="profile-frame-corner profile-frame-corner-bl" aria-hidden="true" />
            <span className="profile-frame-corner profile-frame-corner-br" aria-hidden="true" />
          </div>

        </section>

        <section className="profile-right-column" aria-label="Member record and achievements">
          <div className="profile-order-section">
            <p className="profile-record-eyebrow">The Belmont Archive</p>
            <div className="profile-section-heading">
              <span className="profile-heading-rule" aria-hidden="true" />
              <h2>Order Details</h2>
              <span className="profile-heading-rule" aria-hidden="true" />
            </div>
            <div className="profile-detail-grid">
              {detailTiles.map(({ label, key, icon: Icon }) => (
                <article className="profile-detail-tile" key={key}>
                  <Icon className="profile-detail-icon" size={19} strokeWidth={1.55} aria-hidden="true" />
                  <div className="profile-detail-copy">
                    <h3>{label}</h3>
                    <p>{member[key] || '—'}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {introduction && (
            <section className="profile-introduction-section">
              <p className="profile-eyebrow">About the Member</p>
              <p className="profile-introduction">{introduction}</p>
            </section>
          )}

          <div className="profile-middle-grid">
            <section className={`profile-achievements-section ${skillTags.length === 0 ? 'is-wide' : ''}`}>
              <div className="profile-achievements-heading">
                <div>
                  <p className="profile-eyebrow">Belmonts Journey</p>
                  <h2>Achievements</h2>
                </div>
                <Trophy size={19} strokeWidth={1.55} aria-hidden="true" />
              </div>
              <div className="profile-achievements-scroll" tabIndex={achievements.length > 3 ? 0 : undefined}>
                {achievements.length > 0 ? achievements.map((achievement, index) => {
                  const label = getAchievementLabel(achievement);
                  if (!label) return null;
                  return (
                    <article className="profile-achievement-card" key={`${label}-${index}`}>
                      <Trophy size={17} strokeWidth={1.6} aria-hidden="true" />
                      <div>
                        <span>{label}</span>
                        {getAchievementDescription(achievement) && (
                          <p>{getAchievementDescription(achievement)}</p>
                        )}
                      </div>
                    </article>
                  );
                }) : (
                  <p className="profile-no-achievements">No achievements recorded</p>
                )}
              </div>
            </section>

            {skillTags.length > 0 && (
              <section className="profile-skills-section">
                <div className="profile-achievements-heading">
                  <div>
                    <p className="profile-eyebrow">Skills & Interests</p>
                    <h2>Technical Arsenal</h2>
                  </div>
                  <Sword size={19} strokeWidth={1.55} aria-hidden="true" />
                </div>
                <div className="profile-skill-tags">
                  {skills.map((skill, index) => (
                    <span className="profile-skill-tag" key={`skill-${skill}-${index}`}>{skill}</span>
                  ))}
                  {interests.map((interest, index) => (
                    <span className="profile-skill-tag is-interest" key={`interest-${interest}-${index}`}>{interest}</span>
                  ))}
                </div>
              </section>
            )}
          </div>

          <div className="profile-action-row" aria-label="Member profile actions">
            {actionButtons.map(({ label, icon: Icon }) => (
              <button
                type="button"
                className={`profile-action-button ${activeAction === label ? 'is-active' : ''}`}
                key={label}
                aria-pressed={activeAction === label}
                onClick={() => setActiveAction(label)}
              >
                <Icon size={16} strokeWidth={1.6} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <footer className="profile-footer">
            <span className="profile-footer-rule" aria-hidden="true" />
            <p>
              {footerQuote}
              {personalQuote && <cite> — {member.name}</cite>}
            </p>
            <span className="profile-footer-rule" aria-hidden="true" />
          </footer>
        </section>
      </div>
    </main>
  );
}
