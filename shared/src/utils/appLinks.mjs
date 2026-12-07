export const HOME_APP_PATH = '/home/';

const LOCAL_PORTS = {
  '/home/': '5179',
  '/kinhdich/': '5173',
  '/tarot/': '5174',
  '/tuvi/': '5175',
  '/talk/': '5176',
  '/note/': '5177',
  '/spiritnow/': '5178',
};

export function getAppLink(path, env, location) {
  if (!location || !LOCAL_PORTS[path]) return path;

  if (env?.DEV) {
    // Keep the current app's link on its actual port, including custom preview ports.
    if (location.pathname?.startsWith(path)) return path;
    const target = new URL(path, location.href);
    target.port = LOCAL_PORTS[path];
    return target.toString();
  }

  if (location.hostname === 'vunph.click') {
    return new URL(path, 'https://vunph.id.vn').toString();
  }

  return path;
}
