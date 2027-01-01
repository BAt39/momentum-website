'use client';
import { useEffect } from 'react';

// The document remains the scroll surface. A chapter moves once per swipe.
// Trackpads' wheel events include inertia, but don't expose the OS momentum
// phase to JavaScript. Treat a short/decaying burst as one gesture; only a
// fresh swipe, reversal, or demonstrably sustained effort arms another step.
const STAGE_TIME = 620;
const WHEEL_GAP = 145;
const REPEAT_DELAY = 740;
const EFFORT_WINDOW = 360;
const EDGE_TOLERANCE = 2;
const FILM_STOP_FRACTION = .95;
const FILM_GESTURE_GAP = 170;
const FILM_REARM_DISTANCE = 12;

export default function SmoothScroll() {
  useEffect(() => {
    const fine = matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const section = document.querySelector('.experience');
    let target = scrollY;
    let position = scrollY;
    let writtenY = scrollY;
    let frame = 0;
    let lastFrame = 0;
    let stage = null;
    let gesture = null;
    let queuedSwipe = null;
    let lastWheel = -Infinity;
    let maxScroll = 0;
    let geometry = null;
    let measureFrame = 0;
    let filmHold = null;
    let filmPassed = false;
    let filmWheel = null;

    const clamp = n => Math.max(0, Math.min(maxScroll, n));
    const bounds = () => geometry;
    function measure() {
      measureFrame = 0;
      maxScroll = Math.max(0, document.documentElement.scrollHeight - innerHeight);
      if (!section || !section.getClientRects().length) { geometry = null; return; }
      const count = Number(section.dataset.stageCount) || section.querySelectorAll('.chapter-nav button').length;
      const fullSpan = section.offsetHeight - innerHeight;
      const fraction = Number(section.dataset.stageFraction) || 1;
      const span = fullSpan * fraction;
      if (count < 2 || span <= 0) { geometry = null; return; }
      const start = scrollY + section.getBoundingClientRect().top;
      const filmStop = fraction < FILM_STOP_FRACTION ? start + fullSpan * FILM_STOP_FRACTION : null;
      geometry = { start, end: start + span, step: span / (count - 1), last: count - 1, filmStop };
    }
    function requestMeasure() {
      if (!measureFrame) measureFrame = requestAnimationFrame(measure);
    }
    function resized() {
      filmHold = null;
      filmWheel = null;
      filmPassed = false;
      stop();
      requestMeasure();
    }
    function write(top) {
      writtenY = clamp(top);
      scrollTo({ top: writtenY, behavior: 'instant' });
    }
    function request() {
      if (!frame) frame = requestAnimationFrame(animate);
    }
    function animate(now) {
      frame = 0;
      const dt = lastFrame ? Math.min(now - lastFrame, 42) : 16;
      lastFrame = now;
      if (stage) {
        const p = Math.min(1, (now - stage.time) / stage.duration);
        const eased = p * p * (3 - 2 * p);
        position = stage.from + (target - stage.from) * eased;
        write(position);
        if (p < 1) { request(); return; }
        position = target;
        stage = null;
        lastFrame = 0;
        // A *new physical swipe* while the current stage was animating gets
        // one queued step. Never queue ordinary momentum from the old swipe.
        if (queuedSwipe !== null) {
          const pending = queuedSwipe;
          queuedSwipe = null;
          if (gesture) gesture.stepAt = now;
          advance(pending, now);
        }
        return;
      }
      position += (target - position) * (1 - Math.exp(-dt / 90));
      if (Math.abs(target - position) < .7) {
        position = target;
        write(position);
        lastFrame = 0;
        return;
      }
      write(position);
      request();
    }
    function move(top, now = performance.now(), chapterMove = false, duration = STAGE_TIME) {
      if (!frame) position = scrollY;
      target = clamp(top);
      stage = chapterMove && Math.abs(target-position) > EDGE_TOLERANCE
        ? { from: position, time: now, duration }
        : null;
      request();
    }
    function beginGesture(delta, now) {
      gesture = {
        direction: Math.sign(delta), peak: Math.abs(delta), stepAt: now,
        samples: [{ time: now, magnitude: Math.abs(delta) }]
      };
    }
    function sampleGesture(delta, now) {
      const magnitude = Math.abs(delta);
      gesture.peak = Math.max(gesture.peak, magnitude);
      const samples = gesture.samples;
      samples.push({ time: now, magnitude });
      while (samples.length > 1 && samples[0].time < now - EFFORT_WINDOW) samples.shift();
      // A sustained movement remains roughly level or increases. A decaying
      // Mac trackpad tail is falling in magnitude; adding its delta would
      // incorrectly send one physical swipe through multiple chapters.
      const elapsed = now - gesture.stepAt;
      if (elapsed < REPEAT_DELAY || samples.length < 5 || now - samples[0].time < 265) return false;
      const split = Math.floor(samples.length / 2);
      const first = samples.slice(0, split).reduce((sum, item) => sum + item.magnitude, 0) / split;
      const second = samples.slice(split).reduce((sum, item) => sum + item.magnitude, 0) / (samples.length - split);
      const renewed = samples.slice(1).filter((item, index) => {
        const previous = samples[index].magnitude;
        return item.magnitude > previous * 1.12 && item.magnitude > previous + .6;
      }).length >= 2;
      const level = second >= first * .97 || (renewed && second >= first * .9);
      const strong = second >= Math.max(8, gesture.peak * .48) && level;
      // Even low-amplitude deliberate scrolling must eventually advance.
      // Require a much longer stable, near-peak plateau for tiny input, not
      // the plateau of rounded 1px events at the end of a larger gesture.
      const gentle = elapsed >= 1100 && second >= Math.max(.75, gesture.peak * .72) && second >= first * .97;
      if (!strong && !gentle) return false;
      gesture.stepAt = now;
      gesture.samples = [{ time: now, magnitude }];
      return true;
    }
    // Film arrival is a one-shot gesture boundary, not a fifth snap chapter.
    // The current wheel burst can run for as long as it likes without pushing
    // the viewer past the reveal. A real new swipe releases native scrolling.
    function holdFilm(delta, now, cancellable = true) {
      const stopAt = bounds()?.filmStop;
      if (stopAt == null) return;
      const magnitude = Math.abs(delta);
      filmHold = {
        lastEvent: now, lastMagnitude: magnitude, peak: magnitude,
        lowCount: 0, nonCancelableAt: cancellable ? -Infinity : now
      };
      filmPassed = false;
      filmWheel = null;
      gesture = null;
      queuedSwipe = null;
      const duration = Math.max(180, Math.min(440, 190 + Math.abs(scrollY - stopAt) * .28));
      move(stopAt, now, true, duration);
    }
    function filmCrossing(current, delta) {
      const b = bounds();
      return b?.filmStop != null && !filmPassed && delta > 0 &&
        current >= b.end - EDGE_TOLERANCE && current < b.filmStop &&
        current + delta >= b.filmStop;
    }
    function handleFilmHold(event, delta, now) {
      const held = filmHold;
      const gap = now - held.lastEvent;
      const magnitude = Math.abs(delta);
      const oldMagnitude = held.lastMagnitude;
      const reverse = delta < 0 && (magnitude >= 3 || gap > FILM_GESTURE_GAP);
      // A Mac momentum tail may contain spaced 1px events. An actual new
      // gesture either starts after quiet or accelerates out of that tail.
      const crumb = magnitude <= 2 && held.peak >= 6 && gap < 340 && magnitude <= oldMagnitude * 1.25;
      const renewed = held.lowCount >= 3 && magnitude >= Math.max(4, oldMagnitude * 2.1, held.peak * .18);
      const fresh = delta > 0 && ((gap > FILM_GESTURE_GAP && !crumb) || renewed);
      held.lastEvent = now;
      held.lastMagnitude = magnitude;
      held.peak = Math.max(held.peak, magnitude);
      held.lowCount = magnitude <= Math.min(3, held.peak * .16) ? held.lowCount + 1 : 0;
      if (!event.cancelable) held.nonCancelableAt = now;

      if (reverse || fresh) {
        const stopAt = bounds()?.filmStop;
        const stillSnapping = Boolean(stage || frame) && stopAt != null && Math.abs(scrollY - stopAt) > EDGE_TOLERANCE;
        filmHold = null;
        filmPassed = true;
        filmWheel = null;
        stop();
        // A very quick second gesture can arrive before the soft arrival
        // settles. Finish at the boundary once; do not make that swipe queue
        // behind another animation.
        if (fresh && stillSnapping && event.cancelable) {
          event.preventDefault();
          position = target = clamp(stopAt + delta);
          write(position);
        }
        return;
      }
      if (event.cancelable) event.preventDefault();
    }
    function advance(delta, now) {
      const current = frame || stage ? target : scrollY;
      const sign = Math.sign(delta);
      const b = bounds();
      if (b) {
        const entersDown = sign > 0 && current < b.start - EDGE_TOLERANCE && current + delta >= b.start;
        const entersUp = sign < 0 && current > b.end + EDGE_TOLERANCE && current + delta <= b.end;
        if (entersDown || entersUp) {
          beginGesture(delta, now);
          move(entersDown ? b.start : b.end, now, true);
          return;
        }
        if (current >= b.start - EDGE_TOLERANCE && current <= b.end + EDGE_TOLERANCE) {
          const index = (current - b.start) / b.step;
          const rounded = Math.round(index);
          const atChapter = Math.abs(index - rounded) * b.step <= EDGE_TOLERANCE;
          const next = atChapter ? rounded + sign : sign > 0 ? Math.ceil(index) : Math.floor(index);
          if (next >= 0 && next <= b.last) {
            if (!gesture) beginGesture(delta, now);
            gesture.stepAt = now;
            move(b.start + next * b.step, now, true);
            return;
          }
        }
      }
      if (filmCrossing(current, delta)) {
        holdFilm(delta, now);
        return;
      }
      gesture = null;
      queuedSwipe = null;
      // Once the last/first stage releases, the browser owns the remaining gesture.
      position = target = clamp(current + delta);
      write(position);
    }
    function wheel(event) {
      if (!fine.matches || event.ctrlKey || event.metaKey || event.altKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      if (event.target.closest?.('input, textarea, select, [contenteditable], [data-native-scroll]')) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
      if (!delta) return;
      const now = performance.now();
      if (filmHold) {
        handleFilmHold(event, delta, now);
        return;
      }
      const bFilm = bounds();
      const yFilm = frame || stage ? target : scrollY;
      if (bFilm?.filmStop != null) {
        if (filmPassed && scrollY < bFilm.filmStop - FILM_REARM_DISTANCE) filmPassed = false;
        if (!stage && filmCrossing(yFilm, delta)) {
          if (event.cancelable) event.preventDefault();
          holdFilm(delta, now, event.cancelable);
          return;
        }
        // Some browsers can deliver noncancelable momentum events once a
        // native scroll has begun. Track just the local reveal-zone wheel,
        // so nativeScroll can catch a crossing we couldn't predict/cancel.
        filmWheel = !filmPassed && delta > 0 && yFilm >= bFilm.end - EDGE_TOLERANCE && yFilm < bFilm.filmStop
          ? { from: scrollY, time: now, delta, cancellable: event.cancelable } : null;
      }
      if (!event.cancelable) return;
      // Do not take the entire document's wheel events away from the browser.
      // Only the four-stage walkthrough needs gesture snapping.
      const boundsNow = bounds();
      const y = frame || stage ? target : scrollY;
      const inside = boundsNow && y >= boundsNow.start - EDGE_TOLERANCE && y <= boundsNow.end + EDGE_TOLERANCE;
      const crossing = boundsNow && ((delta > 0 && y < boundsNow.start && y + delta >= boundsNow.start) || (delta < 0 && y > boundsNow.end && y + delta <= boundsNow.end));
      if (!inside && !crossing) return;
      event.preventDefault();
      const gap = now - lastWheel;
      const fresh = gap > WHEEL_GAP;
      lastWheel = now;
      const b = bounds();
      const current = frame || stage ? target : scrollY;
      const onChapter = b && current >= b.start - EDGE_TOLERANCE && current <= b.end + EDGE_TOLERANCE;
      if (!onChapter) {
        gesture = null;
        advance(delta, now);
        return;
      }
      const reverse = gesture && Math.sign(delta) !== gesture.direction;
      const magnitude = Math.abs(delta);
      const previous = gesture?.samples.at(-1)?.magnitude ?? magnitude;
      // Some Mac momentum tails end with widely spaced, rounded 1px
      // events. A genuinely fresh swipe starts to accelerate; don't count a
      // lone final crumb as another chapter just because the gap is wide.
      if (fresh && gesture && !reverse && gap < 340 && magnitude <= 2 && gesture.peak >= 6 && magnitude <= previous * 1.25) {
        gesture.restartCandidate = true;
        return;
      }
      const restart = gesture?.restartCandidate && magnitude > Math.max(2, previous * 2);
      // Fractional reverse jitter during inertia is not a deliberate swipe.
      if (reverse && !fresh && Math.abs(delta) < 3) return;
      const newSwipe = fresh || !gesture || reverse || restart;
      if (newSwipe) {
        beginGesture(delta, now);
        if (stage) queuedSwipe = delta;
        else advance(delta, now);
        return;
      }
      if (sampleGesture(delta, now)) {
        if (stage) queuedSwipe = delta;
        else advance(delta, now);
      }
    }
    function stop() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
      stage = null;
      gesture = null;
      queuedSwipe = null;
      lastWheel = -Infinity;
      position = target = writtenY = scrollY;
    }
    function nativeScroll() {
      const stopAt = bounds()?.filmStop;
      const now = performance.now();
      if (stopAt != null) {
        if (filmHold && Math.abs(scrollY - writtenY) > 3) {
          if (now - filmHold.nonCancelableAt < 200) {
            // The browser has already applied native inertia. Cancel only
            // this overshoot, not unrelated keyboard/touch/scrollbar motion.
            stop();
            position = target = stopAt;
            write(position);
            return;
          }
          // Native movement with no corresponding wheel means the viewer
          // has taken over (e.g. dragged the scrollbar).
          filmHold = null;
          filmPassed = scrollY >= stopAt - EDGE_TOLERANCE;
        }
        if (!filmHold && filmPassed && scrollY < stopAt - FILM_REARM_DISTANCE) filmPassed = false;
        if (!filmHold && !filmPassed && filmWheel && now-filmWheel.time < 240 &&
          filmWheel.from < stopAt && scrollY >= stopAt) {
          holdFilm(filmWheel.delta, now, filmWheel.cancellable);
          return;
        }
      }
      // Keyboard, touch and scrollbar dragging are native: if the observed
      // position isn't our own last write, let the user take the scroll back.
      if (frame || stage) {
        if (Math.abs(scrollY - writtenY) > 3) stop();
        return;
      }
      if (Math.abs(scrollY - writtenY) > 3) stop();
      position = target = writtenY = scrollY;
    }
    function go(event) {
      const top = Number(event.detail?.top);
      if (!Number.isFinite(top)) return;
      filmHold = null;
      filmWheel = null;
      filmPassed = bounds()?.filmStop != null && top >= bounds().filmStop;
      stop();
      // Explicit navigation skips the cinematic scroll choreography entirely.
      // Only a physical wheel gesture should activate chapter/film stops.
      position = target = clamp(top);
      write(target);
    }
    function anchor(event) {
      const a = event.target.closest?.('a[href^="#"]');
      if (!a || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const id = a.getAttribute('href').slice(1);
      let node = document.getElementById(id);
      if (id === 'experience' && !node?.getClientRects().length) node = document.getElementById('mobile-experience');
      if (!node) return;
      if (!fine.matches && node.id === id) return;
      event.preventDefault();
      go({ detail: { top: node.getBoundingClientRect().top + scrollY } });
    }
    function key(event) {
      if (['PageUp','PageDown','Home','End','ArrowUp','ArrowDown',' '].includes(event.key)) {
        filmHold = null;
        filmWheel = null;
        filmPassed = bounds()?.filmStop != null && scrollY >= bounds().filmStop - EDGE_TOLERANCE;
        stop();
      }
    }
    measure();
    const resizeObserver = new ResizeObserver(requestMeasure);
    resizeObserver.observe(document.body);
    if (section) resizeObserver.observe(section);
    section?.addEventListener('wheel', wheel, { passive: false });
    addEventListener('scroll', nativeScroll, { passive: true });
    addEventListener('keydown', key);
    addEventListener('resize', resized);
    fine.addEventListener('change', resized);
    reduce.addEventListener('change', resized);
    addEventListener('momentum:scroll-to', go);
    document.addEventListener('click', anchor);
    return () => {
      stop();
      section?.removeEventListener('wheel', wheel);
      removeEventListener('scroll', nativeScroll);
      removeEventListener('keydown', key);
      removeEventListener('resize', resized);
      fine.removeEventListener('change', resized);
      reduce.removeEventListener('change', resized);
      resizeObserver.disconnect();
      if (measureFrame) cancelAnimationFrame(measureFrame);
      removeEventListener('momentum:scroll-to', go);
      document.removeEventListener('click', anchor);
    };
  }, []);
  return null;
}
