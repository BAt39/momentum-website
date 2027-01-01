'use client';

import { useEffect, useState } from 'react';
import current from '../public/release/current.json';
import { basePath } from '../lib/asset-path';

const github = `https://github.com/${current.repository}`;
let releaseRequest;
let fetchedAt = 0;
const cacheFor = 5 * 60 * 1000;

function versionParts(tag) {
  const match = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-beta\.([1-9]\d*))?$/.exec(tag || '');
  if (!match) return null;
  const values = [Number(match[1]), Number(match[2]), Number(match[3]), match[4] ? Number(match[4]) : Infinity];
  return values.slice(0,3).every(Number.isSafeInteger) && (!match[4] || Number.isSafeInteger(values[3])) ? values : null;
}
function compare(a, b) {
  for (let i=0; i<4; i++) { if (a[i] !== b[i]) return a[i] > b[i] ? 1 : -1; }
  return 0;
}
function newestCompatible(releases) {
  if (!Array.isArray(releases)) return current;
  const baseline = versionParts(current.tag);
  const candidates = [];
  for (const release of releases) {
    if (!release || release.draft || !release.published_at) continue;
    const parsed = versionParts(release.tag_name);
    if (!parsed || release.prerelease !== (parsed[3] !== Infinity) || (baseline && compare(parsed, baseline) < 0)) continue;
    const version = parsed.slice(0,3).join('.');
    const name = `Momentum-${version}-macOS-arm64.dmg`;
    const asset = release.assets?.find(a => a.name === name && a.state === 'uploaded' &&
      Number.isSafeInteger(a.size) && a.size > 0 && a.size <= 2_000_000_000 &&
      a.browser_download_url === `${github}/releases/download/${release.tag_name}/${name}`);
    if (!asset) continue;
    candidates.push({parsed, value: {...current, tag:release.tag_name, version, prerelease:release.prerelease,
      visibility:'PUBLIC', publishedAt:release.published_at, asset:{name,size:asset.size}}});
  }
  candidates.sort((a,b) => compare(b.parsed,a.parsed));
  return candidates[0]?.value || current;
}
function latestRelease() {
  if (!releaseRequest || Date.now() - fetchedAt > cacheFor) {
    fetchedAt = Date.now();
    releaseRequest = fetch(`https://api.github.com/repos/${current.repository}/releases?per_page=30`, {
      credentials:'omit', headers:{Accept:'application/vnd.github+json'}, signal:AbortSignal.timeout(6000),
    }).then(response => {
      if (!response.ok) throw new Error('Release unavailable');
      return response.json();
    }).then(newestCompatible).catch(() => {
      fetchedAt = 0;
      return current;
    });
  }
  return releaseRequest;
}
export function useRelease() {
  const [release, setRelease] = useState(current);
  useEffect(() => {
    if (current.visibility !== 'PUBLIC' || !basePath) return;
    let live = true;
    const refresh = () => latestRelease().then(value => {
      if (live) setRelease(previous => compare(versionParts(value.tag),versionParts(previous.tag)) >= 0 ? value : previous);
    });
    const visible = () => { if (!document.hidden) refresh(); };
    refresh();
    document.addEventListener('visibilitychange', visible);
    const timer=setInterval(visible,cacheFor);
    return () => {live=false;clearInterval(timer);document.removeEventListener('visibilitychange',visible);};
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
