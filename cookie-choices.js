(() => {
  if (window.sowChoices) return;
  const key = 'sow_privacy_v1';
  const ga = 'G-85Z0LZQS16';
  const domain = /(^|\.)saunaonwheels\.life$/.test(location.hostname) ? '; Domain=saunaonwheels.life' : '';
  const gpc = navigator.globalPrivacyControl === true;
  const read = () => {
    if (gpc) return '00';
    try { return document.cookie.match(/(?:^|; *)sow_privacy_v1=([01]{2})(?:;|$)/)?.[1] || ''; }
    catch { return ''; }
  };
  const erase = pattern => {
    try {
      for (const entry of document.cookie.split(';')) {
        const name = entry.split('=')[0].trim();
        if (pattern.test(name)) for (const scope of new Set(['',domain,'; Domain='+location.hostname]))
          document.cookie = name+'=; Max-Age=0; Path=/'+scope+'; SameSite=Lax; Secure';
      }
    } catch {}
  };
  let state, loaded = false;
  const apply = (choice) => {
    if (state === choice) return;
    state = choice;
    const analytics = choice[0] === '1';
    window['ga-disable-'+ga] = !analytics;
    if (!analytics) {
      window.gtag = undefined;
      erase(/^_(ga($|_)|gid$|gat($|_))/);
    } else {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () {
        if (read()[0] === '1') window.dataLayer.push(arguments);
      };
      if (!loaded) {
        loaded = true;
        window.gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
        window.gtag('js',new Date());
        window.gtag('config',ga,{allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+location.pathname,page_referrer:document.referrer.split(/[?#]/)[0]});
        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://www.googletagmanager.com/gtag/js?id='+ga;
        document.head.appendChild(script);
      }
    }
    if (choice[1] !== '1') {
      window.fbq?.('consent','revoke');
      erase(/^_fb[pc]$/);
      try {
        Object.keys(localStorage).filter(k=>k.startsWith('sow-meta-purchase-')).forEach(k=>localStorage.removeItem(k));
      } catch {}
    }
    window.dispatchEvent(new Event('sow-choice'));
  };
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `
  <style>
  :host{all:initial;color-scheme:light}
  [hidden]{display:none!important}
  section{position:fixed;z-index:2147483600;bottom:max(12px,env(safe-area-inset-bottom));left:12px;width:min(435px,calc(100vw - 24px));box-sizing:border-box;max-height:80dvh;overflow:auto;padding:18px;background:#fffaf2;color:#202f29;border:1px solid #d1c7b8;border-radius:16px;box-shadow:0 6px 38px #0003;font:15px/1.45 Arial,sans-serif}
  h2{font:600 21px/1.2 Georgia,serif;margin:0 0 7px}
  p{margin:5px 0 12px}a,button{color:inherit}a{text-underline-offset:3px}
  div{display:flex;gap:9px}button{cursor:pointer;font:600 15px Arial;background:#203d33;color:white;border:0;border-radius:24px;min-height:44px;flex:1}
  #manage{background:none;color:#203d33;text-decoration:underline;text-underline-offset:3px;display:block;margin:8px auto -7px;min-height:36px}
  label{display:flex;align-items:center;gap:8px;margin:10px 0}input{width:19px;height:19px;accent-color:#203d33}
  :focus-visible{outline:3px solid #bc521a;outline-offset:2px}
  </style>
  <section hidden aria-labelledby="title" role="region">
  <h2 id="title" tabindex="-1">Your cookie choices</h2>
  <p>We use essential storage for booking. With your permission, Google Analytics helps us understand visits and Meta Pixel measures ads on booking pages. You can book either way. <a href="https://saunaonwheels.life/privacy/" target="_blank" rel="noopener">Privacy Policy</a></p>
  <article hidden><label><input type="checkbox" id="ga">Google Analytics</label><label><input type="checkbox" id="meta">Meta advertising measurement</label></article>
  <p id="notice" role="status" hidden></p>
  <div><button id="reject">Reject all</button><button id="accept">Accept all</button></div>
  <button id="manage">Customize</button>
  </section>`;
  const el = id => root.getElementById(id);
  const panel = root.querySelector('section');
  const details = root.querySelector('article');
  const notice = el('notice');
  let opener;
  function show(custom) {
    const current = read();
    panel.hidden = false;
    details.hidden = !custom || gpc;
    el('ga').checked = current[0] === '1';
    el('meta').checked = current[1] === '1';
    el('manage').textContent = custom ? 'Save choices' : 'Customize';
    el('manage').hidden = el('accept').hidden = gpc; notice.hidden = !gpc;
    el('reject').textContent = gpc ? 'Close' : 'Reject all';
    notice.textContent = gpc ? 'Global Privacy Control is on. All optional cookies are off.' : '';
    if (custom) el('title').focus();
  }
  function close() { panel.hidden = true; opener?.focus(); }
  function save(value) {
    if (gpc) return close();
    try { document.cookie = key+'='+value+'; Path=/; Max-Age=15552000; SameSite=Lax; Secure'+domain; } catch {}
    const saved = read();
    if (saved !== value) {
      apply('00');
      notice.hidden = false;
      notice.textContent = 'Your browser could not save this choice. Optional tracking is off on this page.';
      el('reject').textContent = 'Close';
      el('reject').onclick = close;
      return;
    }
    apply(saved);
    close();
  }
  el('reject').onclick = () => save('00');
  el('accept').onclick = () => save('11');
  el('manage').onclick = () => details.hidden ? show(true) : save(Number(el('ga').checked)+''+Number(el('meta').checked));
  panel.onkeydown = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('click',e=>{
    const trigger = e.target.closest?.('[data-sow-settings]');
    if (trigger) { e.preventDefault(); opener=trigger; show(true); }
  });
  window.sowChoices = read;
  function sync() {
    const next=read();
    if (state===next) return;
    apply(next);
    if (!next && !location.pathname.startsWith('/privacy')) show(false);
    else panel.hidden=true;
  }
  window.addEventListener('pageshow',sync);
  window.addEventListener('focus',sync);
  document.addEventListener('visibilitychange',sync);
  window.setInterval(sync,2000);
  sync();
})();
