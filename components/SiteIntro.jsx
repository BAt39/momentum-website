'use client';

import { useLayoutEffect, useRef, useState } from 'react';

export default function SiteIntro() {
  const overlay = useRef(null);
  const [present, setPresent] = useState(true);

  useLayoutEffect(() => {
    const layer = overlay.current;
    const nav = document.querySelector('.nav');
    const mark = nav?.querySelector('.wordmark');
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const root = document.documentElement;
    if (!layer || !nav || !mark || media.matches || scrollY > 24 || location.hash) {
      setPresent(false);
      return;
    }

    let stopped = false;
    let openingTimer;
    let endTimer;
    const animations = [];
    const panel = nav.getBoundingClientRect();
    const logo = mark.getBoundingClientRect();
    const centerY = innerHeight / 2 - (panel.top + panel.height / 2);
    const startScale = Math.min(1.95, (panel.width - 50) / logo.width);
    const firstWidth = Math.min(panel.width, logo.width * startScale + 42);
    const grownWidth = Math.min(panel.width, firstWidth + 76);
    const crop = width => `inset(0px ${(panel.width - width) / 2}px round 17px)`;
    const position = y => `translate3d(-50%, ${y}px, 0)`;
    const duration = 1550;
    const settle = 'cubic-bezier(.45,0,.2,1)';

    root.classList.add('intro-preparing', 'intro-docking');

    const revealNow = () => {
      if (stopped) return;
      stopped = true;
      clearTimeout(openingTimer);
      clearTimeout(endTimer);
      root.classList.remove('intro-preparing', 'intro-opening', 'intro-docking');
      root.classList.add('intro-settled');
      animations.forEach(animation => animation.cancel());
      setPresent(false);
    };

    // The real navigation bar is the moving object. The logo never leaves it.
    // First it forms a small pill in the middle; then the complete panel
    // rises and opens out into its final width without changing elements.
    const options = { duration, fill: 'both' };
    animations.push(nav.animate([
      { offset: 0, transform: position(centerY), clipPath: crop(firstWidth), opacity: 0, backgroundColor: 'rgba(22,23,24,0)', borderColor: 'transparent', easing: 'ease-out' },
      { offset: .19, transform: position(centerY), clipPath: crop(firstWidth), opacity: 1, backgroundColor: 'rgba(22,23,24,0)', borderColor: 'transparent', easing: 'cubic-bezier(.3,0,.25,1)' },
      { offset: .38, transform: position(centerY), clipPath: crop(grownWidth), opacity: 1, backgroundColor: '#202122', borderColor: 'rgba(222,224,225,.16)', easing: settle },
      { offset: 1, transform: position(0), clipPath: crop(panel.width), opacity: 1, backgroundColor: 'rgba(22,23,24,.94)', borderColor: 'rgba(222,224,225,.16)' }
    ], options));
    animations.push(mark.animate([
      { offset: 0, transform: `scale(${startScale * .96})`, easing: 'ease-out' },
      { offset: .19, transform: `scale(${startScale})` },
      { offset: .38, transform: `scale(${startScale})`, easing: settle },
      { offset: 1, transform: 'scale(1)' }
    ], options));
    for (const element of nav.querySelectorAll('.nav-middle, .nav-social, .journey-progress')) {
      animations.push(element.animate([
        { offset: 0, opacity: 0 },
        { offset: .73, opacity: 0, easing: 'ease-out' },
        { offset: 1, opacity: 1 }
      ], options));
    }

    openingTimer = setTimeout(() => {
      if (stopped) return;
      root.classList.replace('intro-preparing', 'intro-opening');
      layer.classList.add('intro-depart');
    }, duration * .38);
    // End cleanup occurs only after the actual motion finishes, never by swapping
    // between differently sized copies of the wordmark.
    animations[0].finished.then(() => {
      if (stopped) return;
      root.classList.remove('intro-docking');
      setPresent(false);
      // The hero continues its original reveal underneath the settled bar.
      endTimer = setTimeout(revealNow, 560);
    }).catch(() => {});

    const skip = () => revealNow();
    window.addEventListener('wheel', skip, { passive: true, once: true });
    window.addEventListener('touchstart', skip, { passive: true, once: true });
    window.addEventListener('pointerdown', skip, { passive: true, once: true });
    window.addEventListener('keydown', skip, { once: true });
    window.addEventListener('resize', skip, { once: true });
    media.addEventListener('change', skip);

    return () => {
      stopped = true;
      clearTimeout(openingTimer);
      clearTimeout(endTimer);
      animations.forEach(animation => animation.cancel());
      root.classList.remove('intro-preparing', 'intro-opening', 'intro-docking');
      window.removeEventListener('wheel', skip);
      window.removeEventListener('touchstart', skip);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('resize', skip);
      media.removeEventListener('change', skip);
    };
  }, []);

  if (!present) return null;
  return <div ref={overlay} className="site-intro" aria-hidden="true"><div className="intro-vapor" /></div>;
}
