import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GOOGLE_SCRIPT_URL,
  MAX_PER_SLOT,
  STORAGE_KEY,
} from '../config/registerConfig';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import confirmPortrait from '../assets/intro/confirmed-portrait.jpg';
import './Register.css';

const SHOWCASE_DATES = ['December 19', 'December 20'];

const SHOWCASE_CLANS = [
  'THE BELMONTS',
  'LUMINA',
  'AURA 7F',
  'Shadastria Adepti',
];

const CONFIRM_QUOTE = '“I will see everyone at project showcase time.”';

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

const GENERIC_SAVE_ERROR =
  'Could not save registration. Check your connection and try again.';

function formatSupabaseError(err) {
  const msg = err && typeof err.message === 'string' ? err.message.trim() : '';
  if (!msg) return GENERIC_SAVE_ERROR;
  if (/git_url/i.test(msg)) {
    return 'Database still requires a Git URL. Re-run supabase-register.sql in Supabase SQL Editor, or enter a Git URL.';
  }
  if (/failed to fetch|networkerror|network request failed|load failed/i.test(msg)) {
    return GENERIC_SAVE_ERROR;
  }
  return msg;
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
  const [clan, setClan] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [title, setTitle] = useState('');
  const [git, setGit] = useState('');
  const [noGitRepo, setNoGitRepo] = useState(false);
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
  const [typedQuote, setTypedQuote] = useState('');

  const nameRef = useRef(null);
  const titleRef = useRef(null);
  const slotTimerRef = useRef(null);
  const introCanvasRef = useRef(null);
  const introFlashRef = useRef(null);
  const introTimersRef = useRef([]);
  const confirmCanvasRef = useRef(null);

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
    if (showIntro) {
      document.title = 'The Belmonts · Intro';
    } else if (slide === 3) {
      document.title = "You're registered — Project Showcase";
    } else {
      document.title = 'The Belmonts · Project Showcase';
    }
    return () => {
      document.title = prevTitle;
    };
  }, [showIntro, slide]);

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

  useEffect(() => {
    if (showIntro || slide !== 3) return undefined;

    const reduce =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let typeTimer = 0;
    let charIdx = 0;
    const startDelay = reduce ? 0 : 1100;

    typeTimer = setTimeout(function tick() {
      if (reduce) {
        setTypedQuote(CONFIRM_QUOTE);
        return;
      }
      charIdx += 1;
      setTypedQuote(CONFIRM_QUOTE.slice(0, charIdx));
      if (charIdx < CONFIRM_QUOTE.length) {
        typeTimer = setTimeout(tick, 45 + Math.random() * 50);
      }
    }, startDelay);

    let rafId = 0;
    const canvas = confirmCanvasRef.current;
    const ctx = !reduce && canvas ? canvas.getContext('2d') : null;
    let width = 0;
    let height = 0;

    const resize = () => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.width = Math.max(1, rect.width * dpr);
      height = canvas.height = Math.max(1, rect.height * dpr);
    };

    if (canvas && ctx) {
      resize();
      window.addEventListener('resize', resize);
      const makeEmber = (init) => ({
        x: Math.random() * width,
        y: init ? Math.random() * height : height + 10,
        r: (Math.random() * 2 + 0.8) * (width / 500),
        vy: -(Math.random() * 0.7 + 0.25) * (height / 700),
        vx: (Math.random() - 0.5) * 0.3,
        p: Math.random() * 6.28,
        a: Math.random() * 0.6 + 0.3,
      });
      const particles = Array.from({ length: 45 }, () => makeEmber(true));
      const loop = () => {
        ctx.clearRect(0, 0, width, height);
        for (let k = 0; k < particles.length; k += 1) {
          const p = particles[k];
          p.y += p.vy;
          p.p += 0.03;
          p.x += p.vx + Math.sin(p.p) * 0.4;
          if (p.y < -10) {
            particles[k] = makeEmber(false);
            continue;
          }
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
          grad.addColorStop(0, `rgba(255,90,70,${p.a})`);
          grad.addColorStop(1, 'rgba(255,30,30,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
          ctx.fill();
        }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      if (typeTimer) clearTimeout(typeTimer);
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [showIntro, slide]);

  const handleEnterFromIntro = () => {
    introTimersRef.current.forEach(clearTimeout);
    introTimersRef.current = [];
    setShowIntro(false);
  };

  const handleStep0 = () => {
    if (!name.trim() || !clan.trim()) {
      setErr0('Enter your name and select your clan to proceed.');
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
    const cleanGit = noGitRepo ? '' : git.trim();

    if (!selectedDate || !selectedTime) {
      setErr2('Pick a date and time slot first.');
      return;
    }
    if (!cleanTitle) {
      setErr2('Add your project title.');
      return;
    }
    if (cleanGit && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(cleanGit)) {
      setErr2('Enter a valid Git URL starting with https://, or check "No GitHub repo yet".');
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
        finishConfirmation(entry);
      } catch (err) {
        console.error('Supabase registration failed:', err);
        setErr2(formatSupabaseError(err));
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
      finishConfirmation(entry);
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
      finishConfirmation(entry);
    } catch (err) {
      console.error('Google Sheet sync failed:', err);
      setErr2('Could not save to Google Sheet. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  function finishConfirmation(confirmedEntry) {
    setSubmittedEntry(confirmedEntry);
    setTypedQuote('');
    setSlide(3);
  }

  const handleReset = () => {
    setName('');
    setClan('');
    setSelectedDate('');
    setSelectedTime('');
    setTitle('');
    setGit('');
    setNoGitRepo(false);
    setMate('');
    setJoined(false);
    setErr1('');
    setErr2('');
    setSubmittedEntry(null);
    setTypedQuote('');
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
        ...(submittedEntry.git ? [['GIT URL', submittedEntry.git]] : []),
      ]
    : [];

  return (
    <div className="register-page">
      {showIntro && (
        <div className="reg-intro">
          <div className="intro-fog" />
          <canvas ref={introCanvasRef} />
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
            <select
              id="reg-clan"
              className={!clan ? 'placeholder' : ''}
              value={clan}
              onChange={(e) => {
                setClan(e.target.value);
                if (err0) setErr0('');
              }}
            >
              <option value="" disabled>
                Select your clan
              </option>
              {SHOWCASE_CLANS.map((clanOption) => (
                <option key={clanOption} value={clanOption}>
                  {clanOption}
                </option>
              ))}
            </select>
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
              GIT URL (OPTIONAL)
            </label>
            <input
              id="reg-git"
              type="url"
              placeholder="https://github.com/you/project"
              autoComplete="off"
              disabled={noGitRepo}
              value={git}
              onChange={(e) => setGit(e.target.value)}
            />
            <label className="reg-pledge compact" htmlFor="reg-no-git">
              <input
                type="checkbox"
                id="reg-no-git"
                checked={noGitRepo}
                onChange={(e) => {
                  setNoGitRepo(e.target.checked);
                  if (err2) setErr2('');
                }}
              />
              <span className="reg-box">
                <svg viewBox="0 0 24 24">
                  <path d="M4 12.5l5 5L20 6.5" />
                </svg>
              </span>
              <span>No GitHub repo yet</span>
            </label>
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
      </div>

      {!showIntro && slide === 3 && (
        <main className="reg-confirm">
          <div
            className="reg-confirm-bat"
            style={{ top: '12%', '--dy': '-80px', animationDuration: '11s' }}
          />
          <div
            className="reg-confirm-bat"
            style={{
              top: '30%',
              '--dy': '60px',
              animationDuration: '15s',
              animationDelay: '3s',
            }}
          />
          <div
            className="reg-confirm-bat"
            style={{
              top: '55%',
              '--dy': '-120px',
              animationDuration: '13s',
              animationDelay: '7s',
            }}
          />
          <div className="reg-confirm-wrap">
            <div className="reg-confirm-portrait">
              <img
                src={confirmPortrait}
                alt="A white-haired vampire woman in a crimson gown, smiling in front of a red stained-glass window"
              />
              <div className="reg-confirm-glow" />
              <i className="reg-confirm-eye a" />
              <i className="reg-confirm-eye b" />
              <i className="reg-confirm-drip" />
              <canvas className="reg-confirm-fx" ref={confirmCanvasRef} />
              <div className="reg-confirm-vig" />
            </div>
            <section className="reg-confirm-bubble" aria-live="polite">
              <p className="reg-confirm-status">
                <i />
                Registration confirmed
              </p>
              <h1>You&apos;re in. Welcome.</h1>
              <p className="reg-confirm-say">
                <span>{typedQuote}</span>
                <span className="reg-confirm-cursor" />
              </p>
              {summaryRows.length > 0 && (
                <div className="reg-confirm-sum">
                  {summaryRows.map(([label, val]) => (
                    <div key={label}>
                      <span>{label}</span>
                      <span>{val}</span>
                    </div>
                  ))}
                </div>
              )}
              <p className="reg-confirm-meta">
                Your spot is saved. Keep an eye on your inbox for the schedule.
              </p>
              <button
                className="reg-confirm-cta"
                type="button"
                onClick={handleReset}
              >
                Back to home
              </button>
            </section>
          </div>
        </main>
      )}

      <div className="reg-dots">
        {[0, 1, 2, 3].map((idx) => (
          <b key={idx} className={idx <= slide ? 'on' : ''} />
        ))}
      </div>
    </div>
  );
}
