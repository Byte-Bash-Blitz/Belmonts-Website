import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GOOGLE_SCRIPT_URL,
  MAX_PER_SLOT,
  STORAGE_KEY,
} from '../config/registerConfig';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import './Register.css';

const SHOWCASE_DATES = ['December 19', 'December 20'];

const TIME_SLOTS = [
  '7:00 PM – 7:30 PM',
  '7:30 PM – 8:00 PM',
  '8:00 PM – 8:30 PM',
  '8:30 PM – 9:00 PM',
  '9:00 PM – 9:30 PM',
  '9:30 PM – 10:00 PM',
];

const INTRO_PANELS = [
  { roman: 'I', label: 'THE VANGUARD' },
  { roman: 'II', label: 'THE HUNTER' },
  { roman: 'III', label: 'THE SHADOW' },
];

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

function isRemoteConfigured() {
  return Boolean((isSupabaseConfigured && supabase) || isSheetConfigured());
}

function normalizeCounts(rawCounts) {
  const counts = {};
  if (Array.isArray(rawCounts)) {
    rawCounts.forEach((row) => {
      if (row && row.slot) {
        counts[row.slot] = Number(row.booked_count) || 0;
      }
    });
    return counts;
  }
  if (rawCounts && typeof rawCounts === 'object') {
    Object.keys(rawCounts).forEach((key) => {
      counts[key] = Number(rawCounts[key]) || 0;
    });
  }
  return counts;
}

function loadLocalSlotCounts() {
  const counts = {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return counts;
    parsed.forEach((row) => {
      const key =
        (row && row.slot) ||
        (row && row.date && row.timeSlot ? `${row.date} · ${row.timeSlot}` : '');
      if (key) {
        counts[key] = (counts[key] || 0) + 1;
      }
    });
  } catch {
    // ignore storage quota/private mode errors
  }
  return counts;
}

function saveLocalRow(entry) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const rows = Array.isArray(parsed) ? parsed : [];
    rows.push(entry);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
  } catch {
    // ignore storage quota/private mode errors
  }
}

export default function Register() {
  const [showIntro, setShowIntro] = useState(true);
  const [introTagOn, setIntroTagOn] = useState(false);
  const [introPanelsOn, setIntroPanelsOn] = useState([false, false, false]);
  const [introFinal, setIntroFinal] = useState(false);

  const [slide, setSlide] = useState(0);
  const [name, setName] = useState('');
  const [clan, setClan] = useState('The Belmonts');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [title, setTitle] = useState('');
  const [git, setGit] = useState('');
  const [mate, setMate] = useState('');
  const [joined, setJoined] = useState(false);

  const [slotCounts, setSlotCounts] = useState(() =>
    isRemoteConfigured() ? {} : loadLocalSlotCounts()
  );
  const [slotLimit, setSlotLimit] = useState(MAX_PER_SLOT);

  const [err0, setErr0] = useState('');
  const [err1, setErr1] = useState('');
  const [err2, setErr2] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedEntry, setSubmittedEntry] = useState(null);

  const nameRef = useRef(null);
  const titleRef = useRef(null);
  const slotTimerRef = useRef(null);
  const introCanvasRef = useRef(null);
  const introFlashRef = useRef(null);
  const introTimersRef = useRef([]);

  const fetchRemoteCounts = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.rpc('get_showcase_slot_counts');
        if (!error && Array.isArray(data)) {
          setSlotCounts(normalizeCounts(data));
        }
      } catch {
        // keep existing counts if network request fails
      }
      return;
    }

    if (!isSheetConfigured()) return;
    try {
      const res = await fetch(GOOGLE_SCRIPT_URL.trim(), {
        method: 'GET',
        redirect: 'follow',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.ok && data.counts && typeof data.counts === 'object') {
        setSlotCounts(normalizeCounts(data.counts));
        if (typeof data.limit === 'number' && data.limit > 0) {
          setSlotLimit(data.limit);
        }
      }
    } catch {
      // keep existing counts if network request fails
    }
  }, []);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = showIntro
      ? 'The Belmonts · Intro'
      : 'The Belmonts · Project Showcase';
    return () => {
      document.title = prevTitle;
    };
  }, [showIntro]);

  useEffect(() => {
    if (!showIntro) return undefined;

    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));

    at(600, () => setIntroTagOn(true));
    INTRO_PANELS.forEach((_, i) => {
      at(1800 + i * 1900, () => {
        setIntroPanelsOn((prev) => prev.map((v, idx) => (idx === i ? true : v)));
        if (introFlashRef.current) {
          introFlashRef.current.classList.remove('go');
          void introFlashRef.current.offsetWidth;
          introFlashRef.current.classList.add('go');
        }
      });
    });
    at(1800 + 3 * 1900 + 900, () => {
      setIntroFinal(true);
      setIntroTagOn(false);
    });
    introTimersRef.current = timers;

    const canvas = introCanvasRef.current;
    const ctx = canvas ? canvas.getContext('2d') : null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;

    const onResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    if (canvas && ctx) {
      onResize();
      window.addEventListener('resize', onResize);
      const particles = Array.from({ length: 70 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2 + 0.5,
        v: Math.random() * 0.6 + 0.2,
        d: Math.random() * 6,
      }));
      const loop = (t) => {
        ctx.clearRect(0, 0, width, height);
        particles.forEach((p) => {
          p.y -= p.v;
          p.x += Math.sin(t / 900 + p.d) * 0.4;
          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          ctx.beginPath();
          ctx.fillStyle = `rgba(224,170,90,${0.25 + 0.35 * Math.sin(t / 500 + p.d)})`;
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        });
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      timers.forEach(clearTimeout);
      introTimersRef.current = [];
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [showIntro]);

  useEffect(() => {
    return () => {
      if (slotTimerRef.current) {
        clearTimeout(slotTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (isSupabaseConfigured && supabase) {
      supabase
        .rpc('get_showcase_slot_counts')
        .then(({ data, error }) => {
          if (!active || error || !Array.isArray(data)) return;
          setSlotCounts(normalizeCounts(data));
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }

    if (!isSheetConfigured()) return undefined;
    fetch(GOOGLE_SCRIPT_URL.trim(), { method: 'GET', redirect: 'follow' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !data.ok || !data.counts) return;
        setSlotCounts(normalizeCounts(data.counts));
        if (typeof data.limit === 'number' && data.limit > 0) {
          setSlotLimit(data.limit);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (showIntro || (slide !== 0 && slide !== 2)) return undefined;
    const timer = setTimeout(() => {
      const target = slide === 0 ? nameRef.current : titleRef.current;
      if (target) target.focus();
    }, 350);
    return () => clearTimeout(timer);
  }, [showIntro, slide]);

  const handleSkipIntro = () => {
    introTimersRef.current.forEach(clearTimeout);
    introTimersRef.current = [];
    setIntroPanelsOn([true, true, true]);
    setIntroFinal(true);
    setIntroTagOn(false);
  };

  const handleEnterFromIntro = () => {
    introTimersRef.current.forEach(clearTimeout);
    introTimersRef.current = [];
    setShowIntro(false);
  };

  const handleStep0 = () => {
    if (!name.trim() || !clan.trim()) {
      setErr0('Enter your name and clan to proceed.');
      return;
    }
    setErr0('');
    if (isRemoteConfigured()) {
      fetchRemoteCounts();
    } else {
      setSlotCounts(loadLocalSlotCounts());
    }
    setSlide(1);
  };

  const handleSelectDate = (date) => {
    const dateFull = TIME_SLOTS.every(
      (timeSlot) => (slotCounts[`${date} · ${timeSlot}`] || 0) >= slotLimit
    );
    if (dateFull) return;
    setSelectedDate(date);
    if (selectedDate !== date) {
      setSelectedTime('');
    }
    setErr1('');
  };

  const handleSelectSlot = (timeSlot) => {
    if (!selectedDate) {
      setErr1('Choose a date (December 19 or December 20) first.');
      return;
    }
    const key = `${selectedDate} · ${timeSlot}`;
    if ((slotCounts[key] || 0) >= slotLimit) {
      setErr1(`This slot is full (${slotLimit}/${slotLimit}). Please pick another slot.`);
      return;
    }
    setSelectedTime(timeSlot);
    setErr1('');
    if (slotTimerRef.current) clearTimeout(slotTimerRef.current);
    slotTimerRef.current = setTimeout(() => {
      setSlide(2);
    }, 450);
  };

  const handleSubmit = async () => {
    const cleanTitle = title.trim();
    const cleanGit = git.trim();

    if (!selectedDate || !selectedTime) {
      setErr2('Pick a date and time slot first.');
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

    const slotKey = `${selectedDate} · ${selectedTime}`;
    const entry = {
      timestamp: formatLocalTime(new Date()),
      name: name.trim(),
      clan: clan.trim(),
      date: selectedDate,
      timeSlot: selectedTime,
      slot: slotKey,
      teammate: mate.trim(),
      title: cleanTitle,
      git: cleanGit,
      joined: 'Yes',
    };

    if (isSupabaseConfigured && supabase) {
      setSubmitting(true);
      try {
        const { data, error } = await supabase.rpc('register_showcase_slot', {
          p_name: entry.name,
          p_clan: entry.clan,
          p_event_date: entry.date,
          p_time_slot: entry.timeSlot,
          p_teammate: entry.teammate,
          p_project_title: entry.title,
          p_git_url: entry.git,
        });
        if (error) {
          throw new Error(error.message || 'Supabase registration failed');
        }
        if (data && data.full) {
          if (data.counts) {
            setSlotCounts(normalizeCounts(data.counts));
          } else {
            fetchRemoteCounts();
          }
          setSelectedTime('');
          setErr1(`That slot is full (${slotLimit}/${slotLimit}). Please pick another slot.`);
          setSlide(1);
          return;
        }
        if (!data || !data.ok) {
          throw new Error((data && data.error) || 'Registration failed');
        }
        if (data.counts) {
          setSlotCounts(normalizeCounts(data.counts));
        }
        if (isSheetConfigured()) {
          fetch(GOOGLE_SCRIPT_URL.trim(), {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(entry),
            redirect: 'follow',
          }).catch(() => {});
        }
        saveLocalRow(entry);
        setSubmittedEntry(entry);
        setSlide(3);
      } catch (err) {
        console.error('Supabase registration failed:', err);
        setErr2('Could not save registration. Check your connection and try again.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!isSheetConfigured()) {
      const localCounts = loadLocalSlotCounts();
      if ((localCounts[slotKey] || 0) >= slotLimit) {
        setSlotCounts(localCounts);
        setSelectedTime('');
        setErr1(`That slot is full (${slotLimit}/${slotLimit}). Please pick another slot.`);
        setSlide(1);
        return;
      }
      saveLocalRow(entry);
      setSlotCounts(loadLocalSlotCounts());
      setSubmittedEntry(entry);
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
      if (data && data.full) {
        if (data.counts && typeof data.counts === 'object') {
          setSlotCounts(normalizeCounts(data.counts));
        } else {
          fetchRemoteCounts();
        }
        setSelectedTime('');
        setErr1(`That slot is full (${slotLimit}/${slotLimit}). Please pick another slot.`);
        setSlide(1);
        return;
      }
      if (!data || !data.ok) {
        throw new Error((data && data.error) || 'Sheet update failed');
      }
      if (data.timestamp) {
        entry.timestamp = data.timestamp;
      }
      if (data.counts && typeof data.counts === 'object') {
        setSlotCounts(normalizeCounts(data.counts));
      }
      saveLocalRow(entry);
      setSubmittedEntry(entry);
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
    setSelectedDate('');
    setSelectedTime('');
    setTitle('');
    setGit('');
    setMate('');
    setJoined(false);
    setErr1('');
    setErr2('');
    setSubmittedEntry(null);
    if (isRemoteConfigured()) {
      fetchRemoteCounts();
    } else {
      setSlotCounts(loadLocalSlotCounts());
    }
    setSlide(0);
  };

  const summaryRows = submittedEntry
    ? [
        ['NAME', submittedEntry.name],
        ['CLAN', submittedEntry.clan],
        ['DATE', submittedEntry.date],
        ['TIME SLOT', submittedEntry.timeSlot],
        ...(submittedEntry.teammate
          ? [['TEAMMATE', submittedEntry.teammate]]
          : []),
        ['PROJECT', submittedEntry.title],
        ['GIT URL', submittedEntry.git],
      ]
    : [];

  return (
    <div className="register-page">
      {showIntro && (
        <div className="reg-intro">
          <div className="intro-fog" />
          <canvas ref={introCanvasRef} />
          {!introFinal && (
            <button
              className="intro-skip"
              type="button"
              onClick={handleSkipIntro}
            >
              SKIP ▸
            </button>
          )}
          <div className={`intro-tag${introTagOn ? ' on' : ''}`}>
            THREE BLOODLINES · ONE LEGACY
          </div>
          <div className={`intro-stage${introFinal ? ' final' : ''}`}>
            {INTRO_PANELS.map((panel, idx) => (
              <div
                key={panel.roman}
                className={`intro-panel${introPanelsOn[idx] ? ' on' : ''}`}
              >
                <div className="intro-cap">
                  <b>{panel.roman}</b>
                  {panel.label}
                </div>
              </div>
            ))}
          </div>
          <div className="intro-flash" ref={introFlashRef} />
          <div className="intro-vig" />
          <div className={`intro-title${introFinal ? ' on' : ''}`}>
            <h1>
              THE
              <br />
              BELMONTS
            </h1>
            <p>PROJECT SHOWCASE</p>
            <button
              className="intro-btn"
              type="button"
              onClick={handleEnterFromIntro}
            >
              ENTER THE REALM
            </button>
          </div>
        </div>
      )}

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
            December 19 &amp; December 20 · 7:00 PM to 10:00 PM
          </p>
          <div className="reg-panel">
            <div className="reg-group-label">SELECT DATE</div>
            <div className="reg-dates">
              {SHOWCASE_DATES.map((date) => {
                const isDateFull = TIME_SLOTS.every(
                  (t) => (slotCounts[`${date} · ${t}`] || 0) >= slotLimit
                );
                return (
                  <button
                    key={date}
                    type="button"
                    disabled={isDateFull}
                    className={`reg-date-btn${
                      selectedDate === date ? ' sel' : ''
                    }${isDateFull ? ' full' : ''}`}
                    onClick={() => handleSelectDate(date)}
                  >
                    {date}
                  </button>
                );
              })}
            </div>
            <div className="reg-group-label">SELECT 30-MINUTE SLOT</div>
            <div className="reg-slots">
              {TIME_SLOTS.map((timeSlot, idx) => {
                const key = selectedDate ? `${selectedDate} · ${timeSlot}` : '';
                const used = key ? slotCounts[key] || 0 : 0;
                const isFull = Boolean(selectedDate && used >= slotLimit);
                const remaining = Math.max(0, slotLimit - used);
                return (
                  <button
                    key={timeSlot}
                    type="button"
                    disabled={isFull}
                    className={`reg-slot${
                      selectedTime === timeSlot ? ' sel' : ''
                    }${isFull ? ' full' : ''}`}
                    style={{ animationDelay: `${idx * 70}ms` }}
                    onClick={() => handleSelectSlot(timeSlot)}
                  >
                    <span className="reg-slot-time">{timeSlot}</span>
                    {selectedDate && (
                      <span className="reg-slot-meta">
                        {isFull ? 'FULL' : `${remaining} left`}
                      </span>
                    )}
                  </button>
                );
              })}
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
              placeholder="Enter teammate name or leave empty"
              autoComplete="off"
              value={mate}
              onChange={(e) => setMate(e.target.value)}
            />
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
              onClick={() => {
                if (isRemoteConfigured()) {
                  fetchRemoteCounts();
                } else {
                  setSlotCounts(loadLocalSlotCounts());
                }
                setSlide(1);
              }}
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
    </div>
  );
}
