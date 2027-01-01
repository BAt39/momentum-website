import { assetPath } from '../lib/asset-path';
import RecapFilm from './RecapFilm';

const art = assetPath('/images/motion/');

function Plan() {
  return <div className="motion-object plan-object">
    <div className="plan-next motion-plate">
      <img src={art + 'plan-next.png'} alt="Finish the product film — next move and focus action" draggable="false"/>
      <span className="plan-action-ring" aria-hidden="true"/>
      <svg className="demo-cursor" viewBox="0 0 24 28" aria-hidden="true"><path d="M2 2 21 18l-9-1 4 9-4 1-4-9-6 7Z" stroke="#101412" strokeWidth="1.5" strokeLinejoin="round" fill="#ecf1ed"/></svg>
    </div>
    <div className="plan-row motion-plate">
      <img src={art + 'plan-task.png'} alt="Today's plan: Finish the product film, Momentum, December 31" draggable="false"/>
    </div>
  </div>;
}

function Capture() {
  return <div className="motion-object capture-object">
    <div className="note-entry motion-plate">
      <img src={art + 'notes-entry.png'} alt="Ideas for the next release" draggable="false"/>
    </div>
    <div className="note-editor motion-plate">
      <div className="note-header">
        <h3>Ideas for the next release</h3>
        <span className="note-folder">No folder <span aria-hidden="true">⌄</span></span>
      </div>
      <img className="note-tools" src={art + 'notes-toolbar.png'} alt="Momentum's formatting toolbar" draggable="false"/>
      <div className="note-writing">
        <div className="note-line">Make the first run effortless.</div>
        <div className="note-line note-math">2<sup>2</sup> + <span className="note-fraction"><span>3</span><span>5</span></span></div>
        <div className="note-line"><strong>Ship the essentials first.</strong><span className="note-caret" aria-hidden="true"/></div>
      </div>
    </div>
  </div>;
}

function Focus() {
  return <div className="motion-object focus-object">
    <div className="focus-demonstration motion-plate">
      <img src={art + 'focus-panel.png'} draggable="false" alt="Momentum focus timer, 25 minute session"/>
      <div className="focus-animation-clock" aria-hidden="true"><span className="tick-one">24:59</span><span className="tick-two">24:58</span></div>
      <span className="focus-start-ring" aria-hidden="true"/>
      <span className="focus-running-status" aria-hidden="true"><i/>FOCUSING</span>
      <span className="focus-running-button" aria-hidden="true">Ⅱ&nbsp; Pause</span>
      <span className="focus-running-elapsed" aria-hidden="true"><span className="elapsed-one">Elapsed 0:01</span><span className="elapsed-two">Elapsed 0:02</span></span>
    </div>
  </div>;
}

function Earn({filmActive}) {
  return <div className="motion-object earn-object">
    <div className="earn-recap motion-plate">
      <RecapFilm active={filmActive} />
    </div>
    <div className="earn-completion motion-plate">
      <img src={art + 'plan-complete.png'} alt="You completed your plan — 2 done, 100 percent" draggable="false"/>
    </div>
  </div>;
}

export default function ProductMotion({index, filmActive=false}) {
  return [<Plan key="plan"/>,<Capture key="capture"/>,<Focus key="focus"/>,<Earn key="earn" filmActive={filmActive}/>][index];
}
