'use client';

import { useEffect, useState } from 'react';
import current from '../public/release/current.json';

const github = `https://github.com/${current.repository}`;
let releaseRequest;

function latestRelease() {
  if (!releaseRequest) releaseRequest = fetch(`https://api.github.com/repos/${current.repository}/releases?per_page=30`, {
    credentials: 'omit',
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(5000),
  }).then(response => {
    if (!response.ok) throw new Error('Release unavailable');
    return response.json();
  }).then(releases => {
    if (!Array.isArray(releases)) return current;
    for (const release of releases
      .filter(r => !r.draft && r.published_at)
      .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))) {
      const match = /^v(\d+\.\d+\.\d+)(?:[-.][A-Za-z0-9.-]+)?$/.exec(release.tag_name);
      if (!match) continue;
      const name = `Momentum-${match[1]}-macOS-arm64.dmg`;
      const asset = release.assets?.find(a => a.name === name && a.state === 'uploaded' &&
        a.size > 0 && a.browser_download_url === `${github}/releases/download/${release.tag_name}/${name}`);
      if (asset) return {
        ...current, tag: release.tag_name, version: match[1], prerelease: release.prerelease,
        visibility: 'PUBLIC', publishedAt: release.published_at,
        asset: { name, size: asset.size }
      };
    }
    return current;
  }).catch(() => current);
  return releaseRequest;
}

export function useRelease() {
  const [release, setRelease] = useState(current);
  useEffect(() => {
    if (current.visibility !== 'PUBLIC' || ['localhost', '127.0.0.1'].includes(location.hostname)) return;
    let live = true;
    latestRelease().then(value => { if (live) setRelease(value); });
    return () => { live = false; };
  }, []);
  return release;
}

export function releaseUrl(release) {
  return `${github}/releases/tag/${release.tag}`;
}

export function assetUrl(release) {
  return `${github}/releases/download/${release.tag}/${release.asset.name}`;
}

export default function ReleaseInfo({ type }) {
  const release = useRelease();
  const privateRepo = release.visibility === 'PRIVATE';
  if (type === 'hero') return <>{release.prerelease ? (privateRepo ? 'Private beta' : 'Beta') : 'Version'} {release.version} · Apple Silicon</>;
  if (type === 'requirements') return <>macOS {release.minimumMacOS}+ · Apple Silicon · {Math.round(release.asset.size / 1024 ** 2)} MB</>;
  if (type === 'availability') return <>Momentum is available {release.prerelease ? (privateRepo ? 'in private beta ' : 'in beta ') : ''}for macOS.</>;
  return <>{privateRepo ? 'GitHub access required for the private beta. ' : 'Ad-hoc signed beta. macOS may ask for approval. '}<a href={releaseUrl(release)} target="_blank" rel="noreferrer">Release notes</a>.</>;
}
