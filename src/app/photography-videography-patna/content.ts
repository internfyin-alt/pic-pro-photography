import { images, portfolio } from '@/lib/content';

export const path = '/photography-videography-patna';
export const pageName = 'Photography & Videography in Patna';
export const phones = [
  { label: '+91 93340 08028', href: 'tel:+919334008028' },
  { label: '+91 73660 30490', href: 'tel:+917366030490' },
] as const;
export const whatsapp = 'https://wa.me/917366030490';

const alt = {
  hero: 'A wedding couple holding a bouquet in warm backlight',
  wedding: 'A wedding couple embracing on a rocky shore',
  portrait: 'A garden wedding aisle lined with white chairs',
  engagement: 'A couple holding hands beneath white balloons',
  prewedding: 'A floral arch draped in white fabric outdoors',
  couple: 'Two rings resting among pale flowers',
  birthday: 'Colourful balloons with ribbons at a celebration',
  cinematic: 'A film camera and lenses against a dark backdrop',
} as const;

export const visual = {
  hero: { photo: images.hero, alt: alt.hero },
  wedding: { photo: images.wedding, alt: alt.wedding },
  portrait: { photo: images.portrait, alt: alt.portrait },
  engagement: { photo: images.engagement, alt: alt.engagement },
  prewedding: { photo: images.prewedding, alt: alt.prewedding },
  couple: { photo: images.couple, alt: alt.couple },
  birthday: { photo: images.birthday, alt: alt.birthday },
  cinematic: { photo: images.cinematic, alt: alt.cinematic },
};

export const filters = ['All', 'Wedding', 'Pre-Wedding', 'Birthday', 'Engagement', 'Candid', 'Cinematic Films'] as const;
export type Filter = (typeof filters)[number];
type Category = Exclude<Filter, 'All'>;

const galleryDetails = [
  { key: 'wedding', category: 'Wedding' },
  { key: 'prewedding', category: 'Pre-Wedding' },
  { key: 'birthday', category: 'Birthday' },
  { key: 'engagement', category: 'Engagement' },
  { key: 'cinematic', category: 'Cinematic Films' },
  { key: 'portrait', category: 'Wedding' },
  { key: 'couple', category: 'Pre-Wedding' },
  { key: 'hero', category: 'Candid' },
] satisfies { key: keyof typeof visual; category: Category }[];

export const gallery = galleryDetails.map(({ key, category }) => ({
  id: key,
  title: portfolio.find(item => item.image === visual[key].photo)?.title ?? 'In the Warm Light',
  category,
  ...visual[key],
}));

export const serviceCards = [
  { title: 'Wedding Photography in Patna', image: 'wedding', href: '/wedding-photography',
    description: 'From your first portraits to the last family photograph, document the wedding ceremony, the people and the small moments in between.' },
  { title: 'Wedding Videography in Patna', image: 'cinematic', href: '/wedding-videography',
    description: 'Preserve the sounds, movement and emotion of your day in a wedding film, with highlights drawn from the moments you care about.' },
  { title: 'Pre-Wedding Photography in Patna', image: 'prewedding', href: '/pre-wedding-shoot',
    description: 'Plan relaxed couple portraits around a setting, wardrobe and pace that feel right for both of you.' },
  { title: 'Pre-Wedding Videography in Patna', image: 'couple', href: '/cinematic-films',
    description: 'Tell a short story together on film, with a concept built around your personalities and the locations you choose.' },
  { title: 'Birthday Photography in Patna', image: 'birthday', href: '/birthday-photography',
    description: 'Keep the excitement of the candles, the decorations you planned and the time spent with the people who came to celebrate.' },
  { title: 'Engagement Photography in Patna', image: 'engagement', href: '/engagement-photography',
    description: 'Make time for couple portraits and family photographs alongside the ring ceremony and the reactions around it.' },
  { title: 'Candid Photography in Patna', image: 'hero', href: '/wedding-photography',
    description: 'Document spontaneous expressions, quiet gestures and conversations as they happen during your celebration.' },
  { title: 'Event Photography & Videography in Patna', image: 'portrait', href: '/services',
    description: 'Plan coverage for a private or corporate event around the programme, from arrivals and key guests to speeches and group photos.' },
] satisfies { title: string; image: keyof typeof visual; href: string; description: string }[];

export const packages = [
  ['Wedding Photography', 'Discuss the ceremonies, portrait time and hours of photography you need.'],
  ['Wedding Photography & Videography', 'Plan stills and film together around the rituals and moments you want documented.'],
  ['Pre-Wedding Shoot', 'Share your concept, preferred setting and whether you would like photos, a short film or both.'],
  ['Birthday Photography', 'Tell us about the venue, party schedule and the family photographs you would like.'],
  ['Engagement Photography', 'Discuss the ring ceremony, couple portraits and group photographs.'],
  ['Customized Event Photography', 'Share your event programme and the people, details and highlights to cover.'],
] as const;

export const faqs = [
  ['How do I find the best photographer in Patna?', 'Look for a photographer whose style feels right for your event. Ask to see a full gallery from a similar celebration, check how they handle low light and group portraits, and compare written quotes with the same coverage and deliverables.'],
  ['How do I choose a wedding videographer in Patna?', 'Ask to see a finished wedding film as well as a highlight edit. Pay attention to speech audio, the pacing of the edit and how the videographer handles ceremonies indoors. Discuss music, coverage hours and which parts of the wedding you want filmed.'],
  ['How much does wedding photography cost in Patna?', 'The quote depends on the dates, venues, hours of coverage and what you want delivered. Share the wedding schedule with PIC PRO so the team can quote for your celebration.'],
  ['What is included in a wedding photography package?', 'Discuss which ceremonies to cover, time for couple and family portraits, and the edited photographs you want. If you are interested in an album or wedding film, ask for those deliverables to be listed in your quote.'],
  ['Does PIC PRO provide cinematic wedding videography in Patna?', 'Yes. PIC PRO offers cinematic wedding videography in Patna. Tell the team which rituals, speeches and family moments you would like featured in the film.'],
  ['Can I book a pre-wedding shoot in Patna?', 'Yes. Share your preferred dates and any ideas for your couple shoot. PIC PRO can discuss the setting, outfits and whether you would like photography, video or both.'],
  ['How much does a pre-wedding shoot cost in Patna?', 'The quote depends on shoot duration, the setting and whether you want a film alongside the photographs. Tell PIC PRO if you are considering multiple outfits or venues so these can be accounted for.'],
  ['Does PIC PRO offer candid photography?', 'Yes. Tell PIC PRO if candid coverage is a priority and flag the people or moments you especially want photographed. You can also set aside time for planned family and couple portraits.'],
  ['Can I book photography and videography together?', 'Yes. Share your event schedule and the photos and footage you want so PIC PRO can discuss a combined coverage plan.'],
  ['Does PIC PRO provide birthday photography in Patna?', 'Yes. Share the party schedule, venue and priorities, such as decorations before guests arrive, the cake cutting or a portrait with grandparents.'],
  ['How early should I book my wedding photographer?', 'Enquire once you have a date and a tentative venue. Include any additional ceremony dates so you can check availability for the whole celebration at once.'],
  ['Can I customize my photography package?', 'Yes. Discuss your event schedule, coverage hours and preferred deliverables with PIC PRO. Ask for the agreed scope in writing before booking.'],
  ['Which areas of Patna does PIC PRO serve?', 'PIC PRO takes photography and videography enquiries for Patna, Bihar. Share the venue name or locality and your event date so the team can confirm coverage for your address.'],
  ['How can I book PIC PRO for my wedding?', 'Use the booking form or call +91 93340 08028 or +91 73660 30490. Share your date, venue and the coverage you need so PIC PRO can confirm availability and explain the booking process.'],
] as const;
