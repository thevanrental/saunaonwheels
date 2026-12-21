document.addEventListener('DOMContentLoaded', () => {
  // Keep decorative videos playing when media is ready or the visitor returns.
  document.querySelectorAll('video[autoplay]').forEach((video) => {
    video.defaultMuted = true;
    video.muted = true;
    const play = () => {
      if (document.visibilityState === 'visible' && video.paused) {
        video.play().catch(() => {});
      }
    };
    video.addEventListener('loadeddata', play);
    video.addEventListener('canplay', play);
    document.addEventListener('visibilitychange', play);
    document.addEventListener('pointerdown', play);
    document.addEventListener('keydown', play);
    window.addEventListener('pageshow', play);
    play();
  });

  const bookingAppUrl = 'https://booking.saunaonwheels.life/booking';
  const bookingRoutes = new Map([
    ['https://buy.stripe.com/7sYaEXgzMfoZd987rf2kw05', `${bookingAppUrl}?package=three-hour`],
    ['https://buy.stripe.com/fZu6oH5V8ccNd9826V2kw04', `${bookingAppUrl}?package=full-day`],
    ['https://calendly.com/gavrilkoff/30min', `${bookingAppUrl}?package=three-hour`],
    ['https://calendly.com/gavrilkoff/all-day-mobile-sauna-orange-county', `${bookingAppUrl}?package=full-day`],
    ['https://calendly.com/gavrilkoff/sauna-event', bookingAppUrl],
  ]);

  document.querySelectorAll('a[href]').forEach((link) => {
    const localBookingLink = link.origin === window.location.origin && link.pathname.replace(/\/+$/, '') === '/booking';
    const destination = localBookingLink ? `${bookingAppUrl}${link.search}` : bookingRoutes.get(link.href);
    if (!destination) return;

    link.href = destination;
    link.removeAttribute('target');
    link.removeAttribute('rel');
  });

  const menu = document.querySelector('.menu-overlay');
  const openMenu = document.querySelector('.menu-button');
  const closeMenu = document.querySelector('.menu-close');
  openMenu?.setAttribute('aria-expanded', 'false');

  const setMenu = (open) => {
    if (!menu) return;
    if (!open) openMenu?.focus({ preventScroll: true });
    openMenu?.setAttribute('aria-expanded', String(open));
    menu.inert = !open;
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      document.addEventListener('keydown', handleMenuKey, true);
      menu.scrollTop = 0;
      closeMenu?.focus({ preventScroll: true });
    } else {
      document.removeEventListener('keydown', handleMenuKey, true);
    }
  };

  const handleMenuKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setMenu(false);
      return;
    }
    if (e.key !== 'Tab' || e.ctrlKey || e.metaKey) return;
    // Safari may skip links on Tab. Step through the menu in DOM order.
    const items = Array.from(menu.querySelectorAll('button:enabled, a[href]'));
    if (!items.length) return;
    e.preventDefault();
    if (e.shiftKey) items.reverse();
    const index = items.indexOf(document.activeElement);
    items[(index + 1) % items.length].focus();
  };

  openMenu?.addEventListener('click', () => setMenu(true));
  closeMenu?.addEventListener('click', () => setMenu(false));
  menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));

  const form = document.getElementById('private-event-form');
  if (!form) return;

  const trackLead = (method) => {
    if (typeof window.gtag !== 'function') return;
    window.gtag('event', 'generate_lead', {
      method,
      lead_type: 'private_event',
      transport_type: 'beacon',
    });
  };

  const requestData = () => {
    const data = new FormData(form);
    const value = (name) => String(data.get(name) || '').trim();
    const yesNo = (name) => data.get(name) ? 'Yes' : 'No';
    const subject = value('subject');
    const body = [
      'Custom Event / Production Request — Sauna on Wheels', '',
      `Name: ${value('firstName')} ${value('lastName')}`,
      `Email: ${value('email')}`,
      `Phone / WhatsApp: ${value('phone') || 'Not provided'}`,
      `Event / Project Type: ${value('projectType')}`,
      `Company / Production Company: ${value('company') || 'Not provided'}`,
      `Subject: ${subject}`,
      `Event / shoot date: ${value('eventDate') || 'Not provided'}`,
      `Location: ${value('location') || 'Not provided'}`,
      `Guests / crew size: ${value('guestCount') || 'Not provided'}`,
      `Requested number of saunas: ${value('saunaCount') || 'Not sure yet'}`,
      `Cold plunge requested: ${yesNo('coldPlunge')}`,
      `Event / production staff requested: ${yesNo('staff')}`,
      '', 'Request:', value('request'),
    ].join('\n');
    return { subject, body };
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const { subject, body } = requestData();
    trackLead('email');
    window.location.href = `mailto:info@saunaonwheels.life?subject=${encodeURIComponent(`[Custom Request] ${subject}`)}&body=${encodeURIComponent(body)}`;
  });

  form.querySelector('.whatsapp')?.addEventListener('click', () => {
    if (!form.reportValidity()) return;
    const { body } = requestData();
    trackLead('whatsapp');
    window.open(`https://wa.me/13236107634?text=${encodeURIComponent(body)}`, '_blank', 'noopener,noreferrer');
  });
});
