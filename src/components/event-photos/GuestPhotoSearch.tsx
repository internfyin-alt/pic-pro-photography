'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { consentVersion, guestAccessKeyPattern, guestRegistrationDays, maxSelfieBytes, photoMimeTypes, whatsappConsentVersion } from '@/lib/event-photos/constants';
import { photoMessage, photoRequest, startDownload } from '@/lib/event-photos/client';
import styles from '@/app/photo-sharing/sharing.module.css';
import GuestSelfie from './GuestSelfie';

type Result = {
  status: 'found';
  session: string;
  expiresAt: string;
  registrationExpiresAt: string;
  photos: { id: string; name: string; size: number; previewUrl?: string }[];
};
type DownloadFile = { id: string; name: string; url: string };
type MatchStatus = (Result | { status: 'waiting'; registrationExpiresAt: string }) & { whatsappOptedIn: boolean };

async function prepareSelfie(file: File) {
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Unable to prepare this selfie on your device.');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const photo = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', .82));
    if (!photo || photo.size > maxSelfieBytes) throw new Error('Choose a selfie under 3 MB.');
    return photo;
  } finally {
    image.close();
  }
}

export default function GuestPhotoSearch({ token, downloadsEnabled, whatsappEnabled }: {
  token: string; downloadsEnabled: boolean; whatsappEnabled: boolean;
}) {
  const endpoint = '/api/event-guest/' + token;
  const [selfie, setSelfie] = useState<Blob>();
  const [result, setResult] = useState<Result>();
  const [personalLink, setPersonalLink] = useState<string>();
  const [linkExpiresAt, setLinkExpiresAt] = useState<string>();
  const [loadingLink, setLoadingLink] = useState(true);
  const [whatsappOptedIn, setWhatsAppOptedIn] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const [preview, setPreview] = useState<{ url: string; name: string }>();
  const [busy, setBusy] = useState(false);
  const [expired, setExpired] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const operationInProgress = useRef(false);

  useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => setExpired(true), Math.max(0, Date.parse(result.expiresAt) - Date.now()));
    return () => window.clearTimeout(timer);
  }, [result]);

  const run = useCallback(async (callback: () => Promise<void>, background = false) => {
    if (operationInProgress.current) return;
    operationInProgress.current = true;
    setBusy(true);
    if (!background) setStatus('');
    try {
      await callback();
    } catch (error) {
      if (!background) setStatus(photoMessage(error));
    } finally {
      operationInProgress.current = false;
      setBusy(false);
    }
  }, []);

  const findMatches = useCallback(async (accessKey: string, preserveSelection = false) => {
    const matches = await photoRequest<MatchStatus>(endpoint, 'POST', { action: 'find', accessKey });
    setLinkExpiresAt(matches.registrationExpiresAt);
    setWhatsAppOptedIn(matches.whatsappOptedIn);
    setWaiting(matches.status === 'waiting');
    setResult(matches.status === 'found' ? matches : undefined);
    setExpired(false);
    const matchesById = new Set(matches.status === 'found' ? matches.photos.map(photo => photo.id) : []);
    setSelected(previous => preserveSelection ? previous.filter(id => matchesById.has(id)) : []);
  }, [endpoint]);

  const searchActive = waiting || (!!result && !expired);
  useEffect(() => {
    if (!personalLink || !linkExpiresAt || !searchActive) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() < Date.parse(linkExpiresAt) && !dialog.current?.open) {
        void run(() => findMatches(personalLink, true), true);
      }
    }, 60_000 + Math.random() * 30_000);
    return () => window.clearInterval(timer);
  }, [findMatches, linkExpiresAt, personalLink, run, searchActive]);

  const loadedLink = useRef(false);
  useEffect(() => {
    if (loadedLink.current) return;
    loadedLink.current = true;
    const accessKey = new URLSearchParams(window.location.hash.slice(1)).get('access');
    setLoadingLink(false);
    if (!accessKey || !guestAccessKeyPattern.test(accessKey)) return;
    setPersonalLink(accessKey);
    void run(() => findMatches(accessKey));
  }, [findMatches, run]);

  function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selfie || busy) {
      if (!busy) setStatus('Take a selfie first.');
      return;
    }
    const form = new FormData(event.currentTarget);
    if (whatsappEnabled) form.set('whatsappConsent', whatsappConsentVersion);
    void run(async () => {
      let photo = selfie;
      if (selfie instanceof File) {
        try {
          photo = await prepareSelfie(selfie);
        } catch {
          if (!photoMimeTypes.includes(selfie.type) || selfie.size > maxSelfieBytes) {
            throw new Error('Choose a readable JPG, PNG or WebP selfie under 3 MB, or take a new selfie.');
          }
        }
      }
      form.set('selfie', photo, 'selfie.' + (photo.type === 'image/png' ? 'png' : photo.type === 'image/webp' ? 'webp' : 'jpg'));
      const registration = await photoRequest<{ accessKey: string; expiresAt: string; searchReady?: boolean }>(endpoint, 'POST', form);
      window.history.replaceState(null, '', '#access=' + registration.accessKey);
      setPersonalLink(registration.accessKey);
      setLinkExpiresAt(registration.expiresAt);
      setWhatsAppOptedIn(form.get('whatsappConsent') === whatsappConsentVersion);
      setSelfie(undefined);
      if (registration.searchReady === false) {
        setWaiting(true);
        setStatus('Your registration is saved.');
        return;
      }
      setStatus('Your registration is saved. Checking for matching photos…');
      try {
        await findMatches(registration.accessKey);
        setStatus('Your registration is saved.');
      } catch (error) {
        setStatus('Registration saved. ' + photoMessage(error));
      }
    });
  }

  function requestWhatsApp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!personalLink || busy) return;
    const phone = new FormData(event.currentTarget).get('phone');
    void run(async () => {
      await photoRequest(endpoint, 'POST', { action: 'whatsapp-opt-in', accessKey: personalLink, phone });
      setWhatsAppOptedIn(true);
      setStatus('Your WhatsApp request was saved.');
    });
  }

  function forget() {
    if (!personalLink || !window.confirm('Delete your saved selfie, registration details, and personal photo link?')) return;
    void run(async () => {
      await photoRequest(endpoint, 'POST', { action: 'forget', accessKey: personalLink });
      window.history.replaceState(null, '', window.location.pathname);
      dialog.current?.close();
      setPersonalLink(undefined);
      setLinkExpiresAt(undefined);
      setWhatsAppOptedIn(false);
      setResult(undefined);
      setWaiting(false);
      setExpired(false);
      setSelected([]);
      setStatus('Your registration was deleted.');
    });
  }

  function accessPhoto(id: string, name: string, download: boolean) {
    if (!result) return;
    void run(async () => {
      const item = await photoRequest<{ url: string }>(endpoint, 'POST', { session: result.session, action: download ? 'download' : 'preview', photoId: id });
      if (download) startDownload(item.url);
      else { setPreview({ url: item.url, name }); dialog.current?.showModal(); }
    });
  }

  function zip(ids: string[]) {
    if (!result || !ids.length) return;
    void run(async () => {
      const chosen = result.photos.filter(photo => ids.includes(photo.id));
      const size = chosen.reduce((total, photo) => total + photo.size, 0);
      if (size > 200 * 1024 * 1024) throw new Error('Choose photos totaling under 200 MB per ZIP, or download originals individually.');
      const { default: JSZip } = await import('jszip');
      const archive = new JSZip();
      for (let index = 0; index < chosen.length; index += 4) {
        setStatus('Preparing ' + Math.min(index + 4, chosen.length) + ' of ' + chosen.length + ' photos…');
        const batch = chosen.slice(index, index + 4).map(photo => photo.id);
        const { files } = await photoRequest<{ files: DownloadFile[] }>(endpoint, 'POST', {
          action: 'batch', session: result.session, photoIds: batch,
        });
        if (files.length !== batch.length) throw new Error('One of these photos is no longer available.');
        await Promise.all(files.map(async file => {
          const response = await fetch(file.url, { referrerPolicy: 'no-referrer', cache: 'no-store' });
          if (!response.ok) throw new Error('A photo could not be downloaded. Please try again.');
          const name = file.id.slice(0, 8) + '-' + file.name.replace(/[\\/]/g, '_');
          archive.file(name, await response.blob());
        }));
      }
      const url = URL.createObjectURL(await archive.generateAsync({ type: 'blob' }));
      startDownload(url, 'picpro-event-photos.zip');
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setStatus('ZIP download started.');
    });
  }

  function clear() {
    if (!result) return;
    void run(async () => {
      await photoRequest(endpoint, 'POST', { action: 'clear', session: result.session });
      dialog.current?.close();
      setResult(undefined);
      setExpired(false);
      setSelected([]);
      setStatus('Search session ended.');
    });
  }

  return <>
    {!loadingLink && !personalLink && <form onSubmit={register} className={styles.narrow + ' ' + styles.card + ' ' + styles.stack}>
      <h2>Register for your event photos</h2>
      <p>Save your personal link and return after the photographer uploads the photos.</p>
      <label><span>Full name</span><input name="name" className="field" autoComplete="name" maxLength={100} required disabled={busy} /></label>
      <label><span>WhatsApp number</span><input name="phone" type="tel" className="field" autoComplete="tel" defaultValue="+91 " maxLength={24} required disabled={busy} /></label>
      {whatsappEnabled && <p>Enter your number after +91, or change the country code if needed. By registering, you’re asking PIC PRO to send a private WhatsApp link to this number when your matching photos are ready.</p>}
      <GuestSelfie disabled={busy} onSelect={photo => {
        setSelfie(photo);
        setStatus('');
      }} />
      <p>Use a clear selfie with one face. PIC PRO keeps your registration and selfie private for {guestRegistrationDays} days and uses Amazon Rekognition to check for matching event photos. You can delete your registration from your personal link. Face matching can include incorrect results.</p>
      <label className={styles.check}><input required name="consent" value={consentVersion} type="checkbox" disabled={busy} />I am using my own selfie and consent to storing my registration and processing my selfie for this event.</label>
      <button type="submit" className={styles.primary} disabled={busy}>
        {busy ? 'Checking selfie and registering…' : whatsappEnabled ? 'Register and request WhatsApp link' : 'Verify selfie and register'}
      </button>
      <p className={styles.registrationStatus} role="status">{status}</p>
    </form>}
    {personalLink && <section className={styles.card + ' ' + styles.stack}>
      <h2>Your personal photo link</h2>
      <p>Copy this link so you can return after the event. Keep it private. Anyone with the link can view your matches.</p>
      {linkExpiresAt && <p>Available until {new Date(linkExpiresAt).toLocaleDateString()}.</p>}
      {waiting && <p role="status">No event photos are ready for face search yet. This page checks again automatically while it’s open.</p>}
      <div className={styles.actions}>
        <button className={styles.secondary} type="button" disabled={busy} onClick={() => void run(async () => {
          await navigator.clipboard.writeText(window.location.href);
          setStatus('Personal link copied.');
        })}>Copy personal link</button>
        <button className={styles.primary} type="button" disabled={busy} onClick={() => void run(() => findMatches(personalLink))}>{busy ? 'Checking photos…' : 'Check for photos'}</button>
        <button className={styles.secondary} type="button" disabled={busy} onClick={forget}>Delete registration</button>
      </div>
      {whatsappEnabled && (whatsappOptedIn ? <p>WhatsApp photo link requested.</p> : <details className={styles.disclosure}>
        <summary>Get my photo link on WhatsApp</summary>
        <form onSubmit={requestWhatsApp} className={styles.stack}>
          <p>Enter the number you registered with, including the country code. You’re asking PIC PRO to message you a private link when your matching photos are ready.</p>
          <label><span>WhatsApp number</span><input name="phone" type="tel" className="field" autoComplete="tel"
            placeholder="+91" maxLength={24} required disabled={busy} /></label>
          <button className={styles.secondary} type="submit" disabled={busy}>Request WhatsApp photo link</button>
        </form>
      </details>)}
    </section>}
    {result && <section>
      <div className={styles.toolbar}>
        <h2>{expired ? 'Search expired' : result.photos.length + ' matching photos'}</h2>
        <button className={styles.secondary} type="button" disabled={busy} onClick={clear}>{expired ? 'Start a new search' : 'End search and clear session'}</button>
      </div>
      {!expired && <>
        {!result.photos.length && <p>No matching photos yet. This page checks for new matches automatically while it’s open.</p>}
        {downloadsEnabled && !!result.photos.length && <div className={styles.actions} style={{ marginBottom: 20 }}>
          <button className={styles.primary} type="button" disabled={busy} onClick={() => zip(result.photos.map(photo => photo.id))}>Download all</button>
          <button className={styles.secondary} type="button" disabled={busy || !selected.length} onClick={() => zip(selected)}>Download selected ({selected.length})</button>
        </div>}
        <div className={styles.gallery}>{result.photos.map(photo => <article className={styles.photoCard} key={photo.id}>
          {photo.previewUrl && <img src={photo.previewUrl} alt="" loading="lazy" referrerPolicy="no-referrer" />}
          <p>{photo.name}</p>
          {downloadsEnabled && <label className={styles.check}><input type="checkbox" checked={selected.includes(photo.id)} onChange={event => {
            const checked = event.currentTarget.checked;
            setSelected(ids => checked ? [...ids, photo.id] : ids.filter(id => id !== photo.id));
          }} />Select photo</label>}
          <div className={styles.actions}>
            <button className={styles.secondary} type="button" disabled={busy} onClick={() => accessPhoto(photo.id, photo.name, false)}>Preview</button>
            {downloadsEnabled && <button className={styles.secondary} type="button" disabled={busy} onClick={() => accessPhoto(photo.id, photo.name, true)}>Download</button>}
          </div>
        </article>)}</div>
      </>}
    </section>}
    {personalLink && <p className={styles.status} role="status">{status}</p>}
    <dialog ref={dialog} className={styles.dialog} onClose={() => setPreview(undefined)}>
      <form method="dialog"><button className={styles.secondary}>Close preview</button></form>
      {preview && <img src={preview.url} alt={preview.name} className={styles.preview} referrerPolicy="no-referrer" />}
    </dialog>
  </>;
}
