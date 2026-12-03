import { z } from 'zod';
import { guestMessagePageSize } from '@/lib/event-photos/constants';
import { readyGuestMatches } from '@/lib/event-photos/recognition';
import { dbRequired, dbResult, ownedEvent, photoActor, PhotoError, photoFailure, photoJson, sharedEvent, type PhotoDb } from '@/lib/event-photos/server';
import { guestWhatsAppUrl } from '@/lib/event-photos/share-url';
import { manualGuestPhotoLink, whatsappGuestLinksEnabled } from '@/lib/event-photos/whatsapp';

type Context = { params: Promise<{ id: string }> };
const registrationInput = z.object({ id: z.string().regex(/^[a-f0-9]{64}$/) });

async function guestListAccess({ params }: Context) {
  const { db, user } = await photoActor();
  const event = await ownedEvent(db, (await params).id, user.id, false);
  if (event.deleting) throw new PhotoError('This event is being deleted.', 409);
  return { db, event };
}

function optedInGuest(db: PhotoDb, eventId: string) {
  return db.from('photo_guest_registrations').select('token_hash,guest_name,phone,selfie_jpeg')
    .eq('event_id', eventId).gt('expires_at', new Date().toISOString()).not('whatsapp_opted_in_at', 'is', null);
}

export async function GET(request: Request, context: Context) {
  try {
    const { db, event } = await guestListAccess(context);
    const requested = Number(new URL(request.url).searchParams.get('page') ?? 0);
    const page = Number.isSafeInteger(requested) && requested >= 0 && requested < 1_000_000 ? requested : 0;
    const first = page * guestMessagePageSize;
    const response = await db.from('photo_guest_registrations')
      .select('token_hash,guest_name,phone,whatsapp_opted_in_at,whatsapp_sent_at', { count: 'exact' })
      .eq('event_id', event.id).gt('expires_at', new Date().toISOString())
      .order('consent_at', { ascending: false }).order('token_hash').range(first, first + guestMessagePageSize - 1);
    const rows = response.status === 416 ? [] : dbRequired(response);
    return photoJson({
      guests: rows.map(row => ({
        id: row.token_hash, name: row.guest_name,
        phone: row.whatsapp_opted_in_at ? row.phone : row.phone.replace(/\D/g, '').slice(-4),
        optedIn: !!row.whatsapp_opted_in_at, notified: !!row.whatsapp_sent_at,
        chatUrl: row.whatsapp_opted_in_at ? guestWhatsAppUrl(row.phone) : null,
      })),
      total: response.count ?? 0,
      messagingConfigured: whatsappGuestLinksEnabled(),
    });
  } catch (error) {
    return photoFailure(error);
  }
}

export async function POST(request: Request, context: Context) {
  try {
    const { db, event } = await guestListAccess(context);
    if (!whatsappGuestLinksEnabled()) throw new PhotoError('Set WHATSAPP_LINK_SECRET and the public HTTPS site URL to enable guest messages.', 503);
    const input = registrationInput.safeParse(await request.json());
    if (!input.success) throw new PhotoError('Invalid guest.');
    if (!event.sharing_enabled || event.face_search_enabled === false) {
      throw new PhotoError('Turn on guest sharing and face search before preparing a message.', 409);
    }
    await sharedEvent(db, event.share_token);
    const guest = dbResult(await optedInGuest(db, event.id).eq('token_hash', input.data.id).maybeSingle());
    if (!guest) throw new PhotoError('This guest registration has expired or was removed.', 404);
    const chatUrl = guestWhatsAppUrl(guest.phone);
    if (!chatUrl) {
      throw new PhotoError('This guest needs to register with a WhatsApp number that includes the country code.', 409);
    }
    const indexed = dbRequired(await db.from('event_photos').select('id').eq('event_id', event.id)
      .eq('status', 'ready').gt('face_count', 0).limit(1));
    if (!indexed.length) throw new PhotoError('Upload photos and wait for face indexing to finish.', 409);
    const matches = await readyGuestMatches(db, event.id, guest.selfie_jpeg, AbortSignal.timeout(10_000), true);
    if (!matches.length) throw new PhotoError('No matching photos are ready for this guest yet.', 409);

    const [current, active] = await Promise.all([
      sharedEvent(db, event.share_token),
      db.from('photo_guest_registrations').select('token_hash').eq('event_id', event.id)
        .eq('token_hash', guest.token_hash).gt('expires_at', new Date().toISOString()).not('whatsapp_opted_in_at', 'is', null).maybeSingle(),
    ]);
    if (!dbResult(active)) throw new PhotoError('This guest registration has expired or was removed.', 404);
    const link = manualGuestPhotoLink(current.share_token, guest.token_hash);
    if (!link) throw new PhotoError('Guest links are temporarily unavailable.', 503);
    const action = current.guest_downloads_enabled === false ? 'View' : 'View and download';
    const message = 'Hi ' + guest.guest_name + ', your PIC PRO photos from ' + current.title + ' are ready. ' +
      action + ' your matching photos using this private link:\n' + link;
    const whatsappUrl = chatUrl + '?text=' + encodeURIComponent(message);
    return photoJson({ id: guest.token_hash, message, whatsappUrl });
  } catch (error) {
    return photoFailure(error);
  }
}
