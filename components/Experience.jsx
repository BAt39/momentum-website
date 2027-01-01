'use client';

import { assetPath } from '../lib/asset-path';

import { useEffect, useRef, useState } from 'react';
import ProductMotion from './ProductMotion';

const CHAPTER_FRACTION = 8 / 11;

const chapters = [
  {
    label: 'Plan',
    title: 'Start with what matters.',
    description: 'Tasks, routines and a clear view of today. Decide what deserves your time before the day decides for you.',
    image: 'today.png',
    alt: 'Momentum Today: tasks, schedule and daily recap',
    detail: 'Your day, in one place.'
  },
  {
    label: 'Capture',
    title: 'Never lose the thought.',
    description: 'Notes, ideas and attachments in the same workspace. Capture something from Telegram when you are away from your Mac.',
    image: 'notes.png',
    alt: 'Momentum Notes: rich text and inline calculation',
    detail: 'Write it down. Keep moving.'
  },
  {
    label: 'Focus',
    title: 'Give it your attention.',
    description: 'Choose your own focus duration, tune out the noise, and track the time you actually put in.',
    image: 'focus.png',
    alt: 'Native Momentum focus timer',
    detail: 'One thing at a time.',
    focus: true
  },
  {
    label: 'Earn',
    title: 'Make progress feel real.',
    description: 'Complete your work to unlock the recap. Turn your day into something you can look back on, with your own music and footage.',
    image: 'recap.png',
    alt: 'Momentum Daily recap with progress statistics',
    detail: 'The result is yours.',
    recap: true
  }
];

function RecapView() {
  return (
    <div className="recap-view">
      <img className="recap-background" src={assetPath('/images/daily-recap-fakemink-poster.jpg')} alt="" />
      <img src={assetPath('/images/recap-overlay.png')} alt="Example of a daily recap with completed tasks and focus time" className="recap-stats" />
    </div>
  );
}

function Surface({ chapter, active, mobile = false }) {
  return (
    <div className={'surface ' + (chapter.focus ? 'focus-surface' : '') + (chapter.recap ? ' recap-surface' : '')}>
      {chapter.recap ? (
        <RecapView />
      ) : chapter.focus && !mobile ? (
        <div className="focus-composition">
          <img className="focus-context" src={assetPath('/images/today.png')} alt="" draggable="false" />
          <img className="focus-content" src={assetPath('/images/focus.png')} alt={chapter.alt} draggable="false" />
        </div>
      ) : (
        <img src={assetPath('/images/' + chapter.image)} alt={chapter.alt} loading={mobile ? 'lazy' : 'eager'} draggable="false" />
      )}
    </div>
  );
}

export default function Experience() {
  const root = useRef(null);
  const stack = useRef(null);
  const [chapter, setChapter] = useState(0);
  const [motionChapter, setMotionChapter] = useState(-1);
  const [filmActive, setFilmActive] = useState(false);
  const current = useRef(0);

  useEffect(() => {
    const section = root.current;
    const stage = stack.current;
    if (!section || !stage) return;
    let frame = 0, target = 0, position = -1;
    let start = 0, distance = 1, total = 1, visible = true;
    let played = -1, playingFilm = false, filmSeen = false;
    const scenes = Array.from(stage.querySelectorAll('.scene'));
    const captions = Array.from(section.querySelectorAll('.chapter-text'));
    const nativeTimeline = CSS.supports('animation-timeline: view()') && CSS.supports('animation-range: contain 0% contain 100%');
    const mobile = window.matchMedia('(max-width: 760px), (max-height: 560px), (prefers-reduced-motion: reduce)');

    function measure() {
      start = section.getBoundingClientRect().top + window.scrollY;
      total = Math.max(1, section.offsetHeight - window.innerHeight);
      distance = total * CHAPTER_FRACTION;
      const sticky = section.querySelector('.experience-sticky');
      if (sticky && stage.offsetWidth > 0) {
        const panelWidth = stage.offsetWidth * .96;
        const finalWidth = Math.min(1280, innerWidth - 64, (innerHeight - 130) * 16 / 9);
        const dx = innerWidth / 2 - (sticky.getBoundingClientRect().left + stage.offsetLeft + stage.offsetWidth/2);
        const dy = (innerHeight + 55)/2 - (stage.offsetTop + stage.offsetHeight/2);
        stage.style.setProperty('--film-dx', `${dx}px`);
        stage.style.setProperty('--film-dy', `${dy}px`);
        const scale = Math.max(1, finalWidth / panelWidth);
        stage.style.setProperty('--film-scale', String(scale));
        stage.style.setProperty('--film-ui-scale', String(1/scale));
        stage.style.setProperty('--film-ui-inset', `${12/scale}px`);
      }
      onScroll();
    }

    function tick() {
      frame = 0;
      if (mobile.matches || !visible) return;
      if (position === target) return;
      position = target;
      const nearest = Math.max(0, Math.min(chapters.length - 1, Math.round(position)));
      const chapterChanged = current.current !== nearest;
      if (chapterChanged) {
        current.current = nearest;
        setChapter(nearest);
      }
      // A micro-action starts only when its chapter is nearly settled.
      // Let the departing action keep its final pose through the crossfade.
      if (Math.abs(nearest - position) < .14 && played !== nearest && section.classList.contains('is-presenting')) {
        played = nearest;
        // Returning from the cinema is a rewind of the same earned recap,
        // not another task completion event. Don't replay the completion card.
        setMotionChapter(nearest === 3 && filmSeen ? -1 : nearest);
      }
      scenes.forEach((el, i) => {
        const d = i - position;
        const active = i === nearest;
        // A single display surface: change the real application frame in
        // place, rather than pushing a collection of separate cards across it.
        if (!nativeTimeline) {
          const fade = Math.max(0, Math.min(1, (.65 - Math.abs(d)) / .3));
          el.style.visibility = fade > 0 ? 'visible' : 'hidden';
          el.style.opacity = String(fade);
          el.style.transform = `scale(${1.015 - .015 * fade})`;
        }
        // Native timeline drives the movement; only change textual content
        // when crossing a chapter. No style writes to inactive text per frame.
        const copy = captions[i];
        if (!nativeTimeline && (chapterChanged || !copy.dataset.ready)) {
          copy.dataset.ready = 'true';
          copy.style.visibility = active ? 'visible' : 'hidden';
          copy.style.opacity = active ? '1' : '0';
        }
      });
    }

    function request() {
      if (!frame && !mobile.matches && visible) frame = requestAnimationFrame(tick);
    }
    function onScroll() {
      const y = window.scrollY;
      const p = Math.max(0, Math.min(1, (y - start) / total));
      // A film that has been reached remains earned when retracing the
      // transition or returning from the download area. Reset only after
      // travelling back to a genuinely earlier chapter.
      if (p >= CHAPTER_FRACTION + .012) filmSeen = true;
      else if (p < CHAPTER_FRACTION - .09) filmSeen = false;
      section.classList.toggle('has-seen-film', filmSeen);
      const presenting = y >= start - 150 && y <= start + total + 150 && !mobile.matches;
      const hadPresentation = section.classList.contains('is-presenting');
      section.classList.toggle('is-presenting', presenting);
      const nextFilm = !mobile.matches && p >= .94 && y <= start+total+innerHeight*.65;
      if (nextFilm !== playingFilm) {playingFilm = nextFilm; setFilmActive(nextFilm);}
      if (!presenting && played !== -1) {played=-1;setMotionChapter(-1);}
      if (presenting && !hadPresentation) position=-1;
      target = Math.max(0, Math.min(1, (y - start) / distance)) * (chapters.length - 1);
      if (!nativeTimeline) {
        const t = Math.max(0,Math.min(1,(p-CHAPTER_FRACTION)/(.94-CHAPTER_FRACTION)));
        section.style.setProperty('--film-fallback',String(t*t*(3-2*t)));
      }
      request();
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) { position = -1; request(); }
      else if (frame) { cancelAnimationFrame(frame); frame = 0; }
    }, { rootMargin: '120px' });
    observer.observe(section);
    const resize = new ResizeObserver(measure);
    resize.observe(section);
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    mobile.addEventListener('change', measure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      mobile.removeEventListener('change', measure);
    };
  }, []);

  function jump(i) {
    const node = root.current;
    if (!node) return;
    const start = node.getBoundingClientRect().top + window.scrollY;
    const offset = (node.offsetHeight - window.innerHeight) * CHAPTER_FRACTION * i / (chapters.length - 1);
    window.dispatchEvent(new CustomEvent('momentum:scroll-to', {detail:{top:start + offset}}));
  }

  return (
    <>
      <section ref={root} id="experience" className="experience" data-stage-count={chapters.length} data-stage-fraction={CHAPTER_FRACTION}>
        <div className="experience-sticky">
          <div className="experience-copy" inert={filmActive ? true : undefined}>
            <div className="chapter-top">
            <div className="eyebrow">From intention to action</div>
            <div className="chapter-nav" aria-label="Explore Momentum">
              {chapters.map((item, i) => (
                <button key={item.label} aria-label={item.label} aria-current={chapter === i ? 'step' : undefined}
                        className={chapter === i ? 'active' : ''} onClick={() => jump(i)}><span className="chapter-number" aria-hidden="true">{String(i+1).padStart(2,'0')}</span>{item.label}</button>
              ))}
            </div>
            </div>
            <div className="chapter-stack">
              {chapters.map((item, i) => <div className="chapter-text" key={item.label} data-caption-index={i} aria-hidden={i !== chapter} style={{'--scene-in': `${Math.max(0,(i-1)/3)*CHAPTER_FRACTION*100}%`,'--scene-out':`${Math.min(1,(i+1)/3)*CHAPTER_FRACTION*100}%`}}>
                <h2>{item.title}</h2>
                <p>{item.description}</p>

              </div>)}
            </div>
          </div>
          <div className="experience-stage" ref={stack}>
            <div className="scene-viewport">
              {chapters.map((item, i) => (
                <div className="scene" key={item.label} data-scene-index={i}
                     aria-hidden={chapter !== i} data-playing={motionChapter === i ? 'true' : 'false'}
                     style={{ '--scene-index': i, '--scene-in': `${Math.max(0,(i-1)/3)*CHAPTER_FRACTION*100}%`, '--scene-out': `${Math.min(1,(i+1)/3)*CHAPTER_FRACTION*100}%`, '--distance': i, '--abs': i, '--scene-opacity': i === 0 ? 1 : 0 }}>
                  <div className="motion-workspace" aria-hidden="true">
                    <img src={assetPath('/images/' + ['today.png','notes.png','today.png','completed.png'][i])} alt="" draggable="false"/>
                  </div>
                  <ProductMotion index={i} filmActive={i===3 && filmActive} />
                </div>
              ))}
            </div>
            <div className="stage-caption"><span>0{chapter + 1} / 04</span><span>{chapters[chapter].label}</span></div>
          </div>
        </div>
      </section>
      <section id="mobile-experience" className="mobile-experience">
        <div className="eyebrow">From intention to action</div>
        {chapters.map((item) => (
          <article key={item.label} className="mobile-chapter" data-reveal>
            <span className="mobile-label">{item.label}</span>
            <h2>{item.title}</h2>
            <p>{item.description}</p>
            <Surface chapter={item} active={true} mobile />
          </article>
        ))}
      </section>
    </>
  );
}
