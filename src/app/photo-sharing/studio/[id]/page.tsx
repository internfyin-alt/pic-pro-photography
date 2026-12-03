import Link from 'next/link';
import { Suspense } from 'react';
import { Camera, ChevronLeft } from 'lucide-react';
import QRCode from 'qrcode';
import { redirect } from 'next/navigation';
import EventManager from '@/components/event-photos/EventManager';
import AlbumFlipbook from '@/components/event-photos/AlbumFlipbook';
import { eventPhotoList, ownedEvent, photoActor, PhotoError, signedPhoto, type PhotoDb, type PhotoEvent } from '@/lib/event-photos/server';
import { guestShareUrl, whatsappShareUrl } from '@/lib/event-photos/share-url';
import styles from '../../sharing.module.css';
import StudioFrame, { studioHref } from '../StudioFrame';
import studio from '../Studio.module.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Manage Event Photos', robots: { index: false }, referrer: 'no-referrer' };

async function EventCover({ db, id }: { db: PhotoDb; id: string }) {
  const result = await db.from('event_photos').select('*').eq('event_id', id)
    .eq('status', 'ready').order('created_at').order('id').limit(1).maybeSingle();
  const url = result.data ? await signedPhoto(db, result.data).catch(() => undefined) : undefined;
  return url ? <img src={url} alt="" referrerPolicy="no-referrer" /> : <Camera size={37} aria-hidden="true" />;
}

async function EventCount({ db, id, type }: { db: PhotoDb; id: string; type: 'registrations' | 'searches' }) {
  const response = await (type === 'registrations'
    ? db.from('photo_guest_registrations').select('token_hash', { count: 'exact', head: true })
        .eq('event_id', id).gt('expires_at', new Date().toISOString())
    : db.from('photo_audit').select('id', { count: 'exact', head: true }).eq('event_id', id).eq('action', 'guest.search'));
  return response.error ? 'Unavailable' : response.count ?? 0;
}

async function EventActivity({ db, id }: { db: PhotoDb; id: string }) {
  const { data, error } = await db.from('photo_audit').select('id,action,result_count,created_at')
    .eq('event_id', id).order('created_at', { ascending: false }).limit(20);
  if (error) return <p>Event activity is temporarily unavailable.</p>;
  if (!data.length) return <p>No activity yet.</p>;
  return <ul className={styles.photoList}>{data.map(entry => <li className={styles.photoRow} key={entry.id}>
    <span>{entry.action.replaceAll('.', ' ').replaceAll('_', ' ')}{entry.result_count === null ? '' : ' · ' + entry.result_count + ' photos'}</span>
    <time dateTime={entry.created_at}>{entry.created_at.slice(0, 10)}</time>
  </li>)}</ul>;
}

async function EventWorkspace({ db, event, admin, section }: { db: PhotoDb; event: PhotoEvent; admin: boolean; section?: string }) {
  const url = event.deleting ? null : guestShareUrl(event.share_token);
  const [qr, initialList] = await Promise.all([
    url ? QRCode.toDataURL(url, { width: 440, margin: 3, errorCorrectionLevel: 'M' }) : null,
    event.deleting ? undefined : eventPhotoList(db, event.id, 0, 'all').catch(() => undefined),
  ]);
  return <EventManager
    key={event.id}
    id={event.id}
    title={event.title}
    eventType={event.event_type}
    eventDate={event.event_date ?? ''}
    enabled={event.sharing_enabled}
    deleting={event.deleting}
    share={url && qr ? { url, qr, whatsappUrl: whatsappShareUrl(url, event.title) } : null}
    initialList={initialList}
    initialSection={section}
    admin={admin}
    cover={!event.deleting && <Suspense fallback={<Camera size={37} aria-hidden="true" />}><EventCover db={db} id={event.id} /></Suspense>}
    searches={!event.deleting && <Suspense fallback="Loading…"><EventCount db={db} id={event.id} type="searches" /></Suspense>}
    registrations={!event.deleting && <Suspense fallback="Loading…"><EventCount db={db} id={event.id} type="registrations" /></Suspense>}
    activity={!event.deleting && <details className={studio.eventActivity + ' ' + styles.disclosure}>
      <summary>Recent event activity</summary>
      <Suspense fallback={<p>Loading activity…</p>}><EventActivity db={db} id={event.id} /></Suspense>
    </details>}
    gallerySettings={{ guestDownloadsEnabled: event.guest_downloads_enabled !== false, faceSearchEnabled: event.face_search_enabled !== false }}
  />;
}

export default async function ManageEvent({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ view?: string; section?: string }>;
}) {
  const query = await searchParams;
  let data;
  try {
    const actor = await photoActor();
    const event = await ownedEvent(actor.db, (await params).id, actor.user.id, actor.admin);
    const isOtherOwnerAdmin = actor.admin && actor.user.id !== event.owner_id;
    const name = actor.owner?.name || actor.user.email;
    if (query.view === 'album' && !event.deleting) {
      return <StudioFrame active="album" name={name} canManage={!isOtherOwnerAdmin}>
        <main className={studio.main}>
          <Link className={studio.textLink} href={isOtherOwnerAdmin ? '/admin/photo-sharing' : studioHref('album')}>
            {isOtherOwnerAdmin ? 'Back to administration' : 'Back to albums'}
          </Link>
          <h1>{event.title}</h1>
          <AlbumFlipbook eventId={event.id} />
        </main>
      </StudioFrame>;
    }
    data = { db: actor.db, event, admin: isOtherOwnerAdmin, name };
  } catch (error) {
    if (error instanceof PhotoError && error.status === 401) redirect('/photo-sharing/login');
    return <StudioFrame active="events"><main className={studio.main}>
      <div className={studio.panel + ' ' + studio.formPanel}>
        <h1>Event photos</h1><p role="alert">{error instanceof PhotoError ? error.message : 'Unable to open this event.'}</p>
        <Link className={studio.secondary} href={studioHref('events')}>Back to events</Link>
      </div>
    </main></StudioFrame>;
  }

  return <StudioFrame active="events" name={data.name} canManage={!data.admin} eventWorkspace>
    <main className={studio.galleryMain}>
      <Link className={studio.galleryBack} href={data.admin ? '/admin/photo-sharing' : studioHref('events')}>
        <ChevronLeft size={18} aria-hidden="true" /> {data.admin ? 'Back to administration' : 'All Galleries'}
      </Link>
      <div className={studio.galleryHeading}>
        <div><h1>{data.event.title}</h1><p>{[data.event.event_type, data.event.event_date].filter(Boolean).join(' · ')}</p></div>
      </div>
      <div className={styles.shell + ' ' + studio.eventManager}>
        <Suspense fallback={<p role="status">Loading event photos…</p>}>
          <EventWorkspace db={data.db} event={data.event} admin={data.admin} section={query.section} />
        </Suspense>
      </div>
    </main>
  </StudioFrame>;
}
