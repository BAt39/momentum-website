'use client';

import { assetPath } from '../lib/asset-path';

import {useEffect, useRef, useState} from 'react';

const silentDemo = process.env.NEXT_PUBLIC_DEMO_SILENT === '1';

export default function EditPreview({embedded = false, active = true}) {
  const video = useRef(null);
  const syncRef = useRef(null);
  const frameCallback = useRef(null);
  const control = useRef({visible:false, paused:false, wantsSound:!silentDemo, active});
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(silentDemo);
  const [hasVideoFrame, setHasVideoFrame] = useState(false);

  useEffect(() => {
    const node = video.current;
    if (!node) return;
    const state = control.current;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let version = 0;
    const eligible = () => state.active && state.visible && !document.hidden && !state.paused && !reduce.matches;
    async function sync() {
      const generation = ++version;
      if (!eligible()) {node.pause(); return;}
      if (!node.paused) return;
      node.muted = !state.wantsSound;
      try {await node.play();}
      catch {
        // Browsers require a real gesture before autoplay can have sound.
        if (generation !== version || !eligible()) return;
        node.muted = true;
        try {await node.play();} catch {}
      }
      if (generation !== version || !eligible()) {if (!eligible()) node.pause(); return;}
      setMuted(node.muted);
    }
    syncRef.current = sync;
    const observer = new IntersectionObserver(([entry]) => {
      state.visible = entry.intersectionRatio >= .45;
      sync();
    }, {threshold:[0,.45]});
    observer.observe(node);
    function activate(event) {
      if (event.target.closest('.film-controls')) return;
      if (eligible() && state.wantsSound && node.muted) {
        node.muted = false;
        node.play().catch(() => {node.muted = true;});
      }
    }
    document.addEventListener('pointerdown', activate, {passive:true});
    document.addEventListener('visibilitychange', sync);
    reduce.addEventListener('change', sync);
    return () => {
      version++;
      syncRef.current = null;
      observer.disconnect();
      document.removeEventListener('pointerdown', activate);
      document.removeEventListener('visibilitychange', sync);
      reduce.removeEventListener('change', sync);
      node.pause();
    };
  }, []);

  useEffect(() => {
    control.current.active = active;
    if (!active && embedded) {
      const node = video.current;
      if (frameCallback.current !== null) node?.cancelVideoFrameCallback?.(frameCallback.current);
      frameCallback.current = null;
      // On reverse scroll the exact original poster is the tile again.
      // Do not show a random last video frame while shrinking the element.
      setHasVideoFrame(false);
      if (node && node.readyState > 0) {
        node.pause();
        if (node.currentTime > .015) node.currentTime = 0;
      }
    }
    syncRef.current?.();
  }, [active, embedded]);

  function decodedFrame() {
    const node = video.current;
    if (!node || !embedded || !control.current.active) return;
    if (frameCallback.current !== null) node.cancelVideoFrameCallback?.(frameCallback.current);
    function reveal() {
      frameCallback.current = null;
      if (control.current.active && node.readyState >= 2 && !node.paused) setHasVideoFrame(true);
    }
    // Keep an opaque copy of the exact poster on the shared surface until the
    // browser has actually submitted a decoded video frame to its compositor.
    if (node.requestVideoFrameCallback) frameCallback.current = node.requestVideoFrameCallback(reveal);
    else requestAnimationFrame(reveal);
  }

  async function toggle() {
    const node = video.current;
    if (!node) return;
    const state = control.current;
    if (!node.paused) {state.paused = true; node.pause(); return;}
    state.paused = false;
    node.muted = !state.wantsSound;
    if (node.ended) node.currentTime = 0;
    try {await node.play();}
    catch {node.muted = true; try {await node.play();} catch {setPlaying(false);}}
  }
  function toggleSound() {
    const node = video.current;
    if (!node) return;
    node.muted = !node.muted;
    control.current.wantsSound = !node.muted;
    if (!node.muted && node.paused && !control.current.paused) node.play().catch(() => {node.muted = true;});
  }

  return <section className={'film-section' + (embedded ? ' film-embedded' : '') + (active ? ' film-active' : '')} {...(!embedded && {'data-reveal': true})} aria-label="Momentum edit preview">
    {!embedded && <div className="film-heading"><h2>This is what you earned.</h2></div>}
    <div className={'film-frame' + (playing ? ' is-playing' : '') + (hasVideoFrame && active ? ' has-video-frame' : '')}>
      <video ref={video} poster={assetPath('/images/daily-recap-fakemink-poster.jpg')} muted={silentDemo || undefined} playsInline loop preload="none" disablePictureInPicture
        onPlay={() => setPlaying(true)} onPlaying={decodedFrame} onPause={() => setPlaying(false)} onVolumeChange={(e) => setMuted(e.target.muted)}
        aria-label={silentDemo ? "Original Momentum visual demo" : "Example Momentum motivational edit"}><source src={assetPath('/images/daily-recap-fakemink-v2.mp4')} type="video/mp4"/></video>
      {embedded && <img className="film-poster-cover" src={assetPath('/images/daily-recap-fakemink-poster.jpg')} alt="" decoding="async" draggable="false"/>}
      <div className="film-controls">
        {!silentDemo && <button className="film-sound" type="button" onClick={toggleSound} aria-label={muted ? 'Enable sound' : 'Mute sound'} aria-pressed={!muted}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/>{muted ? <path d="m17 10 4 4m0-4-4 4"/> : <path d="M16 8c3 2 3 6 0 8m2-11c5 4 5 10 0 14"/>}</svg>
        </button>}
        {silentDemo && <span className="film-demo-label">Visual demo</span>}
        <button className="play-film" type="button" onClick={toggle} aria-label={playing ? 'Pause edit preview' : 'Play edit preview'}>
          <svg className="film-play-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m9 5 11 7-11 7z"/></svg>
          <svg className="film-pause-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM14 5h4v14h-4z"/></svg>
        </button>
      </div>
    </div>
  </section>;
}
