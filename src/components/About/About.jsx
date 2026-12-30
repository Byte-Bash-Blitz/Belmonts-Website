import { useRef, useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import introBg from '../../assets/introduction/Intro_bg.webp';
import introFg from '../../assets/introduction/Intro_fg.webp';
import './About.css';

gsap.registerPlugin(ScrollTrigger);

export default function About() {
  const sectionRef = useRef(null);
  const bgRef = useRef(null);
  const fgRef = useRef(null);
  const atmosphereRef = useRef(null);
  const titleRef = useRef(null);
  const scrollWrapRef = useRef(null);
  const paperMaskRef = useRef(null);
  const bottomRollerRef = useRef(null);
  const beat1Ref = useRef(null);
  const divider1Ref = useRef(null);
  const beat2Ref = useRef(null);
  const divider2Ref = useRef(null);
  const creedRef = useRef(null);

  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        // Initial cinematic state (Scene 1: Castle Entrance)
        gsap.set(bgRef.current, { scale: 1, yPercent: 0 });
        gsap.set(fgRef.current, { scale: 1, yPercent: 0, opacity: 1 });
        gsap.set(atmosphereRef.current, { opacity: 0.36 });
        gsap.set(titleRef.current, { opacity: 1, y: 0, scale: 1 });
        gsap.set(scrollWrapRef.current, { opacity: 0, y: 36, scale: 0.96, rotateX: 8 });
        gsap.set(paperMaskRef.current, { clipPath: 'inset(0% 0% 100% 0%)' });
        gsap.set(bottomRollerRef.current, { top: '0%' });
        gsap.set([beat1Ref.current, divider1Ref.current, beat2Ref.current, divider2Ref.current, creedRef.current], {
          opacity: 0,
          y: 12,
        });

        // Short, controlled scroll range (~1.25 viewports) — never traps the visitor
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: '+=125%',
            pin: true,
            scrub: 0.45,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        // Stage 2: Smooth corridor zoom & foreground arch parallax
        tl.to(
          bgRef.current,
          {
            scale: 1.24,
            yPercent: -2,
            duration: 1.15,
            ease: 'power1.inOut',
          },
          0
        )
          .to(
            fgRef.current,
            {
              scale: 1.68,
              yPercent: 3.5,
              opacity: 0.16,
              duration: 1.05,
              ease: 'power1.in',
            },
            0
          )
          .to(
            titleRef.current,
            {
              opacity: 0,
              y: -38,
              scale: 1.05,
              duration: 0.55,
              ease: 'power2.in',
            },
            0.08
          )
          .to(
            atmosphereRef.current,
            {
              opacity: 0.72,
              duration: 0.7,
              ease: 'power1.inOut',
            },
            0.35
          );

        // Parchment scroll enters & physically unfurls downward
        tl.to(
          scrollWrapRef.current,
          {
            opacity: 1,
            y: 0,
            scale: 1,
            rotateX: 0,
            duration: 0.45,
            ease: 'power2.out',
          },
          0.5
        )
          .to(
            paperMaskRef.current,
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 1.15,
              ease: 'power2.out',
            },
            0.7
          )
          .to(
            bottomRollerRef.current,
            {
              top: '100%',
              duration: 1.15,
              ease: 'power2.out',
            },
            0.7
          )
          // Progressive text reveal synchronized with the unfolding paper
          .to(
            beat1Ref.current,
            {
              opacity: 1,
              y: 0,
              duration: 0.4,
              ease: 'power2.out',
            },
            0.9
          )
          .to(
            divider1Ref.current,
            {
              opacity: 0.9,
              y: 0,
              duration: 0.25,
              ease: 'power2.out',
            },
            1.15
          )
          .to(
            beat2Ref.current,
            {
              opacity: 1,
              y: 0,
              duration: 0.4,
              ease: 'power2.out',
            },
            1.25
          )
          .to(
            divider2Ref.current,
            {
              opacity: 0.9,
              y: 0,
              duration: 0.25,
              ease: 'power2.out',
            },
            1.48
          )
          .to(
            creedRef.current,
            {
              opacity: 1,
              y: 0,
              duration: 0.42,
              ease: 'power2.out',
            },
            1.56
          )
          // Brief reading hold before unpinning to Members
          .to({}, { duration: 0.35 });

        const st = tl.scrollTrigger;
        let skipScrub = false;

        // Keep completed state visible while arriving via direct Navbar click
        const releaseSkipScrub = () => {
          skipScrub = false;
        };

        const handleDirectNavigate = (event) => {
          const { href } = event.detail || {};
          if (!href || !st) return;

          if (href === '#about') {
            event.preventDefault();
            skipScrub = true;
            // Render the exact completed chronicle state immediately
            tl.progress(1, true);
            const completedY = Math.round(st.start + (st.end - st.start) * 0.92);
            window.scrollTo({ top: completedY, behavior: 'auto' });
            st.update();
            // Enforce completed frame once after scroll settles
            window.requestAnimationFrame(() => {
              if (skipScrub) tl.progress(1, true);
            });
            return;
          }

          // When jumping to another section (e.g. Members), keep Introduction static — never force it to play
          if (href === '#hero') {
            skipScrub = false;
            tl.progress(0, true);
            return;
          }

          // Jumping past Introduction to Members / Gatherings / History Map / Archives
          skipScrub = true;
          tl.progress(1, true);
          window.setTimeout(() => {
            skipScrub = false;
          }, 250);
        };

        window.addEventListener('belmonts:navigate', handleDirectNavigate);
        window.addEventListener('wheel', releaseSkipScrub, { passive: true });
        window.addEventListener('touchmove', releaseSkipScrub, { passive: true });
        window.addEventListener('keydown', releaseSkipScrub, { passive: true });

        return () => {
          window.removeEventListener('belmonts:navigate', handleDirectNavigate);
          window.removeEventListener('wheel', releaseSkipScrub);
          window.removeEventListener('touchmove', releaseSkipScrub);
          window.removeEventListener('keydown', releaseSkipScrub);
        };
      }, sectionRef);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  return (
    <section id="about" className="about-scene" ref={sectionRef}>
      {/* Layer 1: Gothic castle corridor background */}
      <img
        ref={bgRef}
        src={introBg}
        alt=""
        aria-hidden="true"
        draggable={false}
        loading="lazy"
        className="intro-layer intro-bg"
      />

      {/* Layer 2: Transparent foreground architectural arch & pillars */}
      <img
        ref={fgRef}
        src={introFg}
        alt=""
        aria-hidden="true"
        draggable={false}
        loading="lazy"
        className="intro-layer intro-fg"
      />

      {/* Layer 3: Subtle atmospheric depth vignette */}
      <div className="intro-atmosphere" ref={atmosphereRef} aria-hidden="true" />

      {/* Extended top charcoal blend matching Hero bottom (zero blur, sharp architecture) */}
      <div className="intro-top-blend" aria-hidden="true" />

      {/* Scene 1: Clean entrance heading inside the archway */}
      <div className="intro-entrance" ref={titleRef}>
        <div className="intro-eyebrow-rule" aria-hidden="true">
          <span />
          <span className="intro-eyebrow-diamond">◈</span>
          <span />
        </div>
        <h2 className="intro-heading">The Kingdom of Belmonts</h2>
        <p className="intro-scroll-cue" aria-hidden="true">
          Scroll to Enter
        </p>
      </div>

      {/* Scene 3: Unfurling Royal Chronicle Parchment */}
      <div className="chronicle-stage">
        <div className="chronicle-scroll" ref={scrollWrapRef}>
          {/* Top gilded wooden roller */}
          <div className="scroll-roller scroll-roller-top" aria-hidden="true">
            <span className="roller-finial roller-finial-left" />
            <span className="roller-rod" />
            <span className="roller-finial roller-finial-right" />
            <div className="chronicle-wax-seal">
              <span>⚔</span>
            </div>
          </div>

          {/* Paper body region that unrolls cleanly without distorting text */}
          <div className="scroll-paper-area">
            <div className="scroll-paper-mask" ref={paperMaskRef}>
              <div className="scroll-parchment">
                <div className="parchment-border" aria-hidden="true">
                  <span className="corner-mark corner-tl" />
                  <span className="corner-mark corner-tr" />
                  <span className="corner-mark corner-bl" />
                  <span className="corner-mark corner-br" />
                </div>

                <div className="chronicle-body">
                  <h3 className="chronicle-title">The Kingdom of Belmonts</h3>

                  <div className="chronicle-beat" ref={beat1Ref}>
                    <p className="chronicle-paragraph">
                      Where we explore, gain and impart knowledge to build things, trying to make a change in how the world operates. Like a wave that comes crashing to change everything into better things.
                    </p>
                    <p className="chronicle-paragraph">
                      Something outside today's system, reminiscent of the 15th or 16th centuries. A group of people who will question everything and finding the answers to their inquiries—a crusade for wisdom.
                    </p>
                  </div>

                  <div className="chronicle-divider" ref={divider1Ref} aria-hidden="true">
                    ⚜
                  </div>

                  <div className="chronicle-beat" ref={beat2Ref}>
                    <p className="chronicle-paragraph">
                      Through centuries of conquest and alliance, our banners have flown across countless battlefields.
                    </p>
                    <p className="chronicle-paragraph">
                      Our aim is to foster an environment where creativity and technology intertwine, leading to groundbreaking innovations that can reshape our world.
                    </p>
                  </div>

                  <div className="chronicle-divider" ref={divider2Ref} aria-hidden="true">
                    ⚜
                  </div>

                  <div className="chronicle-creed" ref={creedRef}>
                    <p className="chronicle-quote">"Ad Montem Sapientiae"</p>
                    <p className="chronicle-attribution">— The Belmont Creed</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom roller bar tracks the leading unfurl edge */}
            <div className="scroll-roller scroll-roller-bottom" ref={bottomRollerRef} aria-hidden="true">
              <span className="roller-curl-shadow" />
              <span className="roller-paper-roll" />
              <span className="roller-finial roller-finial-left" />
              <span className="roller-rod" />
              <span className="roller-finial roller-finial-right" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
