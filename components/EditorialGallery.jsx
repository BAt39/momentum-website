'use client';

import {useEffect, useRef, useState} from 'react';
import EditPreview from './EditPreview';

const clamp = (n) => Math.max(0, Math.min(1, n));
const smooth = (n) => {const t = clamp(n); return t * t * (3 - 2 * t);};

// A film, not a gallery of separate cards. The first shot lives on the same
// surface from the opening composition all the way through playback.
export default function EditorialGallery() {
  const sectionRef = useRef(null);
  const stickyRef = useRef(null);
  const screenRef = useRef(null);
  const titleRef = useRef(null);
  const shadeRef = useRef(null);
  const [filmActive, setFilmActive] = useState(false);
  const [staticMode, setStaticMode] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    const screen = screenRef.current;
    const title = titleRef.current;
    const shade = shadeRef.current;
    if (!section || !sticky || !screen || !title || !shade) return;

    const nativeTimeline = CSS.supports('animation-timeline: view()') && CSS.supports('animation-range: contain 0% contain 100%');
    const query = matchMedia('(max-width:760px), (max-height:560px), (prefers-reduced-motion: reduce)');
    let raf = 0;
    let active = false;
    let visible = false;
    let start = 0, range = 1;
    let lastProgress = Number.NaN;

    function updateFilm(next) {
      if (next === active) return;
      active = next;
      setFilmActive(next);
    }

    function tick() {
      raf = 0;
      if (!visible || query.matches) return;
      const p = clamp((scrollY - start) / range);
      if (Math.abs(p - lastProgress) < .00015) return;
      lastProgress = p;

      // CSS's view timeline normally runs the shot on the compositor.
      // This is the same continuous camera move for earlier browsers.
      if (!nativeTimeline) {
        const move = smooth(p / .70);
        const dissolve = smooth((p - .12) / .40);
        screen.style.transform = `translate3d(${8 * (1-move)}vw,${14 * (1-move)}px,0) rotateY(${-7 * (1-move)}deg) rotateX(${4 * (1-move)}deg) scale(${.72 + .28 * move})`;
        title.style.opacity = String(1-dissolve);
        title.style.transform = `translate3d(${-24*dissolve}px,${-16*dissolve}px,0)`;
        shade.style.opacity = String(1-dissolve);
      }

      // Never show a black/loading frame. EditPreview holds the exact first
      // image until the decoder has submitted a video frame to the compositor.
      updateFilm(p >= .71);
    }

    function request() {
      if (!raf && visible && !query.matches) raf = requestAnimationFrame(tick);
    }
    function measure() {
      start = section.getBoundingClientRect().top + scrollY;
      range = Math.max(1, section.offsetHeight - sticky.offsetHeight);
      lastProgress = Number.NaN;
      request();
    }
    function clearInline() {
      screen.removeAttribute('style');
      title.removeAttribute('style');
      shade.removeAttribute('style');
      lastProgress = Number.NaN;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }
    function layout() {
      const staticLayout = query.matches;
      setStaticMode(staticLayout);
      if (staticLayout) {clearInline(); updateFilm(true);}
      else {updateFilm(false); measure();}
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {measure(); request();}
      else if (!query.matches) {
        updateFilm(false);
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        lastProgress = Number.NaN;
        // Don't reset the camera to its opening pose while scrolling back in.
        // The native timeline (or the next fallback tick) already knows where
        // the viewer is within the scene.
      }
    }, {rootMargin:'150px'});
    observer.observe(section);
    const resize = new ResizeObserver(measure);
    resize.observe(sticky);
    resize.observe(section);
    addEventListener('scroll', request, {passive:true});
    addEventListener('resize', measure, {passive:true});
    query.addEventListener('change', layout);
    layout();
    return () => {
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(raf);
      removeEventListener('scroll', request);
      removeEventListener('resize', measure);
      query.removeEventListener('change', layout);
    };
  }, []);

  return (
    <section className="editorial-gallery reward-sequence cinema-sequence" ref={sectionRef} aria-label="Daily recap and motivational edits">
      <div className="editorial-sticky reward-sticky" ref={stickyRef}>
        <div className="reward-stage cinema-stage">
          <div className="cinema-screen" ref={screenRef}>
            <div className="reward-aperture" aria-hidden={!staticMode && !filmActive} inert={!staticMode && !filmActive ? true : undefined}>
              <EditPreview embedded active={staticMode || filmActive}/>
            </div>
            <div className="cinema-shade" ref={shadeRef} aria-hidden="true"/>
          </div>
          <div className="reward-heading cinema-heading" ref={titleRef}>
            <span className="reward-kicker">02 / Earn the moment</span>
            <h2 className="reward-title">The life<br/>{' '}you&apos;re building.</h2>
          </div>
        </div>
      </div>
    </section>
  );
}
