import { useEffect, useRef, useState } from 'react';
import {
  GOOGLE_SCRIPT_URL,
  GOOGLE_SHEET_URL,
  STORAGE_KEY,
} from '../config/registerConfig';
import './Register.css';

const TEAM_MEMBERS = [
  'Dharshan J M',
  'Jashwin',
  'Linciya S',
  'Muhammed Zarif',
];

function formatHour(h) {
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:00 ${suffix}`;
}

const TIME_SLOTS = Array.from({ length: 12 }, (_, idx) => {
  const h = 10 + idx;
  return {
    label: `${formatHour(h)} – ${formatHour(h + 1)}`,
    delayMs: idx * 70,
  };
});

function pad2(n) {
  return n < 10 ? `0${n}` : String(n);
}

function formatLocalTime(d) {
  return (
    `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ` +
    `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
  );
}

function isSheetConfigured() {
  const url = (GOOGLE_SCRIPT_URL || '').trim();
  return Boolean(url && /^https?:\/\/.+/i.test(url) && !url.includes('PASTE_'));
}

function loadLocalRows() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalRow(entry) {
  try {
    const rows = loadLocalRows();
    rows.push(entry);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
  } catch {
    // ignore storage quota/private mode errors
  }
}

function csvCell(val) {
  let str = String(val == null ? '' : val);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export default function Register() {
  const [slide, setSlide] = useState(0);
  const [name, setName] = useState('');
  const [clan, setClan] = useState('The Belmonts');
  const [slot, setSlot] = useState('');
  const [title, setTitle] = useState('');
  const [git, setGit] = useState('');
  const [mate, setMate] = useState('');
  const [joined, setJoined] = useState(false);

  const [err0, setErr0] = useState('');
  const [err1, setErr1] = useState('');
  const [err2, setErr2] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedEntry, setSubmittedEntry] = useState(null);
  const [syncStatus, setSyncStatus] = useState({ tone: '', text: '' });

  const [modalOpen, setModalOpen] = useState(false);
  const [sheetRows, setSheetRows] = useState([]);
  const [sheetMeta, setSheetMeta] = useState('');
  const [sheetLoading, setSheetLoading] = useState(false);

  const nameRef = useRef(null);
  const titleRef = useRef(null);
  const slotTimerRef = useRef(null);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'The Belmonts · Project Showcase';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (slotTimerRef.current) {
        clearTimeout(slotTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (slide !== 0 && slide !== 2) return undefined;
    const timer = setTimeout(() => {
      const target = slide === 0 ? nameRef.current : titleRef.current;
      if (target) target.focus();
    }, 350);
    return () => clearTimeout(timer);
  }, [slide]);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const handleStep0 = () => {
    if (!name.trim() || !clan.trim()) {
      setErr0('Enter your name and clan to proceed.');
      return;
    }
    setErr0('');
    setSlide(1);
  };

  const handleSelectSlot = (selectedSlot) => {
    setSlot(selectedSlot);
    setErr1('');
    if (slotTimerRef.current) clearTimeout(slotTimerRef.current);
    slotTimerRef.current = setTimeout(() => {
      setSlide(2);
    }, 450);
  };

  const handleSubmit = async () => {
    const cleanTitle = title.trim();
    const cleanGit = git.trim();

    if (!slot) {
      setErr2('Pick a time slot first.');
      return;
    }
    if (!cleanTitle) {
      setErr2('Add your project title.');
      return;
    }
    if (!/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(cleanGit)) {
      setErr2('Enter a valid Git URL starting with https://');
      return;
    }
    if (!joined) {
      setErr2('Tick the box to join the showcase.');
      return;
    }
    setErr2('');

    const entry = {
      timestamp: formatLocalTime(new Date()),
      name: name.trim(),
      clan: clan.trim(),
      slot,
      teammate: mate.trim(),
      title: cleanTitle,
      git: cleanGit,
      joined: 'Yes',
    };

    if (!isSheetConfigured()) {
      saveLocalRow(entry);
      setSubmittedEntry(entry);
      setSyncStatus({
        tone: 'warn',
        text: 'Saved in this browser. Add your Google Apps Script URL in registerConfig.js to sync live to Google Sheets.',
      });
      setSlide(3);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(GOOGLE_SCRIPT_URL.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(entry),
        redirect: 'follow',
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (!data || !data.ok) {
        throw new Error((data && data.error) || 'Sheet update failed');
      }
      if (data.timestamp) {
        entry.timestamp = data.timestamp;
      }
      saveLocalRow(entry);
      setSubmittedEntry(entry);
      setSyncStatus({
        tone: 'ok',
        text: `Synced to Google Sheet (Row ${data.row}).`,
      });
      setSlide(3);
    } catch (err) {
      console.error('Google Sheet sync failed:', err);
      setErr2('Could not save to Google Sheet. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setName('');
    setClan('The Belmonts');
    setSlot('');
    setTitle('');
    setGit('');
    setMate('');
    setJoined(false);
    setErr2('');
    setSyncStatus({ tone: '', text: '' });
    setSubmittedEntry(null);
    setSlide(0);
  };

  const fetchAndShowSheet = async () => {
    if (!isSheetConfigured()) {
      const localRows = loadLocalRows();
      setSheetRows(localRows);
      setSheetMeta(
        `${localRows.length} registration(s) · Saved in this browser (paste GOOGLE_SCRIPT_URL in registerConfig.js for live Google Sheet sync)`
      );
      return;
    }

    setSheetLoading(true);
    setSheetMeta('Loading live registrations from Google Sheet...');
    setSheetRows([]);
    try {
      const res = await fetch(GOOGLE_SCRIPT_URL.trim(), {
        method: 'GET',
        redirect: 'follow',
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (!data || !data.ok || !Array.isArray(data.rows)) {
        throw new Error((data && data.error) || 'Invalid sheet response');
      }
      setSheetRows(data.rows);
      setSheetMeta(`${data.rows.length} registration(s) · Synced with live Google Sheet`);
    } catch {
      const localRows = loadLocalRows();
      setSheetRows(localRows);
      setSheetMeta(
        `Could not reach Google Sheet — showing ${localRows.length} registration(s) saved in this browser.`
      );
    } finally {
      setSheetLoading(false);
    }
  };

  const openSheetModal = () => {
    setModalOpen(true);
    fetchAndShowSheet();
  };

  const downloadExcelCsv = () => {
    const rows = sheetRows.length ? sheetRows : loadLocalRows();
    const lines = [
      [
        'Timestamp',
        'Name',
        'Clan',
        'Time Slot',
        'Teammate',
        'Project Title',
        'Git URL',
        'Joined Showcase',
      ]
        .map(csvCell)
        .join(','),
    ];
    rows.forEach((r) => {
      lines.push(
        [
          r.timestamp || '',
          r.name || '',
          r.clan || '',
          r.slot || '',
          r.teammate || '',
          r.title || '',
          r.git || '',
          r.joined || 'Yes',
        ]
          .map(csvCell)
          .join(',')
      );
    });
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'belmonts-showcase-registrations.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const summaryRows = submittedEntry
    ? [
        ['NAME', submittedEntry.name],
        ['CLAN', submittedEntry.clan],
        ['TIME SLOT', submittedEntry.slot],
        ...(submittedEntry.teammate
          ? [['TEAMMATE', submittedEntry.teammate]]
          : []),
        ['PROJECT', submittedEntry.title],
        ['GIT URL', submittedEntry.git],
      ]
    : [];

  return (
    <div className="register-page">
      <button
        className="reg-sheet-trigger"
        type="button"
        onClick={openSheetModal}
      >
        VIEW SHEET
      </button>

      <div className="reg-land">
        <svg viewBox="0 0 1200 400" preserveAspectRatio="none">
          <path
            d="M0 400V250l120-90 100 70 140-150 160 160 120-90 150 130 130-110 140 120 140-100v310z"
            fill="#3a2f1d"
          />
          <path
            d="M0 400V320l180-60 140 40 200-70 180 80 160-60 340 50v100z"
            fill="#1d160b"
          />
          <path
            d="M880 330v-90h20v-30h20v30h30v-60h22v60h30v-50h20v50h28v90z"
            fill="#120d06"
          />
        </svg>
      </div>

      <div className="reg-stage">
        <section className={`reg-slide${slide === 0 ? ' on' : ''}`}>
          <h1>THE BELMONTS</h1>
          <p className="reg-sub">PROJECT SHOWCASE</p>
          <div className="reg-panel">
            <div className="reg-rule">
              <i />✦<i />
            </div>
            <label className="reg-f" htmlFor="reg-name">
              YOUR NAME
            </label>
            <input
              id="reg-name"
              ref={nameRef}
              type="text"
              placeholder="Enter your name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleStep0();
              }}
            />
            <label className="reg-f" htmlFor="reg-clan">
              YOUR CLAN
            </label>
            <input
              id="reg-clan"
              type="text"
              autoComplete="off"
              value={clan}
              onChange={(e) => setClan(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleStep0();
              }}
            />
            <div className="reg-err">{err0}</div>
            <button className="reg-btn" type="button" onClick={handleStep0}>
              ENTER THE REALM
            </button>
          </div>
        </section>

        <section className={`reg-slide${slide === 1 ? ' on' : ''}`}>
          <h2>CHOOSE YOUR HOUR</h2>
          <p className="reg-sub compact">
            Showcase slots open from 10:00 AM to 10:00 PM
          </p>
          <div className="reg-panel">
            <div className="reg-slots">
              {TIME_SLOTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className={`reg-slot${slot === item.label ? ' sel' : ''}`}
                  style={{ animationDelay: `${item.delayMs}ms` }}
                  onClick={() => handleSelectSlot(item.label)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="reg-err">{err1}</div>
            <button
              className="reg-btn ghost"
              type="button"
              onClick={() => setSlide(0)}
            >
              BACK
            </button>
          </div>
        </section>

        <section className={`reg-slide${slide === 2 ? ' on' : ''}`}>
          <h2>YOUR PROJECT</h2>
          <div className="reg-panel">
            <label className="reg-f" htmlFor="reg-title">
              PROJECT TITLE
            </label>
            <input
              id="reg-title"
              ref={titleRef}
              type="text"
              placeholder="Name of your project"
              autoComplete="off"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <label className="reg-f" htmlFor="reg-git">
              GIT URL
            </label>
            <input
              id="reg-git"
              type="url"
              placeholder="https://github.com/you/project"
              autoComplete="off"
              value={git}
              onChange={(e) => setGit(e.target.value)}
            />
            <label className="reg-f" htmlFor="reg-mate">
              CHOOSE A TEAMMATE (OPTIONAL)
            </label>
            <input
              id="reg-mate"
              type="text"
              list="reg-members"
              placeholder="Pick a clan member or leave empty"
              autoComplete="off"
              value={mate}
              onChange={(e) => setMate(e.target.value)}
            />
            <datalist id="reg-members">
              {TEAM_MEMBERS.map((member) => (
                <option key={member} value={member} />
              ))}
            </datalist>
            <label className="reg-pledge" htmlFor="reg-join">
              <input
                type="checkbox"
                id="reg-join"
                checked={joined}
                onChange={(e) => setJoined(e.target.checked)}
              />
              <span className="reg-box">
                <svg viewBox="0 0 24 24">
                  <path d="M4 12.5l5 5L20 6.5" />
                </svg>
              </span>
              <span>I join the Belmonts Project Showcase</span>
            </label>
            <div className="reg-err">{err2}</div>
            <button
              className="reg-btn ghost"
              type="button"
              onClick={() => setSlide(1)}
            >
              BACK
            </button>
            <button
              className="reg-btn"
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
            >
              {submitting ? 'SEALING...' : 'SEAL MY PLACE'}
            </button>
          </div>
        </section>

        <section className={`reg-slide${slide === 3 ? ' on' : ''}`}>
          <div className="reg-seal">
            <svg viewBox="0 0 24 24">
              <path d="M4 12.5l5 5L20 6.5" />
            </svg>
          </div>
          <h2>YOU ARE ON THE ROLL</h2>
          <p className="reg-sub compact">Forged in honor · Bound by legacy</p>
          <div className="reg-panel">
            <div className="reg-sum">
              {summaryRows.map(([label, val]) => (
                <div key={label}>
                  <span>{label}</span>
                  <span>{val}</span>
                </div>
              ))}
            </div>
            {syncStatus.text && (
              <div
                className={`reg-sync-note${
                  syncStatus.tone ? ` ${syncStatus.tone}` : ''
                }`}
              >
                {syncStatus.text}
              </div>
            )}
            <button
              className="reg-btn ghost"
              type="button"
              onClick={openSheetModal}
            >
              VIEW EXCEL SHEET
            </button>
            <button className="reg-btn" type="button" onClick={handleReset}>
              BACK TO HOME
            </button>
          </div>
        </section>
      </div>

      <div className="reg-dots">
        {[0, 1, 2, 3].map((idx) => (
          <b key={idx} className={idx <= slide ? 'on' : ''} />
        ))}
      </div>

      {modalOpen && (
        <div
          className="reg-sheet-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reg-sheet-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="reg-panel reg-sheet-card">
            <div className="reg-sheet-head">
              <h3 id="reg-sheet-title">SHOWCASE REGISTRATIONS</h3>
              <div className="reg-sheet-actions">
                <a
                  className="reg-btn"
                  href={GOOGLE_SHEET_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  OPEN GOOGLE SHEET
                </a>
                <button
                  className="reg-btn"
                  type="button"
                  disabled={sheetLoading}
                  onClick={fetchAndShowSheet}
                >
                  {sheetLoading ? 'LOADING...' : 'REFRESH'}
                </button>
                <button
                  className="reg-btn"
                  type="button"
                  onClick={downloadExcelCsv}
                >
                  DOWNLOAD EXCEL (.CSV)
                </button>
                <button
                  className="reg-btn ghost"
                  type="button"
                  onClick={() => setModalOpen(false)}
                >
                  CLOSE
                </button>
              </div>
            </div>
            <div className="reg-sheet-meta">{sheetMeta}</div>
            <div className="reg-sheet-wrap">
              {sheetRows.length === 0 ? (
                <div className="reg-sheet-empty">
                  {sheetLoading
                    ? 'Fetching registrations...'
                    : 'No registrations recorded yet.'}
                </div>
              ) : (
                <table className="reg-sheet-tbl">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>TIME</th>
                      <th>NAME</th>
                      <th>CLAN</th>
                      <th>TIME SLOT</th>
                      <th>TEAMMATE</th>
                      <th>PROJECT</th>
                      <th>GIT URL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sheetRows.map((row, idx) => (
                      <tr key={`${row.timestamp}-${row.name}-${idx}`}>
                        <td>{idx + 1}</td>
                        <td>{row.timestamp || ''}</td>
                        <td>{row.name || ''}</td>
                        <td>{row.clan || ''}</td>
                        <td>{row.slot || ''}</td>
                        <td>{row.teammate || '—'}</td>
                        <td>{row.title || ''}</td>
                        <td>
                          {row.git && /^https?:\/\//i.test(row.git) ? (
                            <a
                              href={row.git}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {row.git}
                            </a>
                          ) : (
                            row.git || ''
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
