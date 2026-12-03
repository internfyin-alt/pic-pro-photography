'use client';

import { useEffect, useState } from 'react';
import { guestMessagePageSize } from '@/lib/event-photos/constants';
import { photoMessage, photoRequest } from '@/lib/event-photos/client';
import styles from '@/app/photo-sharing/sharing.module.css';
import studio from '@/app/photo-sharing/studio/Studio.module.css';

type Guest = { id: string; name: string; phone: string; optedIn: boolean; notified: boolean; chatUrl: string | null };
type GuestList = { guests: Guest[]; total: number; messagingConfigured: boolean };
type Draft = { id: string; message: string; whatsappUrl: string };

export default function GuestMessages({ eventId, sharingEnabled, downloadsEnabled }: {
  eventId: string; sharingEnabled: boolean; downloadsEnabled: boolean;
}) {
  const endpoint = '/api/photo-events/' + eventId + '/guests';
  const [page, setPage] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [list, setList] = useState<GuestList>();
  const [loading, setLoading] = useState(true);
  const [preparing, setPreparing] = useState<string>();
  const [draft, setDraft] = useState<Draft>();
  const [status, setStatus] = useState('');

  useEffect(() => {
    let cancelled = false;
    void photoRequest<GuestList>(endpoint + '?page=' + page, 'GET').then(result => {
      if (!cancelled) setList(result);
    }).catch(error => {
      if (!cancelled) setStatus(photoMessage(error));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [endpoint, page, refresh]);

  function load(nextPage: number) {
    setStatus('');
    setDraft(undefined);
    setList(undefined);
    setLoading(true);
    setPage(nextPage);
    setRefresh(value => value + 1);
  }

  async function prepareMessage(guest: Guest) {
    setPreparing(guest.id);
    setDraft(undefined);
    setStatus('');
    try {
      const message = await photoRequest<Draft>(endpoint, 'POST', { id: guest.id });
      setDraft(message);
      setStatus('Photo message ready. Select Open WhatsApp with message to review and send it.');
    } catch (error) {
      setStatus(guest.name + ' — ' + photoMessage(error));
    } finally {
      setPreparing(undefined);
    }
  }

  return <>
    <div className={studio.eventSectionHeader}>
      <h2>WhatsApp messages</h2>
      <button type="button" className={styles.secondary} disabled={loading || !!preparing} onClick={() => load(0)}>Refresh guests</button>
    </div>
    <p>Open a guest’s chat directly, or prepare a message with their private photo link when matches are ready.</p>
    {!sharingEnabled && <p><a href="#studio-sharing">Turn on guest sharing</a> to prepare messages.</p>}
    {!downloadsEnabled && <p>Guests can view their matches. Enable downloads in <a href="#studio-details">Basic details</a> to let them save photos.</p>}
    {loading && <p role="status">Loading guests…</p>}
    {status && <p role="status">{status}</p>}
    {list && !list.messagingConfigured && <p>Set WHATSAPP_LINK_SECRET and the public HTTPS site URL to enable WhatsApp messages.</p>}
    {list && !list.guests.length && <p>{page ? 'There are no active registrations on this page.' : 'No guests have registered for this gallery yet.'}</p>}
    {list?.guests.some(guest => !guest.optedIn) && <p>Guests who registered without requesting WhatsApp delivery can request it from their personal photo link.</p>}
    {list && list.total > 0 && <>
      <ul className={studio.messageGuests}>
        {list.guests.map(guest => <li key={guest.id}>
          <div className={studio.messageGuestRow}>
            <div><strong>{guest.name}</strong><small>{guest.optedIn
              ? guest.phone + (guest.notified ? ' · Automatic alert sent' : '')
              : 'Number ending in ' + guest.phone + ' · WhatsApp link not requested'}</small></div>
            {guest.chatUrl && <div className={styles.actions}>
              <a href={guest.chatUrl} rel="noreferrer" className={styles.secondary}>WhatsApp guest</a>
              <button type="button" className={styles.secondary} disabled={!sharingEnabled || !list.messagingConfigured || !!preparing}
                onClick={() => void prepareMessage(guest)}>
                {preparing === guest.id ? 'Checking for matches…' : 'Prepare photo message'}
              </button>
            </div>}
            {guest.optedIn && !guest.chatUrl && <small>Ask this guest to register again with their full WhatsApp number and country code.</small>}
          </div>
          {draft?.id === guest.id && sharingEnabled && <div className={studio.messageDraft}>
            <p>{draft.message}</p>
            <div className={styles.actions}>
              <a href={draft.whatsappUrl} rel="noreferrer" className={styles.primary}>Open WhatsApp with message</a>
              <button type="button" className={styles.secondary} onClick={async () => {
                try {
                  await navigator.clipboard.writeText(draft.message);
                  setStatus('Message copied.');
                } catch {
                  setStatus('Could not copy the message. Select the message text to copy it.');
                }
              }}>Copy message</button>
            </div>
          </div>}
        </li>)}
      </ul>
      <div className={styles.actions}>
        {page > 0 && <button type="button" className={styles.secondary} disabled={!!preparing} onClick={() => load(page - 1)}>Previous</button>}
        {(page + 1) * guestMessagePageSize < list.total && <button type="button" className={styles.secondary} disabled={!!preparing} onClick={() => load(page + 1)}>Next</button>}
      </div>
    </>}
  </>;
}
