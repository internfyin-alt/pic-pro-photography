import type { Metadata } from 'next';
import Link from 'next/link';
import { Aperture, Clapperboard, Focus, Heart, MapPin, Phone, SlidersHorizontal, Sparkles } from 'lucide-react';
import PublicPhoto from '@/components/PublicPhoto';
import { siteName } from '@/lib/seo';
import { publicSiteOrigin } from '@/lib/site-origin';
import Gallery from './Gallery';
import { faqs, filters, gallery, packages, pageName, path, phones, serviceCards, visual, whatsapp } from './content';
import styles from './page.module.css';

const origin = publicSiteOrigin() ?? 'https://www.picpro.in';
const canonical = new URL(path, origin).href;
const home = new URL('/', origin).href;
const title = 'Wedding Photographer & Videographer in Patna | PIC PRO';
const description = "Looking for professional photography and videography in Patna? Explore PIC PRO's wedding photography, cinematic films, pre-wedding and birthday shoots.";
const socialImage = {
  url: new URL(visual.hero.photo.src, origin).href,
  width: visual.hero.photo.width,
  height: visual.hero.photo.height,
  alt: visual.hero.alt,
};

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical },
  robots: { index: true, follow: true, 'max-image-preview': 'large' },
  openGraph: { type: 'website', title, description, siteName, url: canonical, images: [socialImage], locale: 'en_IN' },
  twitter: { card: 'summary_large_image', title, description, images: [socialImage] },
};

const organizationId = home + '#organization';
const breadcrumbsId = canonical + '#breadcrumbs';
const serviceId = canonical + '#service';
const imageId = canonical + '#image';
const patna = {
  '@type': 'City',
  name: 'Patna',
  containedInPlace: {
    '@type': 'AdministrativeArea',
    name: 'Bihar',
    containedInPlace: { '@type': 'Country', name: 'India' },
  },
};
const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization', '@id': organizationId, name: siteName, alternateName: 'PIC PRO',
      url: home, logo: new URL('icon.png', home).href, sameAs: ['https://www.instagram.com/picpro_videography/'],
      contactPoint: phones.map(phone => ({ '@type': 'ContactPoint', telephone: phone.href.slice(4), contactType: 'bookings' })),
    },
    {
      '@type': 'WebPage', '@id': canonical + '#webpage', url: canonical, name: pageName, description,
      publisher: { '@id': organizationId }, isPartOf: { '@id': home + '#website' },
      mainEntity: { '@id': serviceId }, breadcrumb: { '@id': breadcrumbsId }, primaryImageOfPage: { '@id': imageId },
    },
    {
      '@type': 'Service', '@id': serviceId, name: pageName, url: canonical, description,
      serviceType: ['Wedding photography', 'Cinematic wedding videography', 'Pre-wedding shoots', 'Event photography'],
      provider: { '@id': organizationId }, areaServed: patna,
    },
    {
      '@type': 'BreadcrumbList', '@id': breadcrumbsId,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: home },
        { '@type': 'ListItem', position: 2, name: pageName, item: canonical },
      ],
    },
    {
      '@type': 'ImageObject', '@id': imageId, contentUrl: socialImage.url, caption: socialImage.alt + ' (illustrative photograph)',
      width: socialImage.width, height: socialImage.height,
    },
  ],
};

const features = [
  { Icon: Aperture, title: 'Creative Photography', text: 'Portraits and details composed around the setting, available light and mood of your celebration.' },
  { Icon: Clapperboard, title: 'Cinematic Storytelling', text: 'A film shaped around meaningful exchanges, rituals and voices from the day.' },
  { Icon: Heart, title: 'Natural Candid Moments', text: 'Room for spontaneous reactions alongside time set aside for the portraits you want.' },
  { Icon: Focus, title: 'Personalized Shoot Planning', text: 'Discuss your programme, venue and priorities before the shoot.' },
  { Icon: Sparkles, title: 'Professional Editing', text: 'Careful treatment of colour and tone in photographs and pacing in films.' },
  { Icon: SlidersHorizontal, title: 'Customized Coverage', text: 'Talk through the coverage and deliverables that make sense for your event.' },
];

const splitSizes = '(max-width: 760px) 92vw, (max-width: 1260px) 45vw, 560px';
const cardSizes = '(max-width: 580px) 92vw, (max-width: 980px) 45vw, (max-width: 1260px) 23vw, 280px';

export default function PatnaPhotographyPage() {
  return (
    <main className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
      }} />

      <section className={styles.hero} aria-labelledby="patna-heading">
        <PublicPhoto {...visual.hero} className={styles.backdrop} sizes="(max-width: 600px) max(100vw, 110svh), 100vw" priority />
        <div className={styles.wrap}>
          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            <Link href="/" prefetch={false}>Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{pageName}</span>
          </nav>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>Patna, Bihar — Photography &amp; Filmmaking</p>
            <h1 id="patna-heading">Professional Photography &amp; <em>Videography in Patna</em></h1>
            <p className={styles.tagline}>Your Moments. Your Story. Our Lens.</p>
            <p>Every celebration has a story worth remembering. PIC PRO captures your most meaningful moments through professional wedding photography, cinematic videography, pre-wedding shoots and creative event coverage in Patna, Bihar.</p>
            <div className={styles.actions}>
              <Link href="/booking" prefetch={false} className={styles.button}>Book Your Shoot</Link>
              <a href="#patna-portfolio" className={styles.outline}>Explore Our Portfolio</a>
              <Link href="/contact" prefetch={false} className={styles.textLink}>Get a Free Quote</Link>
            </div>
          </div>
          <a href="#patna-intro" className={styles.scroll}>Discover the services</a>
        </div>
      </section>

      <section id="patna-intro" className={styles.ivory}>
        <div className={`${styles.wrap} ${styles.split} ${styles.section}`}>
          <div>
            <p className={styles.eyebrow}>Meet PIC PRO</p>
            <h2>Looking for the Best Photography &amp; Videography Services in Patna?</h2>
            <p>Some celebrations call for a team that can photograph ceremonies and film speeches at the same time. Others need a quieter approach, with room for candid photographs or a relaxed couple session. PIC PRO plans coverage around your event in Patna, from weddings and engagements to birthdays and private or corporate gatherings.</p>
            <p>Start with the moments you most want to remember. Share your event schedule, venue and family photo priorities, then discuss how much time to set aside for portraits. When you compare photographers, ask to see work in similar lighting and check which deliverables each quote includes.</p>
            <Link href="/about" prefetch={false} className={styles.textLink}>Meet the PIC PRO studio</Link>
          </div>
          <figure className={styles.introArt}>
            <PublicPhoto {...visual.wedding} sizes={splitSizes} />
            <PublicPhoto {...visual.couple} sizes="(max-width: 760px) 42vw, 260px" />
            <figcaption>Illustrative imagery</figcaption>
          </figure>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.section}`}>
        <div className={styles.sectionHead}>
          <p className={styles.eyebrow}>What we cover</p>
          <h2>Photography &amp; Videography Services for Every Celebration</h2>
        </div>
        <div className={styles.services}>
          {serviceCards.map(service => (
            <article className={styles.service} key={service.title}>
              <div className={styles.serviceImage}><PublicPhoto {...visual[service.image]} sizes={cardSizes} /></div>
              <div className={styles.serviceBody}>
                <h3><Link href={service.href} prefetch={false}>{service.title}</Link></h3>
                <p>{service.description}</p>
                <div className={styles.cardActions}>
                  <a href="#patna-portfolio" className={styles.textLink} aria-label={`View portfolio for ${service.title}`}>View Portfolio</a>
                  <Link href="/contact" prefetch={false} className={styles.textLink} aria-label={`Enquire about ${service.title}`}>Enquire Now</Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.ivory}>
        <div className={`${styles.wrap} ${styles.split} ${styles.section}`}>
          <figure className={styles.weddingArt}>
            <PublicPhoto {...visual.wedding} sizes={splitSizes} />
            <PublicPhoto {...visual.hero} sizes="(max-width: 760px) 45vw, 280px" />
          </figure>
          <div>
            <p className={styles.eyebrow}>Weddings</p>
            <h2>Beautiful Wedding Photography in Patna That Tells Your Story</h2>
            <p>Traditional photographs record the people and rituals you want to see clearly. Candid coverage catches the quieter moments happening around them. Talk us through your ceremonies and the people we should look out for, so we can plan for both.</p>
            <p>Tell us if you would like separate bridal and groom portraits or coverage across Haldi, Mehndi, Sangeet, the Varmala and reception. If events take place at different venues or overlap, include that in your enquiry. It gives us the information we need to plan for travel and build time into the schedule for family photographs.</p>
            <Link href="/booking" prefetch={false} className={styles.button}>Book Your Wedding Photographer in Patna</Link>
          </div>
        </div>
      </section>

      <section className={styles.film}>
        <div className={`${styles.wrap} ${styles.split} ${styles.section}`}>
          <div>
            <p className={styles.eyebrow}>Wedding &amp; event films</p>
            <h2>Cinematic Wedding Videography in Patna</h2>
            <p>A wedding film can bring back the sound of a speech, the rhythm of the dancing and a reaction you missed in the moment. PIC PRO uses a mix of wider views and close details to tell the story, with an edit shaped around the day and the people in it.</p>
            <p>Ask about a wedding highlight film, a pre-wedding couple video or an event highlight edit. If a speech or ritual is especially important, include it in your brief so the team can discuss how to film and record it.</p>
            <Link href="/booking" prefetch={false} className={styles.button}>Book Your Cinematic Wedding Film</Link>
          </div>
          <Link href="/videos" prefetch={false} className={styles.filmArt}>
            <PublicPhoto {...visual.cinematic} className={styles.backdrop} sizes={splitSizes} />
            <span><Clapperboard size={22} aria-hidden="true" /> Explore Cinematic Films</span>
          </Link>
        </div>
      </section>

      <section className={styles.ivory}>
        <div className={`${styles.wrap} ${styles.split} ${styles.section}`}>
          <figure className={styles.preArt}>
            <PublicPhoto {...visual.engagement} sizes={splitSizes} />
            <PublicPhoto {...visual.prewedding} sizes="(max-width: 760px) 44vw, 270px" />
            <PublicPhoto {...visual.couple} sizes="(max-width: 760px) 44vw, 270px" />
          </figure>
          <div>
            <p className={styles.eyebrow}>Couple shoots</p>
            <h2>Make Your Love Story Unforgettable with a Pre-Wedding Shoot in Patna</h2>
            <p>Start with something that already feels like you, such as the way you dress together or an activity you share. An outdoor setting can give you space to move. An indoor setting can make it easier to work around weather or build a more intimate scene.</p>
            <p>Share a few outfit ideas and tell us if you want stills, a cinematic couple video or both. Before settling on a location in Patna, check access with the venue and ask whether photography or filming requires permission. Allow time for travel and outfit changes if you want to use more than one setting.</p>
            <Link href="/booking" prefetch={false} className={styles.button}>Plan Your Pre-Wedding Shoot</Link>
          </div>
        </div>
      </section>

      <section id="patna-portfolio" className={`${styles.wrap} ${styles.section}`}>
        <div className={styles.sectionHead}>
          <p className={styles.eyebrow}>Sample portfolio</p>
          <h2>Real Moments. Beautiful Stories. Timeless Memories.</h2>
          <p>Browse illustrative photographs from the website’s sample gallery. For examples of PIC PRO’s client work, <Link href="/contact" prefetch={false} className={styles.textLink}>ask the studio for a gallery or film</Link> relevant to your event.</p>
        </div>
        <Gallery items={gallery} filters={filters} />
        <Link href="/portfolio" prefetch={false} className={styles.outline}>Explore the Full Sample Portfolio</Link>
      </section>

      <section className={styles.ivory}>
        <div className={`${styles.wrap} ${styles.split} ${styles.section}`}>
          <div>
            <p className={styles.eyebrow}>Service area</p>
            <h2>Professional Photographers Serving Patna and Nearby Areas</h2>
            <p>Planning a celebration in Patna or near the city? Send us the venue address or locality, the date and any other locations on your schedule. We can confirm whether we can cover each location and discuss travel or access details before quoting.</p>
          </div>
          <div className={styles.location}>
            <MapPin size={30} aria-hidden="true" />
            <h3>Patna, Bihar</h3>
            <Link href="/contact" prefetch={false} className={styles.textLink}>Check coverage for your venue</Link>
          </div>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.section}`}>
        <div className={styles.sectionHead}>
          <h2>Why Choose PIC PRO for Photography &amp; Videography in Patna?</h2>
        </div>
        <div className={styles.features}>
          {features.map(({ Icon, title, text }) => (
            <article key={title} className={styles.feature}>
              <Icon size={26} aria-hidden="true" />
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.ivory}>
        <div className={`${styles.wrap} ${styles.section}`}>
          <div className={styles.sectionHead}>
            <h2>Photography &amp; Videography Packages in Patna</h2>
            <p>Share your date, venue and must-cover moments for a quote based on the coverage you need.</p>
          </div>
          <div className={styles.packages}>
            {packages.map(([name, details]) => (
              <article key={name}>
                <h3>{name} Package</h3>
                <p>{details}</p>
                <Link href="/contact" prefetch={false} className={styles.textLink} aria-label={`Request a customized quote for ${name}`}>Request a Customized Quote</Link>
              </article>
            ))}
          </div>
          <Link href="/packages" prefetch={false} className={styles.outline}>Explore PIC PRO Packages</Link>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.section} ${styles.faqSection}`}>
        <div>
          <p className={styles.eyebrow}>Planning your shoot</p>
          <h2>Frequently Asked Questions About Photography &amp; Videography in Patna</h2>
        </div>
        <div className={styles.faqs}>
          {faqs.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={styles.booking}>
        <PublicPhoto {...visual.wedding} className={styles.backdrop} sizes="100vw" />
        <div className={`${styles.wrap} ${styles.section}`}>
          <h2>Let’s Turn Your Special Moments Into Timeless Memories</h2>
          <p>Planning a wedding, pre-wedding shoot, birthday or special celebration in Patna? Connect with PIC PRO to discuss your photography and videography requirements.</p>
          <div className={styles.actions}>
            <Link href="/booking" prefetch={false} className={styles.button}>Book Your Shoot</Link>
            <Link href="/contact" prefetch={false} className={styles.outline}>Get a Customized Quote</Link>
            <a href={phones[0].href} className={styles.outline}><Phone size={16} aria-hidden="true" /> Call Now</a>
            <a href={whatsapp} className={styles.outline}>WhatsApp Us</a>
          </div>
          <address className={styles.phones}>
            {phones.map(phone => <a key={phone.href} href={phone.href}>{phone.label}</a>)}
          </address>
        </div>
      </section>
    </main>
  );
}
