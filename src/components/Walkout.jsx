import { useEffect, useRef, useState } from 'react';
import { ZimFlag } from './Card';
import crest from '../assets/arsenal-crest.svg';
import { form, modules, overall, profile } from '../data/profile';

const DURATION_MS = 3000;
// When the HTML beats start (global.css); read from the page where it can, so they stay one source.
const FALLBACK_BEATS = [80, 720, 1400];
// Three.js that arrives later than this would join too late to be worth it: the CSS intro plays alone.
const LATE_MS = 900;

const beatsOf = (stage) => {
  const beats = [...(stage?.querySelectorAll('.walkout__step') ?? [])]
    .map((step) => Number.parseFloat(window.getComputedStyle(step).animationDelay) * 1000);
  return beats.length === FALLBACK_BEATS.length && beats.every(Number.isFinite) ? beats : FALLBACK_BEATS;
};

const canUseWebgl = () => typeof window.WebGLRenderingContext !== 'undefined'
  && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Walkout intro, in three broadcast beats: where I am from and who I support, my position and my
// real module average, then my name, which the curtain lifts on in the hero. Behind it, where WebGL
// allows, rough ground settles into the night pitch (walkoutScene.js, loaded only now).
// Shown once per browser session; App decides whether to mount it at all.
export default function Walkout({ onDone }) {
  const skipRef = useRef(null);
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const [lit, setLit] = useState(false);

  useEffect(() => {
    // Keyboard users can leave straight away.
    skipRef.current?.focus();
  }, []);

  useEffect(() => {
    const timer = setTimeout(onDone, DURATION_MS);
    const handleKey = (event) => {
      if (event.key === 'Escape') onDone();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [onDone]);

  useEffect(() => {
    if (!canUseWebgl()) return undefined;
    const startedAt = performance.now();
    let stop = null;
    let cancelled = false;
    import('./walkoutScene')
      .then(({ startWalkoutScene }) => {
        if (cancelled || performance.now() - startedAt > LATE_MS) return;
        stop = startWalkoutScene(canvasRef.current, {
          startedAt, beats: beatsOf(stageRef.current), stages: form.map((stage) => stage.x),
        });
        if (stop) setLit(true);
      })
      // A failed download leaves the CSS intro, which stands on its own.
      .catch(() => {});
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  return (
    <div className={`walkout${lit ? ' walkout--lit' : ''}`} role="dialog" aria-modal="true" aria-label="Intro">
      <canvas ref={canvasRef} className="walkout__scene" aria-hidden="true" />
      <div className="walkout__beam walkout__beam--left" aria-hidden="true" />
      <div className="walkout__beam walkout__beam--right" aria-hidden="true" />
      <div ref={stageRef} className="walkout__stage" aria-hidden="true">
        <div className="walkout__step walkout__step--1 walkout__pair">
          <ZimFlag className="walkout__flag" />
          <img className="walkout__crest" src={crest} alt="" width="292" height="343" />
        </div>
        <div className="walkout__step walkout__step--2 walkout__mark">
          <span className="walkout__position">{profile.position}</span>
          <span className="walkout__rating">{overall}</span>
          <span className="walkout__label">Average of {modules.length} module marks</span>
        </div>
        <p className="walkout__step walkout__step--3 walkout__name">
          <span>{profile.firstName}</span>
          <span>{profile.lastName}</span>
        </p>
      </div>
      <button ref={skipRef} type="button" className="walkout__skip" onClick={onDone}>
        Skip intro
      </button>
    </div>
  );
}
