const form = document.querySelector('[data-quote]');
const selectedExtras = () => [...(form?.querySelectorAll('input[name="extras"]:checked') || [])].filter(input => !input.closest('fieldset').disabled);
const carousel = document.querySelector('[data-carousel]');

// One lightweight, persistent contact link on every page; no external widget.
fetch('/api/form-config', { signal: AbortSignal.timeout(5000) })
  .then(response => response.ok ? response.json() : {})
  .then(config => {
    if (!/^\d{8,15}$/.test(config.whatsappNumber || '')) return;
    const language = document.documentElement.lang;
    const french = language === 'fr';
    const title = form?.dataset.tour || '';
    const slug = form?.dataset.tourSlug || 'general';
    const message = title
      ? (french ? `Bonjour ProTours, j’ai une question sur : ${title}.` : `Hello ProTours, I have a question about: ${title}.`)
      : (french ? 'Bonjour ProTours, j’ai une question sur vos excursions.' : 'Hello ProTours, I have a question about your tours.');
    const link = document.createElement('a');
    link.className = 'floating-whatsapp';
    link.href = `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(message)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', french ? 'Poser une question sur WhatsApp' : 'Ask a question on WhatsApp');
    link.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm0 23.6a10.5 10.5 0 0 1-5.4-1.5l-.4-.2-3.9 1 1-3.8-.3-.4A10.6 10.6 0 1 1 16 26.6Zm5.8-7.9c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.3-.7.1a8.6 8.6 0 0 1-4.2-3.7c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.6l-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.4-1.1 1.1-1.1 2.6s1.1 3 1.3 3.2c.1.2 2.2 3.4 5.3 4.7 2 .8 2.8.9 3.8.7.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.2-.3-.2-.5-.4Z"/></svg><span>WhatsApp</span>';
    link.addEventListener('click', () => document.dispatchEvent(new CustomEvent('protours:whatsapp-click', {
      detail: { tour_slug: slug, language },
    })));
    document.body.append(link);
    const banner = document.querySelector('[data-consent]');
    const position = () => {
      const height = banner && !banner.hidden ? window.innerHeight - banner.getBoundingClientRect().top + 12 : 0;
      link.style.setProperty('--consent-offset', `${height}px`);
    };
    if (banner) {
      new MutationObserver(position).observe(banner, { attributes: true, attributeFilter: ['hidden'] });
      new ResizeObserver(position).observe(banner);
    }
    window.addEventListener('resize', position, { passive: true });
    position();
  }).catch(() => { /* Keep page and booking flow available if configuration fails. */ });

for (const gallery of document.querySelectorAll('[data-gallery]')) {
  const track = gallery.querySelector('[data-photo-track]');
  const revealPhotos = () => {
    for (const img of track.querySelectorAll('img[data-gallery-src]')) {
      if (img.dataset.gallerySrcset) img.srcset = img.dataset.gallerySrcset;
      img.src = img.dataset.gallerySrc;
      delete img.dataset.gallerySrc;
      delete img.dataset.gallerySrcset;
    }
  };
  for (const event of ['pointerdown', 'focusin', 'wheel', 'touchstart', 'scroll']) gallery.addEventListener(event, revealPhotos, { once: true, passive: true });
  const controls = gallery.querySelector('.photo-controls');
  if (!controls) continue;
  const move = direction => { revealPhotos(); track.scrollBy({ left: direction * track.clientWidth }); };
  controls.querySelector('[data-photo-prev]').addEventListener('click', () => move(-1));
  controls.querySelector('[data-photo-next]').addEventListener('click', () => move(1));
  if (gallery.classList.contains('card-art')) {
    track.addEventListener('wheel', event => {
      if (event.ctrlKey || event.deltaX || !event.deltaY) return;
      const end = track.scrollWidth - track.clientWidth;
      if (event.deltaY < 0 ? track.scrollLeft <= 1 : track.scrollLeft >= end - 1) return;
      event.preventDefault();
      move(Math.sign(event.deltaY));
    }, { passive: false });
  }
  controls.hidden = false;
}

if (carousel) {
  const slides = [...carousel.querySelectorAll('[data-slide]')];
  const dots = [...carousel.querySelectorAll('[data-slide-to]')];
  const controls = carousel.querySelector('[data-carousel-controls]');
  const count = carousel.querySelector('[data-slide-count]');
  const status = carousel.querySelector('[data-slide-status]');
  const total = String(slides.length).padStart(2, '0');
  let active = 0;

  function showSlide(index) {
    const next = (index + slides.length) % slides.length;
    if (next === active) return;
    slides[active].hidden = true;
    dots[active].setAttribute('aria-pressed', 'false');
    active = next;
    slides[active].hidden = false;
    dots[active].setAttribute('aria-pressed', 'true');
    count.textContent = `${String(active + 1).padStart(2, '0')} / ${total}`;
    status.textContent = `${active + 1} / ${slides.length} — ${slides[active].querySelector('h1').textContent}`;
  }

  dots.forEach((dot, index) => dot.addEventListener('click', () => showSlide(index)));
  controls.querySelector('[data-slide-prev]').addEventListener('click', () => showSlide(active - 1));
  controls.querySelector('[data-slide-next]').addEventListener('click', () => showSlide(active + 1));
  controls.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showSlide(active + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  let swipe;
  carousel.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.pointerType === 'mouse' || !event.target.closest('.hero-slide-photo')) return;
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  carousel.addEventListener('pointercancel', event => {
    if (swipe?.id === event.pointerId) swipe = undefined;
  });
  carousel.addEventListener('pointerup', event => {
    if (swipe?.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = undefined;
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.25) showSlide(active - Math.sign(dx));
  });
  controls.hidden = false;
}

if (form) {
  const trip = form.elements.namedItem('trip');
  const fromLink = new URLSearchParams(location.search).get('trip');
  if (trip && fromLink && Array.from(trip.options).some(option => option.value === fromLink)) {
    trip.value = fromLink;
    const switcher = document.querySelector('[data-language]');
    const alternate = new URL(switcher.href);
    alternate.searchParams.set('trip', fromLink);
    switcher.href = alternate.href;
  }
  if (trip) {
    const travellers = form.elements.namedItem('travellers');
    const updateMinimum = () => {
      travellers.min = trip.selectedOptions[0]?.dataset.minTravellers ?? '1';
    };
    trip.addEventListener('change', updateMinimum);
    updateMinimum();
  }

  const now = new Date();
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-');
  const dateInput = form.elements.namedItem('date');
  if (trip) {
    const updateExtras = () => {
      for (const group of form.querySelectorAll('[data-tour-options]')) {
        const active = group.dataset.tourOptions === trip.value;
        group.hidden = !active;
        group.disabled = !active;
        if (!active) for (const input of group.querySelectorAll('input')) input.checked = false;
      }
    };
    trip.addEventListener('change', updateExtras);
    updateExtras();
  }
  dateInput.min = date;
  const travellers = form.elements.namedItem('travellers');
  const priceBox = form.querySelector('[data-prices]');
  const tiers = priceBox ? JSON.parse(priceBox.dataset.prices) : null;
  const stepper = form.querySelector('[data-traveller-stepper]');
  if (stepper) {
    const buttons = [...stepper.querySelectorAll('[data-step]')];
    const available = tiers ? Object.keys(tiers).map(Number).sort((a, b) => a - b) : null;
    const min = Number(travellers.min);
    function nextCount(direction) {
      const count = travellers.valueAsNumber;
      if (!Number.isFinite(count)) return min;
      if (available) {
        return direction < 0 ? available.findLast(size => size < count) : available.find(size => size > count);
      }
      const next = direction < 0 ? Math.ceil(count) - 1 : Math.floor(count) + 1;
      return next >= min ? next : undefined;
    }
    function updateButtons() {
      for (const button of buttons) button.disabled = nextCount(Number(button.dataset.step)) === undefined;
    }
    for (const button of buttons) {
      button.addEventListener('click', () => {
        const count = nextCount(Number(button.dataset.step));
        if (count === undefined) return;
        travellers.value = String(count);
        travellers.dispatchEvent(new Event('input', { bubbles: true }));
      });
    }
    travellers.addEventListener('input', updateButtons);
    updateButtons();
  }
  if (priceBox) {
    const person = priceBox.querySelector('[data-person-price]');
    const total = priceBox.querySelector('[data-total-price]');
    const money = new Intl.NumberFormat(document.documentElement.lang, {
      style: 'currency', currency: 'EUR', minimumFractionDigits: 0,
    });
    const updatePrice = () => {
      const count = travellers.valueAsNumber;
      const amount = tiers[count];
      person.textContent = amount === undefined ? '–' : money.format(amount);
      const supplement = selectedExtras().reduce((sum, input) => sum + Number(input.dataset.extraPrice), 0);
      priceBox.querySelector('[data-extras-price]').textContent = money.format(supplement);
      total.textContent = amount === undefined ? '–' : money.format(Math.round(amount * 100) * count / 100 + supplement);
      travellers.setCustomValidity(Number.isInteger(count) && amount === undefined
        ? (document.documentElement.lang === 'fr' ? 'Choisissez un nombre de participants couvert par le tarif.' : 'Choose a group size with an available price.')
        : '');
    };
    travellers.addEventListener('input', updatePrice);
    for (const input of form.querySelectorAll('input[name="extras"]')) input.addEventListener('change', updatePrice);
    updatePrice();
  }
  const check = form.querySelector('[data-check]');
  const contact = form.querySelector('[data-contact]');
  if (check) {
    check.disabled = false;
    check.addEventListener('click', () => {
      if (!dateInput.reportValidity() || !travellers.reportValidity()) return;
      contact.hidden = false;
      contact.disabled = false;
      form.elements.namedItem('name').focus();
    });
  }

  const status = form.querySelector('.form-status');
  const draft = status.querySelector('textarea');
  const copy = status.querySelector('[data-copy]');
  const originalCopyLabel = copy.textContent;
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = false;
  const french = document.documentElement.lang === 'fr';
  const sendStatus = form.querySelector('[data-send-status]');
  let emailEnabled = false;
  let pending = false;
  let accepted = false;
  let requestId = crypto.randomUUID();
  let lastPayload = '';
  const configuration = fetch('/api/form-config', { signal: AbortSignal.timeout(5000) }).then(response => response.ok ? response.json() : {})
    .then(config => {
      emailEnabled = config.enabled === true;
      if (emailEnabled) {
        submit.textContent = french ? 'Envoyer la demande' : 'Send request';
        form.querySelector('#mail-help').textContent = french
          ? 'Nous vous répondrons par e-mail après vérification de la disponibilité.'
          : 'We will reply by email after checking availability.';
      }
      const link = form.querySelector('[data-whatsapp]');
      const number = config.whatsappNumber;
      if (!/^\d{8,15}$/.test(number || '')) return;
      const updateWhatsApp = () => {
        const title = form.dataset.tour || trip?.selectedOptions?.[0]?.textContent || '';
        const slug = form.dataset.tourSlug || trip?.value || '';
        form.querySelector('[data-whatsapp-wrap]').hidden = !slug;
        link.dataset.tourSlug = slug;
        const message = french ? `Bonjour ProTours, j’ai une question sur : ${title}.` : `Hello ProTours, I have a question about: ${title}.`;
        link.href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
      };
      trip?.addEventListener('change', updateWhatsApp);
      updateWhatsApp();
      link.addEventListener('click', () => document.dispatchEvent(new CustomEvent('protours:whatsapp-click', {
        detail: { tour_slug: link.dataset.tourSlug, language: document.documentElement.lang },
      })));
    }).catch(() => { /* Keep the established email-draft fallback available. */ });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || accepted) return;
    if (contact?.disabled) {
      check.click();
      return;
    }
    if (!form.reportValidity()) return;
    pending = true;
    submit.disabled = true;
    await configuration;
    if (emailEnabled) {
      const payload = {
        tour_slug: form.dataset.tourSlug || trip?.value,
        language: document.documentElement.lang,
        date: dateInput.value, travellers: travellers.valueAsNumber,
        name: form.elements.namedItem('name').value.trim(),
        phone: form.elements.namedItem('phone').value.trim(),
        email: form.elements.namedItem('email').value.trim(),
        notes: form.elements.namedItem('notes')?.value.trim() || '',
        extras: selectedExtras().map(input => input.value),
        website: form.elements.namedItem('website').value,
      };
      const fingerprint = JSON.stringify(payload);
      if (lastPayload && lastPayload !== fingerprint) requestId = crypto.randomUUID();
      lastPayload = fingerprint;
      sendStatus.hidden = false;
      sendStatus.textContent = french ? 'Envoi en cours…' : 'Sending…';
      try {
        const response = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, id: requestId }), signal: AbortSignal.timeout(30000) });
        const result = await response.json();
        if (!response.ok || result.success !== true || result.id !== requestId) throw new Error('not_accepted');
        accepted = true;
        sendStatus.textContent = french ? `Votre demande a été envoyée. Référence : ${result.id}. Nous confirmerons la disponibilité par e-mail.` : `Your request has been sent. Reference: ${result.id}. We will confirm availability by email.`;
        document.dispatchEvent(new CustomEvent('protours:lead-success', { detail: { id: result.id, tour_slug: payload.tour_slug, language: payload.language } }));
      } catch {
        sendStatus.textContent = french ? `L’envoi n’a pas été confirmé. Vous pouvez réessayer ou nous écrire à ${form.dataset.email}.` : `Sending was not confirmed. You can try again or email ${form.dataset.email}.`;
      } finally { pending = false; submit.disabled = accepted; }
      return;
    }
    const fields = form.querySelectorAll('label');
    const { tour, tourLabel } = form.dataset;
    const lines = tour ? [`${tourLabel}: ${tour}`] : [];
    for (const label of fields) {
      const control = label.control;
      if (!control || control.name === 'website' || control.name === 'extras') continue;
      const value = control.selectedOptions?.[0]?.textContent ?? control.value.trim();
      if (value) lines.push(`${label.firstChild.textContent.trim()}: ${value}`);
    }
    lines.push(form.dataset.tourLanguage);
    for (const input of selectedExtras()) lines.push(`${input.parentElement.textContent.trim()}`);

    draft.value = lines.join('\n');
    copy.textContent = originalCopyLabel;
    status.hidden = false;
    const subject = encodeURIComponent(form.dataset.subject);
    const body = encodeURIComponent(lines.join('\r\n'));
    window.location.href = `mailto:${form.dataset.email}?subject=${subject}&body=${body}`;
    pending = false;
    submit.disabled = false;
  });

  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(draft.value);
      copy.textContent = copy.dataset.copied;
    } catch {
      draft.focus();
      draft.select();
    }
  });
}
