'use client';

import { useEffect } from 'react';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export default function ScrollEffects() {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hero = document.querySelector('.hero');
    const material = hero?.querySelector('.material-texture');
    const product = hero?.querySelector('.product-window');
    const light = hero?.querySelector('.material-light');
    const reflection = hero?.querySelector('.stage-reflection');
    const nav = document.querySelector('.nav');
    const nativeScrollMotion = CSS.supports('animation-timeline: scroll()') && CSS.supports('animation-range: 0px 100px') && CSS.supports('translate: 0 1px');
    if (nativeScrollMotion) hero?.classList.add('native-hero-motion');
    let visible = Boolean(hero);
    let frame = 0;
    let last = 0;
    let height = hero?.offsetHeight || 1;
    let top = hero ? hero.getBoundingClientRect().top + scrollY : 0;
    let progress = -1;
    let pointerX = 0, pointerY = 0, aimX = 0, aimY = 0;
    let prevX = 0, prevY = 0;

    function request() {
      if (!frame && visible && !reduced.matches) frame = requestAnimationFrame(update);
    }

    function update(time) {
      frame = 0;
      if (!visible || reduced.matches) return;
      const p = nativeScrollMotion ? 0 : clamp((scrollY - top) / height, 0, 1);
      const dt = last ? Math.min(42, time - last) : 16;
      last = time;
      const smoothing = 1 - Math.exp(-dt / 85);
      pointerX += (aimX - pointerX) * smoothing;
      pointerY += (aimY - pointerY) * smoothing;
      if (Math.abs(aimX - pointerX) + Math.abs(aimY - pointerY) < .003) {
        pointerX = aimX;
        pointerY = aimY;
      }

      if (p !== progress || Math.abs(pointerX - prevX) > .0001 || Math.abs(pointerY - prevY) > .0001) {
        progress = p;
        prevX = pointerX;
        prevY = pointerY;
        // Scroll progression is direct; only the pointer has a damping tail.
        // Keep all moving styles to transforms so scrolling never invalidates layout.
        const x = pointerX, y = pointerY;
        if (material) material.style.transform = `translate3d(${x * 29}px,${-p * 105 + y * 24}px,0) rotate(${x * .85}deg) scale(1.075)`;
        if (product) product.style.transform = `translate3d(${x * 9}px,${-p * 73}px,0) rotateX(${4.5 * (1 - p) + y * 1.25}deg) rotateY(${x * 1.35}deg)`;
        if (light && !nativeScrollMotion) light.style.transform = `translate3d(${x * 49}px,${y * 34 - p * 26}px,0)`;
        if (reflection && !nativeScrollMotion) reflection.style.transform = `translate3d(${x * 16}px,${p * 26}px,0)`;
      }

      if (pointerX !== aimX || pointerY !== aimY) request();
      else last = 0;
    }

    let navScrolled;
    function onScroll() {
      const next = scrollY > 28;
      if (next !== navScrolled) { navScrolled = next; nav?.classList.toggle('scrolled', next); }
      if (!nativeScrollMotion) request();
    }

    function onPointer(event) {
      if (!visible || event.pointerType === 'touch' || reduced.matches) return;
      aimX = clamp((event.clientX / innerWidth - .5) * 2, -1, 1);
      aimY = clamp((event.clientY / innerHeight - .5) * 2, -1, 1);
      request();
    }

    function resetPointer() { aimX = aimY = 0; request(); }
    function measure() {
      height = hero?.offsetHeight || 1;
      top = hero ? hero.getBoundingClientRect().top + scrollY : 0;
      if (nativeScrollMotion) hero?.style.setProperty('--hero-motion-end', `${height}px`);
      progress = -1;
      request();
    }

    function syncPreference() {
      if (reduced.matches) {
        cancelAnimationFrame(frame);
        frame = last = 0;
        for (const layer of [material, product, light, reflection]) layer?.style.removeProperty('transform');
        hero?.classList.remove('motion-visible');
      } else if (visible) {
        hero?.classList.add('motion-visible');
        progress = -1;
        request();
      }
    }

    const reveals = [...document.querySelectorAll('[data-reveal]')];
    // Already-visible nodes must never flash hidden on hydration/refresh.
    for (const node of reveals) if (node.getBoundingClientRect().top < innerHeight) node.classList.add('revealed');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    }, { threshold: .06 });
    reveals.filter(node => !node.classList.contains('revealed')).forEach(node => observer.observe(node));
    const heroObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        if (!reduced.matches) hero?.classList.add('motion-visible');
        progress = -1;
        request();
      } else {
        cancelAnimationFrame(frame);
        frame = last = 0;
        hero?.classList.remove('motion-visible');
        aimX = aimY = 0;
      }
    }, { rootMargin: '60px' });
    if (hero) heroObserver.observe(hero);
    document.documentElement.classList.add('has-motion');
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    hero?.addEventListener('pointermove', onPointer, { passive: true });
    hero?.addEventListener('pointerleave', resetPointer);
    reduced.addEventListener('change', syncPreference);
    measure();
    syncPreference();
    onScroll();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      heroObserver.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      hero?.removeEventListener('pointermove', onPointer);
      hero?.removeEventListener('pointerleave', resetPointer);
      reduced.removeEventListener('change', syncPreference);
      hero?.classList.remove('motion-visible', 'native-hero-motion');
      hero?.style.removeProperty('--hero-motion-end');
      document.documentElement.classList.remove('has-motion');
    };
  }, []);
  return null;
}
