'use client';

import {useEffect, useRef, useState} from 'react';
import {amountInCents, checkoutLink} from '../lib/support';

const amounts = ['1', '5', '10'];
const money = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', maximumFractionDigits: 2});

function Heart({size = 18}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.8 6.4a4.8 4.8 0 0 0-6.8 0L12 8.3l-2-1.9a4.8 4.8 0 0 0-6.8 6.8L12 22l8.8-8.8a4.8 4.8 0 0 0 0-6.8Z" transform="translate(0 -1)"/></svg>;
}

export default function SupportPanel() {
  const button = useRef(null), dialog = useRef(null), customInput = useRef(null);
  const pendingDownload = useRef(null);
  const [downloadHref, setDownloadHref] = useState(null);
  const beforeDownload = Boolean(downloadHref);
  const [choice, setChoice] = useState('5');
  const [custom, setCustom] = useState('');
  const [wasEdited, setWasEdited] = useState(false);
  const cents = amountInCents(choice === 'custom' ? custom : choice);
  const link = checkoutLink(choice);
  const ready = Boolean(link && cents !== null);
  const invalid = choice === 'custom' && wasEdited && cents === null;

  function open(amount, download = null) {
    pendingDownload.current = download;
    setDownloadHref(download?.href || null);
    const preselected = amountInCents(amount);
    const preset = amounts.find(n => Number(n) * 100 === preselected);
    setChoice(preset || (preselected ? 'custom' : '5'));
    setCustom(preselected && !preset ? String(preselected / 100) : '');
    setWasEdited(false);
    if (!dialog.current?.open) dialog.current?.showModal();
    return Boolean(dialog.current?.open);
  }

  useEffect(() => {
    function fromLink() {
      if (window.location.hash === '#support') {
        open(new URLSearchParams(window.location.search).get('supportAmount'));
      } else if (dialog.current?.open && !pendingDownload.current) dialog.current.close();
    }
    function beforeInstall(event) {
      const {anchor, href} = event.detail || {};
      if (!(anchor instanceof HTMLAnchorElement) || anchor.href !== href || !anchor.classList.contains('download')) return;
      // The URL comes from the existing verified release resolver, never
      // from a query parameter or an amount entered in this dialog.
      if (open(null, {anchor, href})) event.preventDefault();
    }
    fromLink();
    window.addEventListener('hashchange', fromLink);
    window.addEventListener('momentum:download-support', beforeInstall);
    return () => {
      window.removeEventListener('hashchange', fromLink);
      window.removeEventListener('momentum:download-support', beforeInstall);
    };
  }, []);

  function didClose() {
    // Native close events arrive asynchronously; ignore a previous close
    // if the supporter has already reopened the dialog.
    if (dialog.current?.open) return;
    const download = pendingDownload.current;
    // Close/Escape/backdrop cancel the offer without initiating a download.
    // The visible download link is the only continuation action.
    pendingDownload.current = null;
    setDownloadHref(null);
    if (window.location.hash === '#support') {
      const url = new URL(window.location.href);
      url.hash = '';
      url.searchParams.delete('supportAmount');
      window.history.replaceState(window.history.state, '', url.pathname + url.search);
    }
    if (download) {
      download.anchor.focus({preventScroll: true});
    } else button.current?.focus({preventScroll: true});
  }

  function select(amount) {
    setChoice(amount);
    setWasEdited(false);
    if (amount === 'custom') requestAnimationFrame(() => customInput.current?.focus());
  }

  return <>
    <button id="support" ref={button} className="support-trigger" onClick={() => open(null)} aria-haspopup="dialog">
      <Heart size={16}/> <span>Support</span>
    </button>
    <dialog ref={dialog} className="support-dialog" aria-labelledby="support-title" aria-describedby="support-description" onClose={didClose} onClick={event => {
      if (event.target !== event.currentTarget) return;
      const r = event.currentTarget.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) event.currentTarget.close();
    }} data-native-scroll>
      <button className="support-close" aria-label={beforeDownload ? "Cancel download" : "Close support"} onClick={() => dialog.current.close()}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
      <div className="support-emblem"><Heart size={25}/></div>
      <div className="support-label"><span/> Independent project</div>
      <h2 id="support-title">Support momentum<span>.</span></h2>
      <p id="support-description">{beforeDownload ? 'Before downloading, you can optionally support the independent project. Momentum is free either way.' : 'Help keep Momentum moving. A one-time contribution is entirely optional.'}</p>
      <div className="support-options" role="group" aria-label="Contribution amount in US dollars">
        {amounts.map(n => <button key={n} type="button" className="support-option" aria-pressed={choice === n} onClick={() => select(n)}>${n}</button>)}
        <button type="button" className="support-option support-custom-option" aria-pressed={choice === 'custom'} onClick={() => select('custom')}>Custom</button>
      </div>
      {choice === 'custom' && <div className="support-custom">
        <label htmlFor="support-amount">Your amount <small>USD</small></label>
        <div className="support-currency"><span aria-hidden="true">$</span><input id="support-amount" inputMode="decimal" autoComplete="off" type="text" maxLength={8} ref={customInput} value={custom} placeholder="0.00" onChange={event => {setCustom(event.target.value); setWasEdited(true);}} onBlur={() => setWasEdited(true)} aria-invalid={invalid} aria-describedby={invalid ? 'support-error' : undefined}/></div>
        {invalid && <span id="support-error" role="status">Enter an amount from $1 to $10,000, with up to two decimals.</span>}
      </div>}
      <div className="support-checkout-status" role="status"><span className="support-status-dot"/>{link ? (choice === 'custom' ? 'Confirm your amount on the hosted checkout.' : 'Continue to the hosted checkout.') : 'Payments aren’t set up yet. No money will be charged.'}</div>
      <div className="support-actions">
        {ready ? <a href={link} className="support-pay" target="_blank" rel="noopener noreferrer">{choice === 'custom' ? 'Open checkout' : `Contribute ${money.format(cents / 100)}`}<span aria-hidden="true">↗</span></a> : <button className="support-pay" type="button" disabled>{link ? 'Choose a valid amount' : 'Payments coming soon'}<span aria-hidden="true">↗</span></button>}
        {beforeDownload ? <a className="support-skip" href={downloadHref} onClick={event => {
          if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
            // Wait until the browser has dispatched the real link navigation.
            const active = pendingDownload.current;
            setTimeout(() => {
              if (pendingDownload.current === active && dialog.current?.open) dialog.current.close();
            }, 120);
          }
        }}>Skip and download</a> : <button className="support-skip" type="button" onClick={() => dialog.current.close()}>Not now</button>}
      </div>
      <p className="support-footnote">{beforeDownload ? "No contribution is required to download Momentum." : "Momentum is available without a donation."}</p>
    </dialog>
  </>;
}
