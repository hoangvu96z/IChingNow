export const HOME_APP_PATH = '/home/';

const LOCAL_PORTS = {
  '/': '5179',
  '/home/': '5179',
  '/kinhdich/': '5173',
  '/tarot/': '5174',
  '/tuvi/': '5175',
  '/talk/': '5176',
  '/note/': '5177',
  '/spiritnow/': '5178',
};

const SUBDOMAIN_URLS = {
  '/': 'https://huyenhocapp.com/',
  '/home/': 'https://huyenhocapp.com/',
  '/kinhdich/': 'https://kinhdich.huyenhocapp.com/',
  '/tarot/': 'https://tarot.huyenhocapp.com/',
  '/tuvi/': 'https://tuvi.huyenhocapp.com/',
  '/talk/': 'https://talk.huyenhocapp.com/',
  '/note/': 'https://note.huyenhocapp.com/',
  '/spiritnow/': 'https://spiritnow.huyenhocapp.com/',
};

function isKnownEcosystemHost(hostname) {
  const host = String(hostname || '').toLowerCase();
  return (
    host === 'huyenhocapp.com' ||
    host.endsWith('.huyenhocapp.com') ||
    host === 'vunph.id.vn' ||
    host === 'www.vunph.id.vn' ||
    host === 'vunph.click' ||
    host === 'www.vunph.click'
  );
}

export function getAppLink(path, env, location) {
  if (!location || !SUBDOMAIN_URLS[path]) return path;

  const targetPort = LOCAL_PORTS[path];
  if (env?.DEV) {
    // Keep the current app's link relative on its own local dev port.
    if (
      String(location.port || '') === targetPort ||
      (path !== '/' && path !== '/home/' && location.pathname?.startsWith(path))
    ) {
      return '/';
    }
    const target = new URL('/', location.href);
    target.port = targetPort;
    return target.toString();
  }

  if (isKnownEcosystemHost(location.hostname)) {
    const targetUrl = new URL(SUBDOMAIN_URLS[path]);
    const currentHost = String(location.hostname || '').toLowerCase();
    const isSameHomeHost =
      targetUrl.hostname === 'huyenhocapp.com' &&
      (currentHost === 'huyenhocapp.com' || currentHost === 'www.huyenhocapp.com');
    if (currentHost === targetUrl.hostname || isSameHomeHost) {
      return '/';
    }
    return targetUrl.toString();
  }

  return path;
}
