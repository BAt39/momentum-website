import { assetPath } from '../lib/asset-path';
import ParticleField from '../components/ParticleField';
import Experience from '../components/Experience';
import ScrollEffects from '../components/ScrollEffects';
import SmoothScroll from '../components/SmoothScroll';
import SiteIntro from '../components/SiteIntro';
import EditorialGallery from '../components/EditorialGallery';
import JourneyProgress from '../components/JourneyProgress';
import DownloadLink from '../components/DownloadLink';
import ReleaseInfo from '../components/ReleaseInfo';
import SupportPanel from '../components/SupportPanel';
import current from '../public/release/current.json';

const github = `https://github.com/${current.repository}`;
const developerX = 'https://x.com/swighno';
const developerGitHub = 'https://github.com/BAt39';
// The dedicated project account has not been created yet. Keep the two identities separate.
const projectX = null;

function Glyph({ name, size = 18 }) {
  if (name === 'apple') return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.08 12.63c.02-2.27 1.86-3.36 1.95-3.42-1.06-1.54-2.7-1.75-3.28-1.77-1.38-.14-2.71.83-3.41.83-.69 0-1.73-.82-2.84-.8-1.44.02-2.79.85-3.53 2.15-1.53 2.64-.39 6.54 1.09 8.67.74 1.05 1.59 2.21 2.71 2.17 1.08-.04 1.49-.69 2.8-.69s1.67.69 2.81.67c1.16-.02 1.91-1.06 2.63-2.11.84-1.22 1.18-2.42 1.2-2.48-.03-.01-2.11-.81-2.13-3.22ZM14.82 5.97c.61-.75 1.03-1.79.92-2.83-.87.04-1.93.59-2.56 1.34-.57.66-1.08 1.72-.93 2.73.97.08 1.97-.5 2.57-1.24Z"/></svg>;
  if (name === 'windows') return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 4h8v8H3zm9 0h9v8h-9zM3 13h8v8H3zm9 0h9v8h-9z"/></svg>;
  if (name === 'linux') return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m7 9 3 3-3 3m6 0h4"/></svg>;
  if (name === 'github') return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .75a11.25 11.25 0 0 0-3.56 21.92c.57.1.77-.25.77-.55v-2.04c-3.15.68-3.82-1.35-3.82-1.35-.52-1.31-1.27-1.66-1.27-1.66-1.03-.7.08-.69.08-.69 1.14.08 1.74 1.17 1.74 1.17 1.01 1.73 2.64 1.23 3.29.94.1-.73.39-1.23.72-1.51-2.51-.29-5.15-1.26-5.15-5.58 0-1.23.44-2.24 1.16-3.03-.12-.28-.5-1.43.11-2.97 0 0 .95-.3 3.09 1.16a10.7 10.7 0 0 1 5.63 0c2.14-1.46 3.09-1.16 3.09-1.16.61 1.54.23 2.69.11 2.97.72.79 1.16 1.8 1.16 3.03 0 4.33-2.64 5.29-5.16 5.57.41.35.77 1.04.77 2.1v3.05c0 .31.2.66.78.55A11.25 11.25 0 0 0 12 .75Z"/></svg>;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-6.8 7.77L23.2 22h-6.26l-4.9-7.45L5.52 22H2.4l7.28-8.32L1.97 2h6.43l4.44 6.88L18.9 2ZM17.8 20h1.7L7.47 4H5.65L17.8 20Z"/></svg>;
}

function Download({ small = false }) {
  return (
    <DownloadLink className={'download ' + (small ? 'download-small' : '')}>
      <Glyph name="apple" size={small ? 17 : 22} /> Download for Mac
    </DownloadLink>
  );
}

export default function Home() {
  return (
    <>
      <ParticleField />
      <SiteIntro />
      <SmoothScroll />
      <ScrollEffects />
      <header className="nav">
        <a href="#top" className="wordmark" aria-label="Momentum home">momentum<span>.</span></a>
        <nav className="nav-middle" aria-label="Main navigation">
          <a href="#experience">Experience</a>
          <a href="#download">Get Momentum</a>
        </nav>
        <div className="nav-social">
          <a href={github} target="_blank" rel="noreferrer" aria-label="Momentum GitHub repository"><Glyph name="github" /><span>GitHub</span></a>
          {projectX ? <a href={projectX} target="_blank" rel="noreferrer" aria-label="Momentum on X"><Glyph name="x" /><span>X</span></a> : <span className="project-x-soon" aria-label="Momentum on X, coming soon" title="Momentum on X · coming soon"><Glyph name="x" /><span><small>Soon</small></span></span>}
        </div>
        <JourneyProgress />
      </header>

      <main id="top" className="journey">
        <section className="hero">
          <div className="hero-ambient" aria-hidden="true" />
          <div className="hero-content">
            <div className="hero-kicker">A native personal workspace · macOS</div>
            <h1><span className="hero-line hero-line-first"><span>Do the work.</span></span><span className="hero-line hero-line-second"><span>Earn the moment.</span></span></h1>
            <p>Plan your day. Focus on what matters. Make progress feel real.</p>
            <div className="hero-version"><ReleaseInfo type="hero" /></div>
          </div>

          <div className="product-stage" aria-label="Momentum macOS application preview">
            <div className="stage-reflection" aria-hidden="true"/>
            <div className="product-window">
              <img src={assetPath('/images/today.png')} alt="The Momentum workspace, showing the Today screen, tasks and daily recap" fetchPriority="high" draggable="false"/>
            </div>
            <div className="product-footnote"><span className="journey-rule" aria-hidden="true"/> <span>01 / Do the work</span><span className="journey-rule" aria-hidden="true"/></div>
          </div>
        </section>

        <Experience />
        <EditorialGallery />

        <section id="download" className="closing">
          <div className="closing-ambient" aria-hidden="true"/>
          <div className="closing-inner" data-reveal>
            <div className="brand-emblem" aria-hidden="true"><div className="brand-emblem-core"><img className="closing-icon" src={assetPath('/images/icon.png')} alt="" width="160" height="160" /></div></div>
            <h2>One day<br/><span>or day one.</span></h2>
            <p><ReleaseInfo type="availability" /></p>
            <div className="platform-downloads">
              <div className="platform-primary"><Download /><span className="requirements"><ReleaseInfo type="requirements" /></span></div>
            </div>
            <p className="access-note"><ReleaseInfo type="notes" /></p>
          </div>
          <div className="closing-features" aria-label="Momentum integrations">
          <div className="essentials-list">
            <article data-reveal>
              <div className="essential-icon"><svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M6 15.1 26 6.7 21.9 26l-6.6-5.2-3.3 2.9.6-5.5 10.8-8.2-14 7.4Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/></svg></div>
              <div><h3>Capture from Telegram</h3><p>Send an idea, task or attachment to your own paired bot.</p></div>
            </article>
            <article data-reveal>
              <div className="essential-icon"><svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="5" y="7" width="22" height="21" rx="4" stroke="currentColor" strokeWidth="1.7"/><path d="M5 13h22M11 4v6M21 4v6M11 19h2m4 0h2m-8 5h2m4 0h2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg></div>
              <div><h3>Apple Calendar &amp; Reminders</h3><p>Bring selected plans to your Apple devices with permission.</p></div>
            </article>
            <article data-reveal>
              <div className="essential-icon"><svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 4 25 7.5v8.4c0 5.2-4 9.5-9 12-5-2.5-9-6.8-9-12V7.5L16 4Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/><path d="m12 16 3 3 5.5-6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
              <div><h3>Local-first by design</h3><p>Your workspace stays on your Mac. No account is needed for basic use.</p></div>
            </article>
          </div>
          </div>
        </section>
      </main>
      <footer className="brand-footer">
        <a className="wordmark footer-giant" href="#top" aria-label="Momentum home">momentum<span>.</span></a>
        <span className="footer-note">Made for the days that matter.</span>
        <div className="footer-links">
          <SupportPanel />
          <a href={developerGitHub} target="_blank" rel="noreferrer" aria-label="Developer GitHub"><Glyph name="github" /> Developer GitHub</a>
          <a href={developerX} target="_blank" rel="noreferrer" aria-label="Developer on X"><Glyph name="x" /> Developer X</a>
        </div>
      </footer>
    </>
  );
}
