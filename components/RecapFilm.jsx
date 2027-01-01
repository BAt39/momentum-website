'use client';

import { assetPath } from '../lib/asset-path';

import EditPreview from './EditPreview';

// The daily recap is the first state of the film, not a second screenshot.
// The poster and video element never move between mounts: only the real
// recap overlay dissolves as the parent camera moves into the edit.
export default function RecapFilm({active = false}) {
  return (
    <div className="recap-film" data-film-active={active ? 'true' : 'false'}>
      <div className="recap-film-media" aria-hidden={!active} inert={!active ? true : undefined}>
        <EditPreview embedded active={active}/>
      </div>
      <div className="recap-film-graphics" aria-hidden={active}>
        <div className="recap-film-shade" aria-hidden="true"/>
        <img
          className="recap-film-stats"
          src={assetPath('/images/recap-overlay.png')}
          alt="Momentum daily recap: two completed tasks, one hour and twenty-five minutes of focus, and one note."
          draggable="false"
          decoding="async"
        />
      </div>
    </div>
  );
}
