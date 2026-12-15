import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { copy, email, registry, tourDetails } from './content.mjs';
import { importTours, cardTitleLimit } from './tour-sheet.mjs';
import { privacy } from './privacy.mjs';
import { offer } from './offer.mjs';
import { articles, journal } from './journal.mjs';
import { tourSeo, tourSearchContent } from './tour-seo.mjs';
import { tourOptions } from './tour-options.mjs';

const root = new URL('./dist/', import.meta.url);
const defaultLanguage = 'en';
const siteOrigin = 'https://www.protours.fr';
const canonicalUrl = (lang, page) => new URL(
  lang === defaultLanguage && page === 'index' ? '/' : `/${lang}/${page}.html`,
  siteOrigin,
).href;
const sitemapUrls = [];
const imageManifest = JSON.parse(await readFile(new URL('./assets/image-manifest.json', import.meta.url), 'utf8'));
const navigation = ['index', 'destinations', 'journal', 'about'];
const publishedArticles = articles.filter(article => article.status === 'published');
const articlesFor = lang => publishedArticles.filter(article => article[lang]);
const pageLanguages = page => {
  const article = publishedArticles.find(item => item.slug === page);
  return Object.keys(copy).filter(lang => !article || article[lang]);
};
const articleSlugs = new Set();
for (const article of publishedArticles) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug) || articleSlugs.has(article.slug) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(article.published) || !/^\d{4}-\d{2}-\d{2}$/.test(article.updated) || article.updated < article.published ||
      !article.en?.sections?.length || Object.keys(copy).some(lang => article[lang] && !article[lang].sections?.length)) throw new Error('Invalid article: ' + article.slug);
  articleSlugs.add(article.slug);
}
const slugs = [
  'champagne', 'rouen-etretat', 'etretat-deauville-trouville', 'mont-saint-michel-calvados',
  'loire', 'bruges', 'transfer',
];
const tourImages = {
  'rouen-etretat': ['rouen'],
  'etretat-deauville-trouville': ['normandy', 1254],
  'mont-saint-michel-calvados': ['mont', 1254],
};
const slideAssets = [
  ['paris', 'destinations'],
  ['normandy', 'destinations', 1254],
  ['loire', 'loire'],
  ['champagne', 'champagne'],
  ['mont', 'destinations', 1254],
];
const importedTours = await importTours(copy, slugs, tourDetails);
for (const slug of articleSlugs) {
  if ([...navigation, ...slugs, 'quote', 'privacy', 'offer'].includes(slug)) throw new Error('Article route conflicts with an existing page: ' + slug);
}
const extraPhotos = {
  champagne: ['cellar'],
  'rouen-etretat': ['normandy'],
  'etretat-deauville-trouville': ['coast'],
  'mont-saint-michel-calvados': ['calvados'],
};
const arrow = '<span aria-hidden="true">↗</span>';
const brand = '<span class="brand-mark" aria-hidden="true">P<span>T</span></span><span>Pro<span class="brand-accent">Tours</span></span>';
function responsiveImage(src, alt, lazy = false, sizes = '(max-width: 760px) calc(100vw - 32px), 60vw', priority = false, compact = false) {
  const key = src.replace('../assets/', '');
  const optimized = imageManifest[key];
  const loading = lazy ? ' loading="lazy"' : '';
  if (!optimized) return `<img src="${src}" alt="${alt}"${loading} decoding="async">`;
  const variants = compact ? optimized.cardVariants : optimized.variants;
  const width = compact ? variants.at(-1).width : optimized.width;
  const height = compact ? Math.round(width / 1.67) : optimized.height;
  return `<img src="../assets/${variants.at(-1).src}" srcset="${variants.map(v => `../assets/${v.src} ${v.width}w`).join(', ')}" sizes="${sizes}" alt="${alt}" width="${width}" height="${height}"${loading}${priority ? ' fetchpriority="high"' : ''} decoding="async">`;
}
const image = (src, alt, lazy = false, width, height, priority = false) => responsiveImage(`../assets/${src}.jpg`, alt, lazy, '(max-width: 630px) calc(100vw - 32px), (max-width: 1050px) 50vw, 600px', priority);
const tourImage = (slug, alt = '', lazy = false) => {
  const [asset, size] = tourImages[slug] ?? [slug];
  return image(asset, alt, lazy, size, size);
};
const cardTitles = {
  en: {
    champagne: 'Champagne: Cellars, Villages & Reims',
    'rouen-etretat': 'Rouen & Étretat from Paris',
    'etretat-deauville-trouville': 'Étretat, Deauville & Trouville',
    'mont-saint-michel-calvados': 'Mont-Saint-Michel from Paris',
    loire: 'Loire Valley: Three Châteaux', bruges: 'Private Bruges Day Trip',
  },
  fr: {
    champagne: 'Champagne : caves, villages et Reims',
    'rouen-etretat': 'Rouen et Étretat depuis Paris',
    'etretat-deauville-trouville': 'Étretat, Deauville et Trouville',
    'mont-saint-michel-calvados': 'Le Mont-Saint-Michel depuis Paris',
    loire: 'Vallée de la Loire : trois châteaux', bruges: 'Excursion privée à Bruges',
  },
};
const paragraphs = (value) => value.split(/\r?\n/).filter(line => line.trim()).map(line => `<p>${line}</p>`).join('');
const quote = (slug = '') => `quote.html${slug ? `?trip=${slug}` : ''}`;
const button = (url, label, secondary = false) => `<a class="button ${secondary ? 'secondary' : ''}" href="${url}">${label} ${arrow}</a>`;
const kicker = (label) => `<p class="eyebrow">${label}</p>`;
const section = (label, title, description) => `${kicker(label)}<h1>${title}</h1><p class="lede">${description}</p>`;
const steps = (title, items) => `<section class="section wrap"><h2>${title}</h2><ol class="steps">${items.map(([name, desc]) => `<li><h3>${name}</h3><p>${desc}</p></li>`).join('')}</ol></section>`;
const cta = (t, slug) => `<section class="banner wrap"><h2>${t.ctaTitle}</h2>${button(quote(slug), t.nav[3])}</section>`;

function layout(lang, page, title, description, main) {
  const t = copy[lang];
  const other = lang === 'en' ? 'fr' : 'en';
  const links = navigation.map(route => `<a href="${route}.html"${page === route || (route === 'journal' && articleSlugs.has(page)) ? ' aria-current="page"' : ''}>${route === 'journal' ? journal[lang].name : t.nav[['index', 'destinations', 'about'].indexOf(route)]}</a>`).join('');
  const editorialMeta = editorialMetadata(lang, page);
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${description}">
  ${lang === defaultLanguage && page === 'index' ? '<meta name="google-site-verification" content="6td7h4nDP4jXG967yhCtc4eShquc1vh2AevQ4cG_kHg">' : ''}
  <link rel="canonical" href="${canonicalUrl(lang, page)}">
  ${pageLanguages(page).map(language => `<link rel="alternate" hreflang="${language}" href="${canonicalUrl(language, page)}">`).join('\n  ')}
  <link rel="alternate" hreflang="x-default" href="${canonicalUrl(defaultLanguage, page)}">
  <meta name="theme-color" content="#f7f4ef">
  <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png">
  <link rel="icon" type="image/png" sizes="96x96" href="/assets/favicon-96.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
  <title>${title} · ProTours</title>
  ${editorialMeta}
  <link rel="stylesheet" href="../assets/site.css">
  <noscript><style>img[data-gallery-src] { display: none; }</style></noscript>
  <script src="../assets/site.js" type="module"></script>
  <script src="../assets/analytics.js" type="module"></script>
</head>
<body>
  <a class="skip" href="#main">${t.skip}</a>
  <header class="site-header"><div class="header wrap">
    <a class="brand" href="${lang === 'en' ? '/' : 'index.html'}">${brand}</a>
    <nav class="nav" aria-label="${t.navLabel}">${links}</nav>
    <div class="header-actions"><a class="lang" data-language href="../${other}/${pageLanguages(page).includes(other) ? page : 'journal'}.html" lang="${other}" hreflang="${other}" aria-label="${other === 'en' ? 'English' : 'Français'}${pageLanguages(page).includes(other) ? '' : ' — ' + journal[other].name}">${other.toUpperCase()}</a>${button(quote(), t.nav[3])}</div>
  </div></header>
  <main id="main">${main}</main>
  <footer class="footer"><div class="wrap footer-row">
    <div><a class="brand" href="${lang === 'en' ? '/' : 'index.html'}">${brand}</a><p>${t.footer} · ${t.tourLanguage}</p></div>
    <div><a href="about.html">${t.nav[2]}</a><a href="journal.html">${journal[lang].name}</a><a href="privacy.html">${privacy[lang].title}</a><a href="offer.html">${offer[lang].title}</a><a href="mailto:${email}">${email}</a><button type="button" class="cookie-settings" data-cookie-settings hidden>${lang === 'fr' ? 'Préférences de confidentialité' : 'Privacy preferences'}</button></div>
  </div></footer>
  <section class="consent-banner" data-consent hidden aria-label="${lang === 'fr' ? 'Préférences de confidentialité' : 'Privacy preferences'}">
    <p>${lang === 'fr' ? 'Avec votre accord, nous utilisons Google Analytics pour mesurer les visites et améliorer le site.' : 'With your permission, we use Google Analytics to measure visits and improve the website.'} <a href="privacy.html">${privacy[lang].title}</a></p>
    <div><button type="button" class="button secondary" data-consent-choice="denied">${lang === 'fr' ? 'Refuser' : 'Reject'}</button><button type="button" class="button secondary" data-consent-choice="granted">${lang === 'fr' ? 'Accepter les statistiques' : 'Accept analytics'}</button></div>
  </section>
</body>
</html>`.replaceAll('href="../en/index.html"', 'href="/"')
    .replaceAll('href="index.html"', lang === 'en' ? 'href="/"' : 'href="index.html"');
}

function homeSlider(t) {
  const { label, previous, next, action, slides } = t.slider;
  const total = String(slides.length).padStart(2, '0');
  return `<section class="hero-carousel wrap" aria-label="${label}" data-carousel>
    <div id="home-slides">
      ${slides.map(([title, description, note, alt], i) => {
        const [asset, route, width] = slideAssets[i];
        return `<div class="hero-slide hero-slide-${asset}" data-slide${i ? ' hidden' : ''}>
          <div class="hero-slide-copy"><h1>${title}</h1><p class="lede">${description}</p>
            <p class="hero-slide-note">${note}</p>${button(`${route}.html`, action)}</div>
          <figure class="hero-slide-photo">${image(asset, alt, i > 0, width, width, i === 0)}</figure>
        </div>`;
      }).join('')}
    </div>
    <div class="carousel-controls" data-carousel-controls hidden>
      <span class="carousel-count" data-slide-count aria-hidden="true">01 / ${total}</span>
      <span class="sr-only" data-slide-status role="status"></span>
      <div class="carousel-dots">${slides.map(([title], i) =>
        `<button type="button" data-slide-to="${i}" aria-label="${i + 1}. ${title}" aria-controls="home-slides" aria-pressed="${i === 0}"></button>`).join('')}</div>
      <div class="carousel-arrows">
        <button type="button" data-slide-prev aria-label="${previous}" aria-controls="home-slides"><span aria-hidden="true">←</span></button>
        <button type="button" data-slide-next aria-label="${next}" aria-controls="home-slides"><span aria-hidden="true">→</span></button>
      </div>
    </div>
  </section>`;
}

function home(t, lang) {
  return `${homeSlider(t)}
  <ul class="facts wrap">${t.facts.map((fact, i) => `<li><span aria-hidden="true">0${i + 1}</span>${fact}</li>`).join('')}</ul>
  <div class="section-band"><section class="section wrap">
    <div class="section-heading"><div>${kicker(t.catalogLabel)}<h2>${t.moreDestinations}</h2></div></div>
    <div class="card-grid">${['loire', 'etretat-deauville-trouville', 'bruges'].map(slug => destinationCard(t, lang, slugs.indexOf(slug), 'h3')).join('')}</div>
    <div class="catalogue-action">${button('destinations.html', t.otherTours, true)}</div>
  </section></div>
  <section class="section wrap benefits">
    <h2>${t.benefitsTitle}</h2>
    <ul class="card-grid benefits-grid">${t.benefits.map(([title, description]) =>
      `<li class="benefit"><h3>${title}</h3><p>${description}</p></li>`).join('')}</ul>
  </section>
  ${journalTeaser(lang)}
  ${steps(t.processTitle, t.process)}
  <section class="section wrap faq"><h2>${t.faqTitle}</h2>${t.faq.map(([question, answer]) =>
    `<details><summary>${question}</summary><p>${answer}</p></details>`).join('')}
  </section>${cta(t)}`;
}

function tourFacts(t, lang, slug) {
  const labels = t.tourFacts;
  const { format, from, hours, basis, minimum } = tourDetails[slug] ?? {};
  const currency = new Intl.NumberFormat(lang, {
    style: 'currency', currency: 'EUR', minimumFractionDigits: 0,
  });
  const priceDetails = labels[basis];
  const price = from == null ? labels.onRequest
    : `${labels.from} ${currency.format(from)}${priceDetails ? `<small>${priceDetails}</small>` : ''}`;
  const number = new Intl.NumberFormat(lang);
  const duration = hours?.length === 1 && !Number.isInteger(hours[0])
    ? `${Math.floor(hours[0])}&nbsp;h ${Math.round((hours[0] % 1) * 60)}&nbsp;min`
    : hours ? `${hours.map(hour => number.format(hour)).join('–')}&nbsp;h` : labels.unknown;
  const facts = [[labels.type, labels[format] ?? labels.unknown], [labels.price, price], [labels.duration, duration], [labels.minimum, minimum ?? labels.unknown]];
  return `<dl class="tour-facts">${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
}

function destinationCard(t, lang, i, heading = 'h2') {
  const [title, desc] = t.cards[i];
  const slug = slugs[i];
  const imported = importedTours[lang]?.[slug];
  const cardTitle = (imported?.lang === lang && imported.cardTitle) || cardTitles[lang]?.[slug] || title;
  if ([...cardTitle.replace(/&[^;]+;/g, 'x')].length > cardTitleLimit) throw new Error(`Add a Card Title of up to ${cardTitleLimit} characters for ${slug} (${lang})`);
  return `<article class="card">
    ${gallery(t, lang, slug, title, true)}
    <div class="card-copy"><${heading}>${cardTitle}</${heading}>${tourFacts(t, lang, slug)}<p class="card-summary">${desc}</p>
      <a class="button secondary card-link" href="${slug}.html" aria-label="${t.cardAction} — ${title}">${t.cardAction} ${arrow}</a></div>
  </article>`;
}

function gallery(t, lang, slug, title, compact = false) {
  const photos = importedTours[lang]?.[slug]?.photos;
  const pictures = photos?.length
    ? photos.map((src, i) => responsiveImage(src, compact ? '' : title, compact || i > 0,
      compact ? '(max-width: 480px) calc(100vw - 32px), (max-width: 760px) 50vw, 400px' : '(max-width: 760px) calc(100vw - 32px), 65vw', !compact && i === 0, compact))
    : [tourImage(slug, compact ? '' : title, compact), ...(extraPhotos[slug] ?? []).map(src => image(src, compact ? '' : title, true))];
  return `<div class="photo-gallery ${compact ? 'card-art' : 'trip-gallery'}" data-gallery>
    <div class="photo-track" data-photo-track${pictures.length > 1 ? ` tabindex="0" aria-label="${t.galleryLabel}"` : ''}>${pictures.map((html, i) => i === 0 ? html : html.replace('src="', 'data-gallery-src="').replace('srcset="', 'data-gallery-srcset="') + `<noscript>${html}</noscript>`).join('')}</div>
    ${pictures.length > 1 ? `<div class="photo-controls" hidden>
      <button type="button" data-photo-prev aria-label="${t.slider.previous}">‹</button>
      <button type="button" data-photo-next aria-label="${t.slider.next}">›</button>
    </div>` : ''}
  </div>`;
}

function destinations(t, lang) {
  const [transferTitle, transferDescription] = t.cards[slugs.indexOf('transfer')];
  return `<section class="section wrap page-intro">${section(t.catalogLabel, t.catalogTitle, t.catalogIntro)}
    <p class="tour-language">${t.tourLanguage}</p>
    <div class="card-grid">${slugs.map((slug, i) => slug === 'transfer' ? '' : destinationCard(t, lang, i)).join('')}</div>
    <aside class="details catalogue-transfer"><div><h2>${transferTitle}</h2><p>${transferDescription}</p></div>${button('transfer.html', t.transferAction, true)}</aside>
  </section>${cta(t)}`;
}

function tripPage(t, lang, slug, title, description) {
  const champagne = slug === 'champagne';
  if (slug === 'transfer') {
    return `<section class="section wrap trip">
    <a class="back-link" href="destinations.html"><span aria-hidden="true">←</span> ${t.backToCatalog}</a>
    <div class="trip-grid">
      <div>${section(t.transferLabel, title, description)}${button(quote(slug), t.nav[3])}</div>
      <figure class="feature-photo">${tourImage(slug)}</figure>
    </div>
  </section><section class="section wrap trip-note"><h2>${t.transferPlan}</h2><p>${t.routeNotes[slug]}</p></section>${cta(t, slug)}`;
  }

  const data = importedTours[lang]?.[slug];
  const sheetText = value => `<div lang="${data.lang}">${paragraphs(value)}</div>`;
  const itinerary = champagne ? t.tripSteps : [t.tripSteps[0], [title, t.routeNotes[slug]], t.returnStep];
  const details = (id, heading, content) => `<section id="${id}" class="tour-section"><h2>${heading}</h2>${content}</section>`;
  return `<section class="section wrap tour-page">
    <a class="back-link" href="destinations.html">← ${t.backToCatalog}</a>
    <h1>${title}</h1><p class="tour-language">${t.tourLanguage}</p>
    <div class="tour-top">
      <aside id="booking" class="details availability"><h2>${t.bookingTitle}</h2>
        ${tourFacts(t, lang, slug)}${quoteForm(t, { title, slug })}
      </aside>
      ${gallery(t, lang, slug, title)}
    </div>
    <div class="tour-sections">
      ${lang === 'en' ? tourSearchContent(slug) : ''}
      ${details('overview', t.overviewTitle, data?.description ? sheetText(data.description) : paragraphs(description))}
      ${slug === 'mont-saint-michel-calvados' ? montLogistics(lang) : ''}
      ${details('included', t.includedTitle, data?.included ? sheetText(data.included) : paragraphs(t.included))}
      ${details('excluded', t.excludedTitle, data?.excluded ? sheetText(data.excluded) : paragraphs(t.excluded))}
      ${details('itinerary', t.tripStepsTitle, data?.itinerary ? sheetText(data.itinerary)
        : `<ol class="itinerary">${itinerary.map(([name, note]) => `<li><h3>${name}</h3><p>${note}</p></li>`).join('')}</ol>`)}
      ${details('additional', t.additionalTitle, `<p>${t.tourLanguage}</p>${data?.additional ? sheetText(data.additional) : paragraphs(t.additional)}`)}
      ${details('cancellation', t.cancellationTitle, `<p>${t.cancellation}</p>`)}
      ${details('reviews', t.reviewsTitle, `<p>${t.reviewsEmpty}</p>`)}
      ${details('booking-steps', t.bookingStepsTitle, `<ol>${t.process.map(([name, note]) => `<li><strong>${name}</strong><p>${note}</p></li>`).join('')}</ol>`)}
    </div>
  </section>`;
}

function montLogistics(lang) {
  const fr = lang === 'fr';
  return `<section id="travel-and-walking" class="tour-section"><h2>${fr ? 'Trajets, temps sur place et marche' : 'Travel time, time on site and walking'}</h2>
    <p>${fr ? 'Le programme indicatif ci-dessous prévoit un départ de Paris à 07 h 00 et un retour vers 20 h 30. L’arrivée vers 11 h 30 correspond à environ 4 h 30 de trajet aller. Le départ du site est prévu entre 15 h 30 et 16 h 00, puis environ 4 h 30 à 5 h pour rentrer à Paris. Ces estimations dépendent de la circulation et des conditions sur place ; elles ne constituent pas des horaires garantis.' : 'The illustrative itinerary below starts in Paris at 07:00 and returns around 20:30. Arrival around 11:30 allows approximately 4½ hours for the outward journey. Departure from the site is planned for 15:30–16:00, followed by roughly 4½–5 hours back to Paris. Traffic and local conditions can change these estimates; they are not guaranteed arrival times.'}</p>
    <p>${fr ? 'La plage horaire sur place comprend la promenade guidée du village, le déjeuner, la visite facultative de l’abbaye et le retour au véhicule. Elle ne correspond pas à quatre heures de visite de l’abbaye. La prise en charge à l’hôtel, le transport aller-retour, la promenade guidée du village et l’eau sont inclus ; le billet d’entrée à l’abbaye, le déjeuner et les dépenses personnelles ne le sont pas.' : 'The time on site includes the guided village walk, lunch, an optional abbey visit and getting back to the vehicle. It does not mean four hours inside the abbey. Hotel pickup and drop-off, return transport, a guided village walk and drinking water are included; abbey admission, lunch and personal expenses are excluded.'}</p>
    <p>${fr ? 'Prévoyez des ruelles pavées en pente et des escaliers, avec une montée supplémentaire si vous visitez l’abbaye. Un véhicule privé ne supprime pas la marche dans le village. La distance et le temps de marche dépendent du lieu de dépose et des visites choisies : indiquez vos besoins de mobilité avant de réserver.' : 'Expect sloping cobbled lanes and stairs, with a further climb if you visit the abbey. Private transport does not remove walking through the village. Walking distance and time depend on the drop-off arrangements and the visits you choose: tell us about mobility needs before booking.'}</p>
    <p><a href="${fr ? '../en/' : ''}how-to-get-to-mont-saint-michel-from-paris.html"${fr ? ' lang="en"' : ''}>${fr ? 'Guide pratique des transports et de l’abbaye (en anglais)' : 'Read our practical guide to getting to Mont-Saint-Michel from Paris'}</a></p>
  </section>`;
}

function about(t) {
  return `<section class="section wrap about">
    <div>${section(t.aboutLabel, t.aboutTitle, t.aboutIntro)}<p>${t.aboutLanguage}</p>${button(quote(), t.nav[3])}</div>
    <aside class="details"><h2>${t.companyTitle}</h2>
      <dl><dt>${t.operator}</dt><dd>LG-Platform · SARL</dd>
      <dt>${t.office}</dt><dd>73 rue du Château<br>92100 Boulogne-Billancourt, France</dd>
      <dt>SIREN</dt><dd>949 853 394</dd><dt>SIRET</dt><dd>949 853 394 00011</dd>
      <dt>RCS</dt><dd>949 853 394 RCS Nanterre</dd>
      <dt>Email</dt><dd><a href="mailto:${email}">${email}</a></dd></dl>
      <a class="text-link" href="${registry}">${t.registryLabel} ${arrow}</a>
    </aside>
  </section>`;
}

function quotePage(t) {
  return `<section class="section wrap about quote">
    <div>${section(t.quoteLabel, t.quoteTitle, t.quoteIntro)}<a class="text-link" href="mailto:${email}">${email} ${arrow}</a></div>
    ${quoteForm(t)}
  </section>`;
}

function quoteForm(t, tour) {
  const [destination, date, travellers, name, phone, address, comments] = t.form;
  const subject = tour ? t.bookingSubject : t.subject;
  const tourData = tour ? ` data-tour="${tour.title}" data-tour-label="${destination}"` : '';
  const { minimum = 1, tiers } = tourDetails[tour?.slug] ?? {};
  const prices = Object.keys(tiers ?? {});
  const pricing = prices.length > 0;
  const french = t === copy.fr;
  const policy = privacy[french ? 'fr' : 'en'];
  const travellerInput = `<input id="travellers" name="travellers" type="number" min="${minimum}"${pricing ? ` max="${Math.max(...prices)}"` : ''}${tour ? ` value="${minimum}"` : ''} step="1" required>`;
  return `<form class="${tour ? 'form' : 'details form'}" data-quote data-tour-slug="${tour?.slug || ''}" data-email="${email}" data-subject="${subject}" data-tour-language="${t.defaultTourLanguage}"${tourData}>
      ${tour ? '' : `<label class="full">${destination}<select name="trip" required><option value="">${t.choose}</option>${t.cards.map(([title], i) => {
        const slug = slugs[i];
        return `<option value="${slug}" data-min-travellers="${tourDetails[slug]?.minimum ?? 1}">${title}</option>`;
      }).join('')}<option value="other">${t.other}</option></select></label>`}
      ${Object.entries(tourOptions).filter(([slug]) => !tour || tour.slug === slug).map(([slug, options]) => `<fieldset class="full tour-options" data-tour-options="${slug}"${tour ? '' : ' hidden disabled'}><legend>${french ? 'Options supplémentaires' : 'Optional extras'}</legend>${options.map(option => `<label class="tour-option"><input type="checkbox" name="extras" value="${option.id}" data-extra-price="${option.price}"><span>${option[french ? 'fr' : 'en']} — +€${option.price} ${french ? 'pour tout le groupe' : 'for the whole group'}</span></label>`).join('')}<p class="form-help">${french ? 'Facultatif. Le supplément est ajouté une seule fois au total du groupe.' : 'Optional. The supplement is added once to the group total.'}</p></fieldset>`).join('')}
      <label>${date}<input name="date" type="date" required></label>
      ${tour ? `<div class="traveller-field"><label for="travellers">${travellers}</label>
        <div class="traveller-stepper" data-traveller-stepper>
          <button type="button" data-step="-1" aria-label="${french ? 'Retirer un participant' : 'Remove one traveller'}" disabled>−</button>
          ${travellerInput}
          <button type="button" data-step="1" aria-label="${french ? 'Ajouter un participant' : 'Add one traveller'}" disabled>+</button>
        </div></div>` : `<label>${travellers}${travellerInput}</label>`}
      ${pricing ? `<div class="full booking-price" data-prices='${JSON.stringify(tiers)}'>
        <dl><div><dt>${french ? 'Prix par personne' : 'Price per person'}</dt><dd data-person-price>–</dd></div>
        <div><dt>${french ? 'Options pour le groupe' : 'Group extras'}</dt><dd data-extras-price>–</dd></div>
        <div><dt>${french ? 'Total du groupe' : 'Group total'}</dt><dd data-total-price>–</dd></div></dl>
        <p class="form-help">${french ? 'Le prix par personne correspond au tarif du tour, hors options.' : 'The per-person price is the tour rate, before optional extras.'}</p>
      </div>` : ''}
      ${tour ? `<div class="full"><button type="button" class="button" data-check disabled>${t.checkAvailability}</button><p class="form-help">${t.availabilityNote}</p></div>
      <fieldset class="booking-contact full" data-contact hidden disabled>` : ''}
      <label>${name}<input name="name" autocomplete="name" maxlength="120" required></label>
      <label>${phone}<input name="phone" type="tel" autocomplete="tel" maxlength="40" required></label>
      <label class="full">${address}<input name="email" type="email" autocomplete="email" maxlength="160" required></label>
      ${tour ? '' : `<label class="full">${comments}<textarea name="notes" rows="3" maxlength="700"></textarea></label>`}
      <label class="form-trap" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
      <div class="full"><button type="submit" class="button" disabled>${t.mailButton} ${arrow}</button><p id="mail-help" class="form-help">${t.mailHelp}</p><p class="form-help"><a href="privacy.html">${policy.title}</a></p></div>
      ${tour ? '</fieldset>' : ''}
      <div class="full" data-whatsapp-wrap hidden><a class="button secondary" data-whatsapp target="_blank" rel="noopener noreferrer">${french ? 'Poser une question sur WhatsApp' : 'Ask a question on WhatsApp'}</a></div>
      <p class="full" data-send-status role="status" hidden></p>
      <div class="full form-status" hidden><p role="status">${t.mailStatus} <a href="mailto:${email}">${email}</a>.</p>
        <textarea readonly aria-label="${subject}" rows="5"></textarea>
        <button type="button" class="button secondary" data-copy data-copied="${t.copied}">${t.copyRequest}</button>
      </div>
    </form>`;
}

const escapeAttribute = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const articleDate = (date, lang) => new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', {
  dateStyle: 'long', timeZone: 'UTC',
}).format(new Date(date + 'T12:00:00Z'));
const readingTime = (article, lang) => Math.max(1, Math.ceil([article[lang].intro, ...article[lang].sections.map(s => s.html)]
  .join(' ').replace(/<[^>]+>/g, ' ').split(/\s+/).length / 200));

function editorialMetadata(lang, page) {
  const article = publishedArticles.find(item => item.slug === page);
  if (!article && page !== 'journal') return '';
  const data = article?.[lang] ?? journal[lang];
  const cover = imageManifest[article?.cover ?? 'normandy.jpg'].variants.at(-1).src;
  const imageUrl = `${siteOrigin}/assets/${cover}`;
  const url = canonicalUrl(lang, page);
  const breadcrumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: copy[lang].nav[0], item: canonicalUrl(lang, 'index') },
      { '@type': 'ListItem', position: 2, name: journal[lang].name, item: canonicalUrl(lang, 'journal') },
      ...(article ? [{ '@type': 'ListItem', position: 3, name: data.title, item: url }] : []),
    ],
  };
  const structured = article ? {
    '@context': 'https://schema.org', '@type': 'Article', headline: data.title, description: data.description,
    mainEntityOfPage: url, image: imageUrl, inLanguage: lang,
    datePublished: article.published, dateModified: article.updated,
    author: { '@type': 'Organization', name: 'ProTours', url: canonicalUrl(lang, 'about') },
    publisher: { '@type': 'Organization', name: 'ProTours', url: siteOrigin },
  } : {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: journal[lang].name,
    description: data.description, url, inLanguage: lang,
    mainEntity: { '@type': 'ItemList', itemListElement: articlesFor(lang).map((item, index) => ({
      '@type': 'ListItem', position: index + 1, name: item[lang].title, url: canonicalUrl(lang, item.slug),
    })) },
  };
  return `<meta property="og:type" content="${article ? 'article' : 'website'}">
  <meta property="og:title" content="${escapeAttribute(data.title)}">
  <meta property="og:description" content="${escapeAttribute(data.description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${imageUrl}">
  <meta property="og:locale" content="${lang === 'fr' ? 'fr_FR' : 'en_GB'}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify([structured, breadcrumbs]).replaceAll('<', '\\u003c')}</script>`;
}

function journalCard(article, lang, heading = 'h2') {
  const data = article[lang];
  const j = journal[lang];
  return `<a class="journal-feature" href="${article.slug}.html">
    <figure>${responsiveImage(`../assets/${article.cover}`, data.coverAlt, true, '(max-width: 760px) calc(100vw - 32px), 650px', false, true)}</figure>
    <div class="journal-feature-copy">${kicker(j.category)}<${heading}>${data.title}</${heading}>
      <p>${data.description}</p><p class="article-meta"><time datetime="${article.published}">${articleDate(article.published, lang)}</time><span>${readingTime(article, lang)} ${j.minutes}</span></p>
      <span class="button secondary">${j.read}</span>
    </div></a>`;
}

function journalPage(lang) {
  const j = journal[lang];
  return `<section class="section wrap journal-index">${section(j.name, j.title, j.intro)}
    <div class="journal-list">${articlesFor(lang).map(article => journalCard(article, lang)).join('')}</div>
  </section>${cta(copy[lang])}`;
}

function journalTeaser(lang) {
  if (!articlesFor(lang).length) return '';
  const j = journal[lang];
  return `<section class="section wrap"><div class="section-heading"><div>${kicker(j.name)}<h2>${j.homeTitle}</h2><p>${j.homeIntro}</p></div>
    ${button('journal.html', j.all, true)}</div>${journalCard(articlesFor(lang)[0], lang, 'h3')}</section>`;
}

function articlePage(article, lang) {
  const j = journal[lang];
  const data = article[lang];
  const t = copy[lang];
  const related = article.related.map(slug => {
    const [title, summary] = t.cards[slugs.indexOf(slug)] ?? [];
    if (!title) throw new Error(`Unknown related tour: ${slug}`);
    return `<li><a href="${slug}.html"><h3>${title}</h3><p>${summary}</p><span>${t.cardAction}</span></a></li>`;
  }).join('');
  return `<article class="section wrap article-page">
    <nav class="breadcrumbs" aria-label="${lang === 'fr' ? 'Fil d’Ariane' : 'Breadcrumb'}"><a href="index.html">${t.nav[0]}</a><span aria-hidden="true">/</span><a href="journal.html">${j.name}</a></nav>
    <header class="article-header">${kicker(j.category)}<h1>${data.title}</h1><p class="lede">${data.intro}</p>
      <div class="article-meta"><a href="about.html">${j.author}</a><span>${j.published} <time datetime="${article.published}">${articleDate(article.published, lang)}</time></span>
      ${article.updated !== article.published ? `<span>${j.updated} <time datetime="${article.updated}">${articleDate(article.updated, lang)}</time></span>` : ''}<span>${readingTime(article, lang)} ${j.minutes}</span></div>
    </header>
    <figure class="article-cover">${responsiveImage(`../assets/${article.cover}`, data.coverAlt, false, '(max-width: 1100px) calc(100vw - 32px), 1100px', true)}</figure>
    <div class="article-layout"><aside class="article-toc"><nav aria-label="${j.contents}"><h2>${j.contents}</h2><ol>${data.sections.map(s => `<li><a href="#${s.id}">${s.title}</a></li>`).join('')}</ol></nav></aside>
      <div class="article-body">${data.sections.map(s => `<section id="${s.id}"><h2>${s.title}</h2>${s.html}</section>`).join('')}
      ${data.sources?.length ? `<section class="article-sources"><h2>${j.sources}</h2><ul>${data.sources.map(([label, url]) => `<li><a href="${url}">${label}</a></li>`).join('')}</ul></section>` : ''}</div></div>
    <section class="article-related"><h2>${j.related}</h2><p>${j.relatedIntro}</p><ul>${related}</ul></section>
    <a class="back-link" href="journal.html">${j.all}</a>
  </article>${cta(t)}`;
}

function legalPage({ title, updated, intro, sections }) {
  return `<section class="section wrap tour-page">
    <h1>${title}</h1><p>${updated}</p><p class="lede">${intro}</p>
    <div class="tour-sections">${sections.map(([heading, body]) =>
      `<section class="tour-section"><h2>${heading}</h2>${body}</section>`).join('')}</div>
  </section>`;
}

for (const [lang, t] of Object.entries(copy)) {
  const directory = new URL(`${lang}/`, root);
  await mkdir(directory, { recursive: true });
  const pages = [
    ['index', t.slider.slides[0][0], t.intro, home(t, lang)],
    ['destinations', t.nav[1], t.catalogIntro, destinations(t, lang)],
    ['journal', journal[lang].title, journal[lang].description, journalPage(lang)],
    ...articlesFor(lang).map(article => [article.slug, article[lang].title, article[lang].description, articlePage(article, lang)]),
    ['about', t.nav[2], t.aboutIntro, about(t)],
    ['quote', t.nav[3], t.quoteIntro, quotePage(t)],
    ['privacy', privacy[lang].title, privacy[lang].description, legalPage(privacy[lang])],
    ['offer', offer[lang].title, offer[lang].description, legalPage(offer[lang])],
    ...t.cards.map(([name, summary], i) => {
      const slug = slugs[i];
      const title = importedTours[lang]?.[slug] ? name : slug === 'champagne' ? t.tripTitle : name;
      const description = slug === 'champagne' && !importedTours[lang]?.[slug] ? t.champagneIntro : summary;
      const seo = lang === 'en' ? tourSeo[slug] : null;
      return [slug, seo?.title || title, seo?.description || description, tripPage(t, lang, slug, title, description)];
    }),
  ];
  await Promise.all(pages.map(([route, title, description, main]) =>
    writeFile(new URL(`${route}.html`, directory), layout(lang, route, title, description, main))));
  sitemapUrls.push(...pages.map(([route]) => canonicalUrl(lang, route)));
}

await cp(new URL('./assets/', import.meta.url), new URL('assets/', root), { recursive: true });
await cp(new URL('./assets/favicon.ico', import.meta.url), new URL('favicon.ico', root));
await cp(new URL('./assets/apple-touch-icon.png', import.meta.url), new URL('apple-touch-icon.png', root));
const t = copy[defaultLanguage];
const rootPage = html => html
  .replaceAll('../assets/', 'assets/').replace('../fr/', 'fr/')
  .replaceAll(/href="([a-z0-9-]+\.html(?:\?[^"]*)?)"/g, `href="${defaultLanguage}/$1"`);
await writeFile(new URL('index.html', root), rootPage(layout(defaultLanguage, 'index', t.slider.slides[0][0], t.intro, home(t, defaultLanguage))));
for (const [route, document] of [['privacy', privacy.en], ['offer', offer.en]]) {
  await writeFile(new URL(`${route}.html`, root), rootPage(layout(defaultLanguage, route, document.title, document.description, legalPage(document))));
}

await writeFile(new URL('robots.txt', root), `User-agent: *\nAllow: /\n\nSitemap: ${siteOrigin}/sitemap.xml\n`);
await writeFile(new URL('lead-config.json', root), JSON.stringify(Object.fromEntries(slugs.map((slug, index) => [slug, {
  en: copy.en.cards[index]?.[0], fr: copy.fr.cards[index]?.[0],
  minimum: tourDetails[slug]?.minimum || 1,
  maximum: Math.max(...Object.keys(tourDetails[slug]?.tiers || {}).map(Number), 99),
  sizes: Object.keys(tourDetails[slug]?.tiers || {}).map(Number),
  tiers: tourDetails[slug]?.tiers || {},
  options: tourOptions[slug] || [],
}]).concat([['other', { en: 'Other itinerary', fr: 'Autre itinéraire', minimum: 1, maximum: 99 }]]))));
await writeFile(new URL('sitemap.xml', root), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map(url => `  <url><loc>${url}</loc></url>`).join('\n')}
</urlset>
`);

const legacy = new URL('ru/', root);
await mkdir(legacy, { recursive: true });
await Promise.all([...navigation, 'quote', ...slugs].map(route => {
  const target = `../${defaultLanguage}/${route}.html`;
  return writeFile(new URL(`${route}.html`, legacy), `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>ProTours</title>
<script>location.replace(${JSON.stringify(target)} + location.search + location.hash)</script>
<meta http-equiv="refresh" content="0; url=${target}">
<a href="${target}">Continue to ProTours</a></html>`);
}));
