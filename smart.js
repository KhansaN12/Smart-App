/* GlycoAtlas: SMART OAuth session and authenticated read-only FHIR access. */
let smartSession, activeSmartClient;
let signingOut = false;
const GLYCO_SIGNED_OUT = 'glycoatlas.signed-out.v1';
const GLYCO_FILTERS = 'glycoatlas.directory.filters.v1';

function signedOutFlag() {
  try {
    return sessionStorage.getItem(GLYCO_SIGNED_OUT) === '1';
  } catch {
    return false;
  }
}

function clearGlycoSession() {
  // The pinned SMART SDK stores its current state-key as JSON under SMART_KEY,
  // and the token response under that state-key. Remove only app session data.
  try {
    const raw = sessionStorage.getItem('SMART_KEY');
    let storedKey;
    if (raw) {
      try {
        storedKey = JSON.parse(raw);
      } catch {
        storedKey = raw;
      }
    }
    const keys = new Set(['SMART_KEY', GLYCO_FILTERS]);
    if (typeof storedKey === 'string' && storedKey) keys.add(storedKey);
    if (typeof activeSmartClient?.state?.key === 'string')
      keys.add(activeSmartClient.state.key);
    for (const k of keys) sessionStorage.removeItem(k);
    sessionStorage.setItem(GLYCO_SIGNED_OUT, '1');
  } catch (e) {
    /* No browser storage is accessible. */
  }
  if (activeSmartClient?.state) activeSmartClient.state.tokenResponse = {};
  activeSmartClient = undefined;
  smartSession = undefined;
}

function goToLanding(status) {
  location.replace(
    './health.html?v=20261219-account' +
      (status ? '&status=' + encodeURIComponent(status) : '')
  );
}

function signOut() {
  if (signingOut) return;
  signingOut = true;
  // Immediately conceal any patient information while the page is leaving.
  for (const host of document.querySelectorAll('main,#clinicianAccount'))
    host.hidden = true;
  clearGlycoSession();
  goToLanding('signed-out');
}

// prevent previously viewed patient information appearing from the back cache
window.addEventListener('pagehide', () => {
  if (activeSmartClient)
    for (const host of document.querySelectorAll('main,#clinicianAccount'))
      host.hidden = true;
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted && document.querySelector('#clinicianAccount')) {
    if (signedOutFlag()) goToLanding('signed-out');
    else location.reload();
  }
});

function hasResourceRead(client, resource) {
  const granted = String(
    client.state.tokenResponse?.scope || client.state.scope || ''
  ).split(/\s+/);
  return granted.some((scope) => {
    const match = scope.match(/^user\/([^.]*)\.([^?]+)$/);
    return (
      match &&
      (match[1] === resource || match[1] === '*') &&
      (match[2] === 'read' ||
        match[2] === '*' ||
        (match[2].includes('r') && match[2].includes('s')))
    );
  });
}

function requireSmart() {
  if (signingOut) return Promise.reject(new Error('Signed out'));
  if (!smartSession)
    smartSession = (async () => {
      const params = new URLSearchParams(location.search);
      const callback = params.has('code') && params.has('state');
      if (signedOutFlag() && !callback) throw new Error('Please sign in again.');
      if (!window.FHIR?.oauth2)
        throw new Error('SMART client could not load. Please sign in again.');
      const client = await FHIR.oauth2.ready();
      if (
        !client.state?.tokenResponse?.access_token ||
        !hasResourceRead(client, 'Patient')
      )
        throw new Error(
          'A clinician SMART session with patient read access is required.'
        );
      const base = new URL(client.state.serverUrl);
      if (
        base.protocol !== 'https:' ||
        base.hostname !== 'launch.smarthealthit.org' ||
        !/^\/v\/r4\/(?:sim\/[A-Za-z0-9_-]+\/)?fhir\/?$/.test(base.pathname)
      )
        throw new Error(
          'This educational app requires the authorized SMART Health IT R4 sandbox.'
        );
      base.pathname = base.pathname.replace(/\/+$/, '') + '/';
      base.search = '';
      base.hash = '';
      if (client.user?.resourceType && client.user.resourceType !== 'Practitioner')
        throw new Error('A clinician account is required.');
      if (signingOut) throw new Error('Signed out');
      // A new successful authorization replaces the signed-out marker.
      activeSmartClient = client;
      try {
        sessionStorage.removeItem(GLYCO_SIGNED_OUT);
      } catch (e) {}
      return { client, base };
    })().catch((error) => {
      smartSession = undefined;
      throw error;
    });
  return smartSession;
}

function fhirURL(path, base) {
  const value = String(path);
  const url = new URL(
    value.startsWith('/') && !value.startsWith('//')
      ? value.replace(/^\/+/, '')
      : value,
    base
  );
  const onAuthorizedBase =
    url.pathname === base.pathname.slice(0, -1) ||
    url.pathname.startsWith(base.pathname);
  if (url.origin !== base.origin || !onAuthorizedBase || url.username || url.password)
    throw new Error('Unexpected FHIR endpoint or pagination link.');
  url.hash = '';
  url.searchParams.set('_format', 'json');
  return url;
}

async function smartRead(path, signal) {
  const { client, base } = await requireSmart();
  const url = fhirURL(path, base);
  return client.request(
    {
      url: url.href,
      method: 'GET',
      signal,
      cache: 'no-store',
      headers: { Accept: 'application/fhir+json' },
    },
    { pageLimit: 1 }
  );
}

async function mayReadResource(resource) {
  try {
    return hasResourceRead((await requireSmart()).client, resource);
  } catch {
    return false;
  }
}

function practitionerDisplayName(practitioner) {
  const list = practitioner.name || [];
  const name =
    list.find((n) => n.use === 'official') ||
    list.find((n) => n.use === 'usual') ||
    list.find((n) => n.use !== 'old');
  if (!name) return '';
  const parts = [
    ...(name.prefix || []),
    ...(name.given || []),
    name.family,
    ...(name.suffix || []),
  ].filter(Boolean);
  return (name.text || parts.join(' ')).trim();
}

function setupClinicianAccount(client) {
  const menu = document.getElementById('clinicianAccount');
  if (!menu) return;
  menu.hidden = false;
  const label = document.getElementById('clinicianName'),
    summary = menu.querySelector('summary');
  document.getElementById('signOutButton').onclick = signOut;
  document.addEventListener('click', (event) => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  menu.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      summary.focus();
    }
  });
  // The SDK resolves fhirUser from the identity token. Read only that matching
  // Practitioner from the already authorized FHIR base, without blocking the dashboard.
  const id = client.user?.id;
  if (
    client.user?.resourceType !== 'Practitioner' ||
    !id ||
    !hasResourceRead(client, 'Practitioner')
  )
    return;
  if (!/^[A-Za-z0-9.-]{1,64}$/.test(id)) return;
  smartRead('/Practitioner/' + encodeURIComponent(id))
    .then((record) => {
      if (signingOut || record.resourceType !== 'Practitioner' || record.id !== id)
        return;
      const name = practitionerDisplayName(record);
      if (name) {
        label.textContent = name;
        document.getElementById('clinicianRole').hidden = false;
        summary.setAttribute('aria-label', name + ' — clinician account');
      }
    })
    .catch(() => {
      /* Keep the generic Clinician label if identity reading is unavailable. */
    });
}
