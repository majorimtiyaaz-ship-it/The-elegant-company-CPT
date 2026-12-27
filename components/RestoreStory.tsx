import React, { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { RestoreScene } from './restore/restoreScene';
import { track } from './BookCTA';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const ease = (t: number) => t * t * (3 - 2 * t);

// Scroll timeline: the wood holds, four boards are finished, the camera pulls back, the button holds.
const restoreAt = (p: number) => seg(p, 0.07, 0.6);
const pullAt = (p: number) => 0.1 * seg(p, 0.07, 0.6) + 0.9 * ease(seg(p, 0.57, 0.82));

const PORTRAIT_QUERY = '(max-aspect-ratio: 4/5)';

/** The visitor's scroll restores a worn oak table, board by board. */
export const RestoreStory: React.FC<{ onStart: () => void }> = ({ onStart }) => {
  const outerRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const outroRef = useRef<HTMLDivElement>(null);
  const [isStatic, setIsStatic] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [portrait, setPortrait] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(PORTRAIT_QUERY).matches
  );

  useEffect(() => {
    const mq = window.matchMedia(PORTRAIT_QUERY);
    const onChange = () => setPortrait(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (isStatic) return;
    const outer = outerRef.current;
    const sticky = stickyRef.current;
    const canvas = canvasRef.current;
    if (!outer || !sticky || !canvas) return;

    let scene: RestoreScene | null = null;
    let disposed = false;
    let loading = false;
    let visible = false;
    let cur = 0;
    let drawn = -1;

    const fail = () => {
      if (!disposed) setIsStatic(true);
    };

    const updateText = (p: number) => {
      const intro = 1 - seg(p, 0.12, 0.2);
      if (introRef.current) {
        introRef.current.style.opacity = String(intro);
        introRef.current.style.transform = `translate3d(0, ${(1 - intro) * -14}px, 0)`;
      }
      const outro = ease(seg(p, 0.76, 0.85));
      if (outroRef.current) {
        outroRef.current.style.opacity = String(outro);
        outroRef.current.style.transform = `translate3d(0, ${(1 - outro) * 18}px, 0)`;
        // Hidden from clicks and the keyboard until it can be seen
        outroRef.current.style.visibility = outro > 0.05 ? 'visible' : 'hidden';
      }
    };

    const st = ScrollTrigger.create({ trigger: outer, start: 'top top', end: 'bottom bottom' });
    cur = st.progress;
    updateText(cur);

    const tick = () => {
      if (!visible) return;
      const target = st.progress;
      cur += (target - cur) * 0.16;
      if (Math.abs(target - cur) < 0.0004) cur = target;
      if (cur === drawn) return;
      updateText(cur);
      if (scene) {
        scene.draw(restoreAt(cur), pullAt(cur));
        drawn = cur;
      }
    };

    const fit = () => {
      if (!scene) return;
      const r = sticky.getBoundingClientRect();
      scene.resize(Math.max(1, r.width), Math.max(1, r.height));
      scene.draw(restoreAt(cur), pullAt(cur));
    };

    // Photos and drawing code are only fetched as the section approaches
    const load = async () => {
      if (loading) return;
      loading = true;
      try {
        const mod = await import('./restore/restoreScene');
        if (disposed) return;
        const made = await mod.createRestoreScene(canvas, portrait ? mod.PORTRAIT : mod.LANDSCAPE);
        if (disposed) {
          made.dispose();
          return;
        }
        scene = made;
        fit();
        canvas.style.opacity = '1';
      } catch {
        fail();
      }
    };

    const near = new IntersectionObserver(([e]) => e.isIntersecting && load(), { rootMargin: '150% 0px' });
    const onScreen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    near.observe(outer);
    onScreen.observe(outer);
    const ro = new ResizeObserver(fit);
    ro.observe(sticky);
    canvas.addEventListener('webglcontextlost', fail);
    gsap.ticker.add(tick);

    return () => {
      disposed = true;
      gsap.ticker.remove(tick);
      canvas.removeEventListener('webglcontextlost', fail);
      st.kill();
      near.disconnect();
      onScreen.disconnect();
      ro.disconnect();
      scene?.dispose();
    };
  }, [isStatic, portrait]);

  const start = () => {
    track('restore', 'quote_click');
    onStart();
  };

  const closing = (
    <>
      <h2 className="font-serif text-3xl leading-tight text-white md:text-5xl">
        Good wood deserves a second life.
      </h2>
      <p className="mx-auto mt-3 max-w-md text-base text-white/80">
        Have a tired piece at home? Send us photos to get started.
      </p>
      <button
        type="button"
        onClick={start}
        className="mt-6 inline-flex min-h-[54px] w-full max-w-xs items-center justify-center rounded-sm bg-[#c5a059] px-8 text-xs font-bold uppercase tracking-[0.18em] text-[#1a1a1a] transition-colors duration-300 hover:bg-[#dcc08a] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0c0b] md:w-auto"
      >
        Restore my piece
      </button>
    </>
  );

  // Reduced motion or no WebGL: the same story as two still photos
  if (isStatic) {
    return (
      <section
        id="restore-story"
        aria-label="A worn oak table, before and after restoration"
        className="w-full bg-[#0d0c0b] px-6 py-20 text-center md:py-28"
      >
        <div className="mx-auto mb-10 grid max-w-5xl gap-4 md:grid-cols-2">
          {[
            ['/images/coffee-table-raw-800.webp', 'Before', 'Oak coffee table with a worn, patchy top'],
            ['/images/coffee-table-after-2-800.webp', 'After', 'Oak coffee table finished in black'],
          ].map(([src, label, alt]) => (
            <figure key={label}>
              <img src={src} alt={alt} loading="lazy" decoding="async" className="aspect-[4/3] w-full rounded-sm object-cover" />
              <figcaption className="mt-3 text-sm text-white/80">{label}</figcaption>
            </figure>
          ))}
        </div>
        {closing}
      </section>
    );
  }

  return (
    <section
      id="restore-story"
      ref={outerRef}
      aria-label="Restore a worn oak table as you scroll"
      className="relative h-[360vh] w-full bg-[#0d0c0b] md:h-[420vh]"
    >
      <div ref={stickyRef} className="sticky top-0 h-[100svh] w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          key={portrait ? 'portrait' : 'landscape'}
          role="img"
          aria-label="A worn oak table top turning into a finished black table"
          className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-500"
        />

        <div
          ref={introRef}
          className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/60 to-transparent px-6 pb-[max(6rem,env(safe-area-inset-bottom))] pt-40 md:px-16 md:pb-16"
        >
          <h2 className="font-serif text-5xl leading-none text-white md:text-8xl">Worn out?</h2>
          <p className="mt-4 max-w-sm text-lg text-white md:text-xl">Keep scrolling. You&rsquo;re about to restore it.</p>
        </div>

        <div
          ref={outroRef}
          className="absolute inset-x-0 bottom-0 px-6 pb-[max(6rem,env(safe-area-inset-bottom))] text-center md:pb-12"
          style={{ opacity: 0, visibility: 'hidden' }}
        >
          {closing}
        </div>
      </div>
    </section>
  );
};
