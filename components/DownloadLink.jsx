'use client';

import { useEffect, useState } from 'react';
import { basePath } from '../lib/asset-path';
import { useRelease, assetUrl, releaseUrl } from './ReleaseInfo';

export default function DownloadLink({ children, className }) {
  const current = useRelease();
  const [localHref, setLocalHref] = useState(null);

  useEffect(() => {
    // The local preview serves the verified DMG; a public static export never does.
    if (basePath || !['localhost', '127.0.0.1'].includes(window.location.hostname)) return;
    let live = true;
    const local = '/__momentum_download/' + current.asset.name;
    fetch(local, { method: 'HEAD', cache: 'no-store' }).then(response => {
      if (live && response.ok && response.headers.get('X-Momentum-Installer') === current.tag) {
        setLocalHref(local);
      }
    }).catch(() => {});
    return () => { live = false; };
  }, [current]);

  function offerSupport(event) {
    // Preserve normal link behavior for context menus, modified clicks and
    // browsers without a hydrated contribution dialog.
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.currentTarget;
    const handled = !window.dispatchEvent(new CustomEvent('momentum:download-support', {
      cancelable: true, detail: { anchor, href: anchor.href }
    }));
    if (handled) event.preventDefault();
  }

  return <a className={className} href={localHref || (current.visibility === 'PRIVATE' ? releaseUrl(current) : assetUrl(current))} onClick={offerSupport}>{children}</a>;
}
