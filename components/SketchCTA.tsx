import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { WhatsAppIcon } from './WhatsAppIcon';
import { bookUrl, track } from './BookCTA';

/* Sits straight after the gallery. A pencil sketches a piece, then the sketch turns into
   finished timber. The visitor picks what gets drawn, and that pick answers question 1 of
   the enquiry form. Inline SVG and the GSAP already on the page: no images, no new library.
   Plays once per pick (no loop) and shows the finished piece under prefers-reduced-motion. */

type Service = 'kitchen' | 'custom' | 'restoration';
type Fill = { d: string; tone: string };
type Drawing = {
  tab: string;
  cta: string;
  alt: string;
  fills: Fill[];
  // One continuous line each: a dash offset restarts on every sub-path.
  strokes: string[];
  // Shown on the sketch only; the finished timber covers it.
  wear?: string[];
  dim?: { line: string; ticks: string[]; mm: number };
};

const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;

const WALNUT = '#6f4a30';
const WALNUT_LIGHT = '#85593a';
const WALNUT_DARK = '#4d3221';
const STONE = '#e6ddcd';
const SHADOW = '#2b2521';

const kitchenDoors = [box(72, 162, 58, 60), box(136, 162, 58, 60)];
const kitchenDrawers = [box(290, 162, 118, 16), box(290, 182, 118, 18), box(290, 204, 118, 18)];
const kitchenWall = [box(66, 44, 52, 62), box(122, 44, 52, 62), box(306, 44, 52, 62), box(362, 44, 52, 62)];

const DRAWINGS: Record<Service, Drawing> = {
  kitchen: {
    tab: 'A kitchen',
    cta: 'Start my kitchen',
    alt: 'Sketch of a fitted kitchen turning into finished walnut cabinets',
    fills: [
      { d: box(66, 156, 348, 72), tone: WALNUT_DARK },
      { d: box(74, 228, 332, 8), tone: SHADOW },
      ...kitchenDoors.map((d) => ({ d, tone: WALNUT })),
      ...kitchenDrawers.map((d) => ({ d, tone: WALNUT_LIGHT })),
      { d: box(200, 162, 84, 60), tone: SHADOW },
      { d: box(58, 146, 364, 10), tone: STONE },
      ...kitchenWall.map((d, i) => ({ d, tone: i % 2 ? WALNUT : WALNUT_LIGHT })),
      { d: 'M212 92L226 66H258L272 92Z', tone: STONE },
      { d: box(232, 44, 20, 22), tone: STONE },
    ],
    strokes: [
      'M30 236H450',
      box(58, 146, 364, 10),
      'M66 156V228H414V156',
      ...kitchenDoors,
      'M124 186V200',
      'M142 186V200',
      box(200, 162, 84, 60),
      box(210, 178, 64, 34),
      'M212 170H272',
      ...kitchenDrawers,
      'M338 170H360',
      'M338 191H360',
      'M338 213H360',
      ...kitchenWall,
      'M112 86V98',
      'M128 86V98',
      'M352 86V98',
      'M368 86V98',
      box(232, 44, 20, 22),
      'M212 92L226 66H258L272 92Z',
      'M118 146V126Q118 118 126 118T134 126',
    ],
    dim: { line: 'M58 22H422', ticks: ['M58 16V28', 'M422 16V28'], mm: 3600 },
  },
  custom: {
    tab: 'A custom piece',
    cta: 'Start my piece',
    alt: 'Sketch of a dining table and bench turning into finished walnut',
    fills: [
      { d: 'M96 108L112 236H124L122 108Z', tone: WALNUT_DARK },
      { d: 'M384 108L368 236H356L358 108Z', tone: WALNUT_DARK },
      { d: box(92, 94, 296, 14), tone: WALNUT_DARK },
      { d: box(60, 78, 360, 16), tone: WALNUT_LIGHT },
      { d: box(152, 188, 10, 48), tone: WALNUT_DARK },
      { d: box(318, 188, 10, 48), tone: WALNUT_DARK },
      { d: box(136, 176, 208, 12), tone: WALNUT },
      { d: 'M206 58Q210 78 240 78T274 58Z', tone: STONE },
    ],
    strokes: [
      'M30 236H450',
      box(60, 78, 360, 16),
      'M92 94V108H388V94',
      'M96 108L112 236H124L122 108',
      'M384 108L368 236H356L358 108',
      box(136, 176, 208, 12),
      'M152 188V236H162V188',
      'M318 188V236H328V188',
      'M206 58Q210 78 240 78T274 58Z',
      'M74 84Q150 80 214 86T330 84',
      'M346 87Q376 82 406 85',
    ],
    dim: { line: 'M60 30H420', ticks: ['M60 24V36', 'M420 24V36'], mm: 2400 },
  },
  restoration: {
    tab: 'A piece restored',
    cta: 'Restore my piece',
    alt: 'Sketch of a worn wooden chair turning into a restored one',
    fills: [
      { d: 'M178 62L186 158H196L190 62Z', tone: WALNUT_DARK },
      { d: 'M302 62L294 158H284L290 62Z', tone: WALNUT_DARK },
      ...[214, 236, 258].map((x) => ({ d: box(x, 60, 8, 98), tone: WALNUT })),
      { d: 'M170 46Q240 26 310 46V74Q240 54 170 74Z', tone: WALNUT_LIGHT },
      { d: 'M182 172L172 236H184L196 172Z', tone: WALNUT_DARK },
      { d: 'M298 172L308 236H296L284 172Z', tone: WALNUT_DARK },
      { d: 'M186 202H294V209H186Z', tone: WALNUT_DARK },
      { d: 'M176 156H304L316 172H164Z', tone: WALNUT_LIGHT },
    ],
    strokes: [
      'M30 236H450',
      'M170 46Q240 26 310 46V74Q240 54 170 74Z',
      'M180 72L187 156',
      'M191 69L196 156',
      ...[214, 222, 236, 244, 258, 266].map((x) => `M${x} 65V156`),
      'M289 69L284 156',
      'M300 72L293 156',
      'M176 156H304L316 172H164Z',
      'M182 172L172 236H184L196 172',
      'M298 172L308 236H296L284 172',
      'M189 202H291',
      'M188 209H292',
    ],
    wear: ['M204 40L212 50L207 58', 'M262 38L268 47', 'M226 160L240 164L236 171', 'M274 158L268 166', 'M176 214L183 220', 'M218 104L222 112', 'M240 120L244 126'],
  },
};

const ORDER: Service[] = ['kitchen', 'custom', 'restoration'];
const W = 480;
const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');

const Sketch: React.FC<{ service: Service; run: boolean }> = ({ service, run }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const { fills, strokes, wear, dim, alt } = DRAWINGS[service];

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; // markup is the finished state

    const lines: SVGPathElement[] = Array.from(svg.querySelectorAll<SVGPathElement>('[data-line]'));
    const pencil = svg.querySelector<SVGGElement>('[data-pencil]')!;
    const wipe = svg.querySelector<SVGRectElement>('[data-wipe]')!;
    const edge = svg.querySelector<SVGLineElement>('[data-edge]')!;
    const label = svg.querySelector<SVGTextElement>('[data-mm]');

    const lengths = lines.map((l) => l.getTotalLength());
    // Square root: long lines are drawn faster than short ones, the way a hand does it.
    const weights = lengths.map(Math.sqrt);
    const total = weights.reduce((a, b) => a + b, 0);

    lines.forEach((l, i) => {
      l.style.strokeDasharray = `${lengths[i]} ${lengths[i]}`;
      l.style.strokeDashoffset = String(lengths[i]);
      l.style.opacity = '0'; // round caps would otherwise show as dots before their turn
    });
    gsap.set(wipe, { attr: { width: 0 } });
    gsap.set([edge, pencil], { opacity: 0 });
    if (label) gsap.set(label, { opacity: 0 });
    if (!run) return;

    const pen = { at: 0 };
    let current = 0;
    let before = 0;
    const draw = () => {
      while (current < lines.length - 1 && pen.at >= before + weights[current]) {
        lines[current].style.opacity = '1';
        lines[current].style.strokeDashoffset = '0';
        before += weights[current];
        current += 1;
      }
      const t = Math.min(1, (pen.at - before) / weights[current]);
      lines[current].style.opacity = '1';
      lines[current].style.strokeDashoffset = String(lengths[current] * (1 - t));
      const tip = lines[current].getPointAtLength(lengths[current] * t);
      pencil.setAttribute('transform', `translate(${tip.x.toFixed(1)} ${tip.y.toFixed(1)})`);
    };

    const tl = gsap.timeline();
    tl.to(pencil, { opacity: 1, duration: 0.2 }, 0)
      .to(pen, { at: total, duration: 2.8, ease: 'sine.inOut', onUpdate: draw }, 0)
      .to(pencil, { opacity: 0, duration: 0.25 }, 2.8)
      .set(edge, { opacity: 1 }, 2.95)
      .to(wipe, { attr: { width: W }, duration: 1.1, ease: 'power2.inOut' }, 2.95)
      .to(edge, { attr: { x1: W, x2: W }, duration: 1.1, ease: 'power2.inOut' }, 2.95)
      .to(edge, { opacity: 0, duration: 0.2 }, 3.85);

    if (label && dim) {
      const n = { v: 0 };
      tl.to(label, { opacity: 1, duration: 0.2 }, 2.5).to(
        n,
        { v: dim.mm, duration: 0.9, ease: 'power2.out', onUpdate: () => { label.textContent = `${thousands(Math.round(n.v / 10) * 10)} mm`; } },
        2.5,
      );
    }

    return () => { tl.kill(); };
  }, [service, run]);

  return (
    <svg ref={svgRef} viewBox="0 0 480 250" role="img" aria-label={alt} className="block h-auto w-full overflow-visible">
      <defs>
        <clipPath id="sketch-wipe">
          <rect data-wipe="" x="0" y="0" width={W} height="250" />
        </clipPath>
      </defs>
      <g fill="none" stroke="#c5a059" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        {wear?.map((d) => <path key={d} data-line="" d={d} stroke="#f5efe3" strokeWidth="1.2" />)}
        <g clipPath="url(#sketch-wipe)" stroke="none">
          {fills.map((f, i) => <path key={i} d={f.d} fill={f.tone} />)}
        </g>
        {strokes.map((d, i) => <path key={i} data-line="" d={d} />)}
        {dim && [dim.line, ...dim.ticks].map((d) => <path key={d} data-line="" d={d} strokeWidth="1" />)}
        <line data-edge="" x1="0" x2="0" y1="10" y2="240" opacity="0" />
      </g>
      {dim && (
        <text data-mm="" x="240" y={dim.mm === 3600 ? 14 : 22} textAnchor="middle" fill="#d9bd85" fontSize="13" letterSpacing="1.5" className="font-sans">
          {thousands(dim.mm)} mm
        </text>
      )}
      <g data-pencil="" opacity="0">
        {/* Tip at 0,0; leaning to the right like a right-handed grip */}
        <g transform="rotate(35)">
          <path d="M0 0L-4.5 -13H4.5Z" fill="#ead9b8" />
          <path d="M0 0L-1.6 -4.6H1.6Z" fill="#1a1a1a" stroke="#ead9b8" strokeWidth="0.5" />
          <path d="M-4.5 -13H4.5V-58H-4.5Z" fill="#c5a059" />
          <path d="M-1.5 -13H1.5V-58H-1.5Z" fill="#dcc08a" />
          <path d="M-4.5 -58H4.5V-66H-4.5Z" fill="#f5efe3" />
        </g>
      </g>
    </svg>
  );
};

export const SketchCTA: React.FC<{ onStart: (service: Service) => void }> = ({ onStart }) => {
  const [service, setService] = useState<Service>('kitchen');
  const [run, setRun] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setRun(true);
        observer.disconnect();
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const pick = (s: Service) => {
    if (s === service) return;
    setService(s);
    setRun(true);
    track('sketch', `sketch_${s}`);
  };

  const start = () => {
    track('sketch', 'sketch_start');
    onStart(service);
  };

  return (
    <section id="sketch-cta" className="w-full bg-[#1a1a1a] px-6 py-16 text-center md:py-24">
      <div className="mx-auto max-w-2xl">
        <h2 className="text-balance text-3xl leading-tight text-white md:text-5xl">Like what you see? Let's build yours.</h2>
        <p className="mt-4 text-base text-white/70 md:text-lg">What should we draw for you?</p>

        <div role="group" aria-label="Choose what to draw" className="mt-6 grid grid-cols-3 border-b border-white/15">
          {ORDER.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={s === service}
              onClick={() => pick(s)}
              className={`-mb-px min-h-[52px] cursor-pointer border-b-2 px-1 text-sm transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c5a059] md:text-base ${
                s === service ? 'border-[#c5a059] text-white' : 'border-transparent text-white/65 hover:text-white'
              }`}
            >
              {DRAWINGS[s].tab}
            </button>
          ))}
        </div>

        <div ref={stageRef} className="mt-8 md:mt-10">
          <Sketch key={service} service={service} run={run} />
        </div>

        <button
          type="button"
          onClick={start}
          className="btn-sheen btn-sheen-gold mt-8 inline-flex min-h-[54px] w-full max-w-sm cursor-pointer items-center justify-center rounded-sm bg-white px-8 text-xs font-bold uppercase tracking-[0.2em] text-[#1a1a1a] transition-all duration-300 hover:bg-[#f5efe3] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c5a059] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1a1a1a] md:w-auto md:min-w-[300px]"
        >
          {DRAWINGS[service].cta}
        </button>
        <div>
          <a
            href={bookUrl('gallery')}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('gallery')}
            className="mt-3 inline-flex min-h-[44px] items-center justify-center gap-2 text-sm text-white/80 underline decoration-white/30 underline-offset-4 transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c5a059]"
          >
            <WhatsAppIcon className="h-5 w-5 shrink-0" />
            Or book on WhatsApp
          </a>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-white/60">
          R550 site visit (R700 in Stellenbosch and Paarl), deducted from your final price if you proceed. We reply within 24 hours.
        </p>
      </div>
    </section>
  );
};
