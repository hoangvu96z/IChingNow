import {
  getSsoApiBase,
  getSsoLoginUrl,
  takeSsoCodeFromUrl,
  createSsoCodeExchangeCoordinator,
  fetchSsoSession,
  isSessionRejected,
  ssoFetch,
  clearSsoBearerToken,
} from '../../shared/src/utils/ssoConfig.mjs';
import { getNoteImageEndpoint, getNoteAudioEndpoint } from './noteImages.mjs';
import { normalizeNoteTags } from '../../shared/src/utils/saveToNoteNow.mjs';
// NoteNow API utility

const SSO_BASE = getSsoApiBase({ DEV: import.meta.env.DEV, VITE_SSO_URL: import.meta.env.VITE_SSO_URL });

const GUEST_TOKEN_KEY = 'notenow_guest_token';
const ssoCodeExchange = createSsoCodeExchangeCoordinator();
let ssoAuthGeneration = 0;

// Safe localStorage wrapper (protect against Safari private browsing & cross-site restrictions)
export const safeStorage = {
  getItem: (key) => {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  setItem: (key, val) => {
    try { localStorage.setItem(key, val); } catch {}
  },
  removeItem: (key) => {
    try { localStorage.removeItem(key); } catch {}
  },
};
// Remove bearer tokens left by older app versions; current bearer state is tab-scoped.
safeStorage.removeItem('sso_token');

/**
 * Extracts an OAuth code from the callback URL and cleans the address bar.
 */
export function extractSsoCodeFromUrl() {
  if (typeof window === 'undefined') return null;
  try {
    return takeSsoCodeFromUrl();
  } catch {}
  return null;
}

export function getOrCreateGuestToken() {
  try {
    let token = safeStorage.getItem(GUEST_TOKEN_KEY);
    if (!token) {
      token = 'g_' + crypto.randomUUID().replace(/-/g, '');
      safeStorage.setItem(GUEST_TOKEN_KEY, token);
    }
    return token;
  } catch {
    return 'g_' + crypto.randomUUID().replace(/-/g, '');
  }
}

function getHeaders(extraHeaders = {}) {
  const guestToken = getOrCreateGuestToken();
  const headers = {
    'Content-Type': 'application/json',
    'x-guest-token': guestToken,
    ...extraHeaders,
  };
  return headers;
}

async function apiFetch(path, options = {}) {
  const url = `${SSO_BASE}${path}`;
  const res = await ssoFetch(url, {
    credentials: 'include',
    headers: getHeaders(options.headers),
    ...options,
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const json = await res.json();
      msg = json.message || msg;
    } catch {}
    throw new Error(msg);
  }
  return res.json();
}

// ─── Local Fallback Storage (Seamless preview & offline sync) ─
const LOCAL_STORAGE_KEY = 'notenow_local_notes';
const LOCAL_HISTORY_PREFIX = 'notenow_history_';
const LOCAL_PASSWORDS_KEY = 'notenow_local_passwords';
const MAX_LOCAL_HISTORY = 20;

export function getLocalNoteHistory(noteId) {
  if (!noteId) return [];
  try {
    const raw = localStorage.getItem(`${LOCAL_HISTORY_PREFIX}${noteId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function pushLocalNoteHistory(noteId, snapshot) {
  if (!noteId || !snapshot) return [];
  try {
    const plain = stripHtml(snapshot.content || '');
    const title = (snapshot.title || '').trim();
    if (!title && !plain) return getLocalNoteHistory(noteId);

    const existing = getLocalNoteHistory(noteId);
    const latest = existing[0];
    if (
      latest &&
      (latest.title || '') === title &&
      (latest.content || '') === (snapshot.content || '')
    ) {
      return existing;
    }

    const entry = {
      title: snapshot.title || null,
      content: snapshot.content || '',
      bgColor: snapshot.bgColor || 'default',
      bgPattern: snapshot.bgPattern || 'none',
      tags: normalizeNoteTags(snapshot.tags || []),
      savedAt: snapshot.savedAt || new Date().toISOString(),
    };
    const next = [entry, ...existing].slice(0, MAX_LOCAL_HISTORY);
    localStorage.setItem(`${LOCAL_HISTORY_PREFIX}${noteId}`, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export function clearLocalNoteHistory(noteId) {
  if (!noteId) return;
  try {
    localStorage.removeItem(`${LOCAL_HISTORY_PREFIX}${noteId}`);
  } catch {}
}

function getLocalPasswordsMap() {
  try {
    const raw = localStorage.getItem(LOCAL_PASSWORDS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function setLocalPasswordEntry(noteId, password) {
  try {
    const map = getLocalPasswordsMap();
    if (password) {
      map[noteId] = password;
    } else {
      delete map[noteId];
    }
    localStorage.setItem(LOCAL_PASSWORDS_KEY, JSON.stringify(map));
  } catch {}
}

function applyLocalLockMetadata(note) {
  if (!note) return note;
  const localMap = getLocalPasswordsMap();
  const hasLocalPw = Boolean(localMap[note.id] || note.notePassword);
  return {
    ...note,
    tags: normalizeNoteTags(note.tags || []),
    hasPassword: Boolean(note.hasPassword || hasLocalPw),
  };
}

function getLocalNotes() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const notes = JSON.parse(raw);
      // Clean up any legacy demo notes if present
      const cleaned = notes.filter((n) => n.id !== 'demo-welcome' && n.id !== 'demo-features');
      if (cleaned.length !== notes.length) {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cleaned));
      }
      return cleaned;
    }
  } catch {}
  return [];
}

function saveLocalNotes(notes) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(notes));
  } catch {}
}

// ─── Notes API ────────────────────────────────────────────────

export const notesApi = {
  list: async () => {
    try {
      const data = await apiFetch('/notes');
      return {
        ...data,
        notes: (data.notes || []).map(applyLocalLockMetadata),
        sharedNotes: (data.sharedNotes || []).map(applyLocalLockMetadata),
      };
    } catch {
      return { notes: getLocalNotes().map(applyLocalLockMetadata), sharedNotes: [] };
    }
  },

  getById: async (id) => {
    try {
      const note = await apiFetch(`/notes/${id}`);
      return applyLocalLockMetadata(note);
    } catch {
      const found = getLocalNotes().find((n) => n.id === id);
      if (found) return applyLocalLockMetadata(found);
      throw new Error('Không tìm thấy ghi chú');
    }
  },

  getByShareToken: async (shareToken, accessPassword) => {
    try {
      const headers = {};
      if (accessPassword) headers['x-share-password'] = accessPassword;
      return await apiFetch(`/notes/share/${shareToken}`, { headers });
    } catch (e) {
      if (e.message && (e.message.includes('password') || e.message.includes('401') || e.message.includes('403'))) {
        throw e;
      }
      const found = getLocalNotes().find((n) => n.shareToken === shareToken);
      if (found) return { ...found, canEdit: found.shareMode === 'edit' };
      throw new Error('Link chia sẻ không hợp lệ hoặc đã hết hạn');
    }
  },

  create: async (dto) => {
    const normalizedPayload = {
      ...dto,
      ...(dto.tags !== undefined ? { tags: normalizeNoteTags(dto.tags) } : {}),
    };
    try {
      return await apiFetch('/notes', { method: 'POST', body: JSON.stringify(normalizedPayload) });
    } catch {
      const newNote = {
        id: 'local-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        title: normalizedPayload.title || null,
        content: normalizedPayload.content || '',
        bgColor: normalizedPayload.bgColor || 'default',
        bgPattern: normalizedPayload.bgPattern || 'none',
        tags: normalizeNoteTags(normalizedPayload.tags || []),
        images: [],
        audios: [],
        isPinned: false,
        shareMode: 'none',
        shareToken: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const notes = [newNote, ...getLocalNotes()];
      saveLocalNotes(notes);
      return newNote;
    }
  },

  update: async (id, dto) => {
    const normalizedPayload = {
      ...dto,
      ...(dto.tags !== undefined ? { tags: normalizeNoteTags(dto.tags) } : {}),
    };
    if (String(id).startsWith('local-')) {
      const notes = getLocalNotes();
      const idx = notes.findIndex((n) => n.id === id);
      if (idx !== -1) {
        notes[idx] = {
          ...notes[idx],
          ...normalizedPayload,
          tags: normalizeNoteTags(
            normalizedPayload.tags !== undefined ? normalizedPayload.tags : (notes[idx].tags || []),
          ),
          updatedAt: new Date().toISOString(),
        };
        saveLocalNotes(notes);
        return notes[idx];
      }
      throw new Error('Ghi chú không tồn tại');
    }
    try {
      return await apiFetch(`/notes/${id}`, { method: 'PATCH', body: JSON.stringify(normalizedPayload) });
    } catch {
      const notes = getLocalNotes();
      const idx = notes.findIndex((n) => n.id === id);
      if (idx !== -1) {
        notes[idx] = {
          ...notes[idx],
          ...normalizedPayload,
          tags: normalizeNoteTags(
            normalizedPayload.tags !== undefined ? normalizedPayload.tags : (notes[idx].tags || []),
          ),
          updatedAt: new Date().toISOString(),
        };
        saveLocalNotes(notes);
        return notes[idx];
      }
      throw new Error('Ghi chú không tồn tại');
    }
  },

  updateByShareToken: async (shareToken, dto) => {
    const normalizedPayload = {
      ...dto,
      ...(dto.tags !== undefined ? { tags: normalizeNoteTags(dto.tags) } : {}),
    };
    try {
      return await apiFetch(`/notes/share/${shareToken}`, {
        method: 'PATCH',
        body: JSON.stringify(normalizedPayload),
      });
    } catch {
      const notes = getLocalNotes();
      const idx = notes.findIndex((n) => n.shareToken === shareToken);
      if (idx !== -1) {
        notes[idx] = {
          ...notes[idx],
          ...normalizedPayload,
          tags: normalizeNoteTags(
            normalizedPayload.tags !== undefined ? normalizedPayload.tags : (notes[idx].tags || []),
          ),
          updatedAt: new Date().toISOString(),
        };
        saveLocalNotes(notes);
        return { ...notes[idx], canEdit: true };
      }
      throw new Error('Không tìm thấy ghi chú');
    }
  },

  fetchImage: async ({ noteId, shareToken, image, guestOwned = false }) => {
    const endpoint = getNoteImageEndpoint({ noteId, shareToken, image });
    if (!endpoint) throw new Error('Không xác định được ảnh cần tải.');

    const headers = {};
    if (!shareToken) {
      if (guestOwned) {
        headers['x-guest-token'] = getOrCreateGuestToken();
      }
    }

    const response = await ssoFetch(`${SSO_BASE}${endpoint}`, { credentials: 'include', headers });
    if (!response.ok) {
      throw new Error(`Không tải được ảnh đính kèm (HTTP ${response.status}).`);
    }
    return response.blob();
  },

  fetchAudio: async ({ noteId, shareToken, audio, guestOwned = false }) => {
    const endpoint = getNoteAudioEndpoint({ noteId, shareToken, audio });
    if (!endpoint) throw new Error('Không xác định được tệp âm thanh cần tải.');

    const headers = {};
    if (!shareToken) {
      if (guestOwned) {
        headers['x-guest-token'] = getOrCreateGuestToken();
      }
    }

    const response = await ssoFetch(`${SSO_BASE}${endpoint}`, { credentials: 'include', headers });
    if (!response.ok) {
      throw new Error(`Không tải được âm thanh đính kèm (HTTP ${response.status}).`);
    }
    return response.blob();
  },

  delete: async (id) => {
    clearLocalNoteHistory(id);
    setLocalPasswordEntry(id, null);
    if (String(id).startsWith('local-')) {
      const notes = getLocalNotes().filter((n) => n.id !== id);
      saveLocalNotes(notes);
      return { success: true };
    }
    try {
      return await apiFetch(`/notes/${id}`, { method: 'DELETE' });
    } catch {
      const notes = getLocalNotes().filter((n) => n.id !== id);
      saveLocalNotes(notes);
      return { success: true };
    }
  },

  setNotePassword: async (id, password, currentPassword = null) => {
    const cleanPw = password ? String(password).trim() : null;
    if (String(id).startsWith('local-')) {
      const map = getLocalPasswordsMap();
      const existingPw = map[id];
      if (existingPw && existingPw !== (currentPassword || '')) {
        throw new Error('Mật khẩu hiện tại không đúng');
      }
      setLocalPasswordEntry(id, cleanPw);
      const notes = getLocalNotes();
      const idx = notes.findIndex((n) => n.id === id);
      if (idx !== -1) {
        notes[idx] = { ...notes[idx], hasPassword: Boolean(cleanPw) };
        saveLocalNotes(notes);
        return notes[idx];
      }
      return { id, hasPassword: Boolean(cleanPw) };
    }

    try {
      const res = await apiFetch(`/notes/${id}/password`, {
        method: 'POST',
        body: JSON.stringify({ password: cleanPw, currentPassword }),
      });
      setLocalPasswordEntry(id, null);
      return res;
    } catch (e) {
      if (e.message && (e.message.includes('không đúng') || e.message.includes('403'))) {
        throw e;
      }
      // Fallback to local password map if backend endpoint is unreachable
      const map = getLocalPasswordsMap();
      const existingPw = map[id];
      if (existingPw && existingPw !== (currentPassword || '')) {
        throw new Error('Mật khẩu hiện tại không đúng');
      }
      setLocalPasswordEntry(id, cleanPw);
      return { id, hasPassword: Boolean(cleanPw) };
    }
  },

  verifyNotePassword: async (id, password) => {
    const cleanPw = String(password || '').trim();
    const map = getLocalPasswordsMap();
    if (map[id]) {
      if (map[id] === cleanPw) {
        return { verified: true };
      }
      throw new Error('Mật khẩu không đúng');
    }
    try {
      return await apiFetch(`/notes/${id}/verify-password`, {
        method: 'POST',
        body: JSON.stringify({ password: cleanPw }),
      });
    } catch (e) {
      throw new Error(e.message || 'Mật khẩu không đúng');
    }
  },

  updateShare: async (id, shareMode) => {
    if (String(id).startsWith('local-')) {
      const notes = getLocalNotes();
      const idx = notes.findIndex((n) => n.id === id);
      if (idx !== -1) {
        const shareToken = shareMode !== 'none'
          ? (notes[idx].shareToken || 's_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16))
          : null;
        notes[idx] = { ...notes[idx], shareMode, shareToken };
        saveLocalNotes(notes);
        return { shareToken };
      }
      throw new Error('Không tìm thấy ghi chú');
    }
    try {
      return await apiFetch(`/notes/${id}/share`, {
        method: 'POST',
        body: JSON.stringify({ shareMode }),
      });
    } catch {
      const notes = getLocalNotes();
      const idx = notes.findIndex((n) => n.id === id);
      if (idx !== -1) {
        const shareToken = shareMode !== 'none'
          ? (notes[idx].shareToken || 's_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16))
          : null;
        notes[idx] = { ...notes[idx], shareMode, shareToken };
        saveLocalNotes(notes);
        return { shareToken };
      }
      throw new Error('Không tìm thấy ghi chú');
    }
  },

  sendInvite: (id, email, permission = 'view') =>
    apiFetch(`/notes/${id}/share/invite`, {
      method: 'POST',
      body: JSON.stringify({ email, permission }),
    }),

  acceptInvite: (token) =>
    apiFetch(`/notes/invite/accept/${token}`, { method: 'POST', body: '{}' }),

  removeSharedUser: (noteId, targetUserId) =>
    apiFetch(`/notes/${noteId}/share/user/${targetUserId}`, { method: 'DELETE' }),

  reorderNotes: async (orderedIds) => {
    try {
      return await apiFetch('/notes/reorder', {
        method: 'POST',
        body: JSON.stringify({ order: orderedIds }),
      });
    } catch {
      // Store order locally if API unavailable
      try { localStorage.setItem('notenow_sort_order', JSON.stringify(orderedIds)); } catch {}
      return { success: true };
    }
  },

  setSharePassword: async (id, password) => {
    try {
      return await apiFetch(`/notes/${id}/share/password`, {
        method: 'POST',
        body: JSON.stringify({ password: password || null }),
      });
    } catch (e) {
      // Fallback: store locally
      const notes = getLocalNotes();
      const idx = notes.findIndex((n) => n.id === id);
      if (idx !== -1) {
        notes[idx] = { ...notes[idx], sharePassword: password || null };
        saveLocalNotes(notes);
        return { success: true };
      }
      throw e;
    }
  },

  verifySharePassword: async (shareToken, password) => {
    return await apiFetch(`/notes/share/${shareToken}/verify-password`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
  },

  claimGuestNotes: async () => {
    try {
      const res = await apiFetch('/notes/claim', { method: 'POST', body: '{}' });
      // Also upload any local draft notes created offline or before login
      const localNotes = getLocalNotes().filter((n) => String(n.id).startsWith('local-'));
      for (const local of localNotes) {
        try {
          await apiFetch('/notes', {
            method: 'POST',
            body: JSON.stringify({
              title: local.title,
              content: local.content,
              bgColor: local.bgColor,
              bgPattern: local.bgPattern,
              tags: normalizeNoteTags(local.tags || []),
            }),
          });
        } catch {}
      }
      if (localNotes.length > 0) {
        saveLocalNotes([]);
      }
      return res;
    } catch {
      return { claimed: 0 };
    }
  },

  uploadImage: async (noteId, file) => {
    try {
      const guestToken = getOrCreateGuestToken();
      const formData = new FormData();
      formData.append('image', file);
      const headers = { 'x-guest-token': guestToken };
      const res = await ssoFetch(`${SSO_BASE}/notes/${noteId}/images`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: formData,
      });
      if (res.ok) return await res.json();
    } catch {}
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const imgObj = { url: reader.result, filename: file.name, width: 800, height: 600 };
        const notes = getLocalNotes();
        const n = notes.find((item) => item.id === noteId);
        if (n) {
          n.images = [...(n.images || []), imgObj];
          saveLocalNotes(notes);
        }
        resolve({ image: imgObj });
      };
      reader.readAsDataURL(file);
    });
  },

  deleteImage: async (noteId, index) => {
    try {
      return await apiFetch(`/notes/${noteId}/images/${index}`, { method: 'DELETE' });
    } catch {
      const notes = getLocalNotes();
      const n = notes.find((item) => item.id === noteId);
      if (n && n.images) {
        n.images.splice(index, 1);
        saveLocalNotes(notes);
      }
      return { success: true };
    }
  },

  uploadImageByShareToken: async (shareToken, file) => {
    try {
      const formData = new FormData();
      formData.append('image', file);
      const guestToken = getOrCreateGuestToken();
      const headers = { 'x-guest-token': guestToken };
      const res = await ssoFetch(`${SSO_BASE}/notes/share/${shareToken}/images`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: formData,
      });
      if (res.ok) return await res.json();
    } catch {}
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const imgObj = { url: reader.result, filename: file.name, width: 800, height: 600 };
        const notes = getLocalNotes();
        const n = notes.find((item) => item.shareToken === shareToken);
        if (n) {
          n.images = [...(n.images || []), imgObj];
          saveLocalNotes(notes);
        }
        resolve({ image: imgObj });
      };
      reader.readAsDataURL(file);
    });
  },

  deleteImageByShareToken: async (shareToken, index) => {
    try {
      return await apiFetch(`/notes/share/${shareToken}/images/${index}`, { method: 'DELETE' });
    } catch {
      const notes = getLocalNotes();
      const n = notes.find((item) => item.shareToken === shareToken);
      if (n && n.images) {
        n.images.splice(index, 1);
        saveLocalNotes(notes);
      }
      return { success: true };
    }
  },

  uploadAudio: async (noteId, file) => {
    if (!String(noteId || '').startsWith('local-')) {
      try {
        const guestToken = getOrCreateGuestToken();
        const formData = new FormData();
        formData.append('audio', file);
        const headers = { 'x-guest-token': guestToken };
        const res = await ssoFetch(`${SSO_BASE}/notes/${noteId}/audios`, {
          method: 'POST',
          credentials: 'include',
          headers,
          body: formData,
        });
        if (res.ok) return await res.json();
        if (res.status >= 400 && res.status < 500) {
          let msg = `Không thể tải lên tệp âm thanh (HTTP ${res.status})`;
          try {
            const json = await res.json();
            msg = json.message || msg;
          } catch {}
          throw new Error(Array.isArray(msg) ? msg.join(', ') : msg);
        }
      } catch (err) {
        if (err instanceof Error && !/fetch|network|load failed/i.test(err.message)) {
          throw err;
        }
      }
    }
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const audioObj = {
          url: reader.result,
          filename: file.name,
          originalName: file.name,
          mimeType: file.type || 'audio/mpeg',
          size: file.size || 0,
        };
        const notes = getLocalNotes();
        const n = notes.find((item) => item.id === noteId);
        if (n) {
          n.audios = [...(n.audios || []), audioObj];
          saveLocalNotes(notes);
        }
        resolve({ audio: audioObj });
      };
      reader.readAsDataURL(file);
    });
  },

  deleteAudio: async (noteId, index) => {
    try {
      return await apiFetch(`/notes/${noteId}/audios/${index}`, { method: 'DELETE' });
    } catch {
      const notes = getLocalNotes();
      const n = notes.find((item) => item.id === noteId);
      if (n && n.audios) {
        n.audios.splice(index, 1);
        saveLocalNotes(notes);
      }
      return { success: true };
    }
  },

  uploadAudioByShareToken: async (shareToken, file) => {
    try {
      const formData = new FormData();
      formData.append('audio', file);
      const guestToken = getOrCreateGuestToken();
      const headers = { 'x-guest-token': guestToken };
      const res = await ssoFetch(`${SSO_BASE}/notes/share/${shareToken}/audios`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: formData,
      });
      if (res.ok) return await res.json();
      if (res.status >= 400 && res.status < 500) {
        let msg = `Không thể tải lên tệp âm thanh (HTTP ${res.status})`;
        try {
          const json = await res.json();
          msg = json.message || msg;
        } catch {}
        throw new Error(Array.isArray(msg) ? msg.join(', ') : msg);
      }
    } catch (err) {
      if (err instanceof Error && !/fetch|network|load failed/i.test(err.message)) {
        throw err;
      }
    }
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const audioObj = {
          url: reader.result,
          filename: file.name,
          originalName: file.name,
          mimeType: file.type || 'audio/mpeg',
          size: file.size || 0,
        };
        const notes = getLocalNotes();
        const n = notes.find((item) => item.shareToken === shareToken);
        if (n) {
          n.audios = [...(n.audios || []), audioObj];
          saveLocalNotes(notes);
        }
        resolve({ audio: audioObj });
      };
      reader.readAsDataURL(file);
    });
  },

  deleteAudioByShareToken: async (shareToken, index) => {
    try {
      return await apiFetch(`/notes/share/${shareToken}/audios/${index}`, { method: 'DELETE' });
    } catch {
      const notes = getLocalNotes();
      const n = notes.find((item) => item.shareToken === shareToken);
      if (n && n.audios) {
        n.audios.splice(index, 1);
        saveLocalNotes(notes);
      }
      return { success: true };
    }
  },
};

// ─── SSO Auth ─────────────────────────────────────────────────

export const ssoApi = {
  getLoginUrl: (customRedirect) => {
    const returnUrl = customRedirect || (typeof window !== 'undefined' ? window.location.href : 'https://note.huyenhocapp.com/');
    return getSsoLoginUrl({ VITE_SSO_URL: import.meta.env.VITE_SSO_URL }, returnUrl);
  },

  getMe: async () => {
    const generation = ++ssoAuthGeneration;
    const code = extractSsoCodeFromUrl();
    const exchangePromise = ssoCodeExchange.getOrStart(SSO_BASE, code);
    if (exchangePromise) {
      try {
        await exchangePromise;
        if (generation !== ssoAuthGeneration) return null;
        safeStorage.removeItem('sso_logged_out');
        ssoCodeExchange.complete();
        const session = await fetchSsoSession(SSO_BASE);
        if (generation !== ssoAuthGeneration) return null;
        return session?.user ? session : null;
      } finally {
        ssoCodeExchange.finish(exchangePromise);
      }
    }
    const loggedOut = safeStorage.getItem('sso_logged_out');
    if (loggedOut) return null;

    try {
      const data = await fetchSsoSession(SSO_BASE);
      if (data?.user) {
        safeStorage.removeItem('sso_logged_out');
        return data;
      }
      return null;
    } catch (error) {
      if (isSessionRejected(error)) {
        return null;
      }
      throw error;
    }
  },

  logout: async () => {
    ++ssoAuthGeneration;
    ssoCodeExchange.cancel();
    try {
      await apiFetch('/sso/logout', { method: 'POST', body: '{}' });
    } catch {}
    clearSsoBearerToken();
    safeStorage.setItem('sso_logged_out', '1');
    safeStorage.setItem('vInfiSSO-state', JSON.stringify({ type: 'logout', t: Date.now() }));
  },
};

// ─── Image compression (client-side preview before upload) ────

export async function compressImageTo720p(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Cannot read ${file.name}`));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error(`Cannot load image ${file.name}`));
      img.onload = () => {
        const { naturalWidth: w, naturalHeight: h } = img;
        const isLandscape = w >= h;
        const [maxLong, maxShort] = [1280, 720];
        let tw = w, th = h;
        if (isLandscape) {
          if (tw > maxLong) { th = Math.round(th * maxLong / tw); tw = maxLong; }
          if (th > maxShort) { tw = Math.round(tw * maxShort / th); th = maxShort; }
        } else {
          if (th > maxLong) { tw = Math.round(tw * maxLong / th); th = maxLong; }
          if (tw > maxShort) { th = Math.round(th * maxShort / tw); tw = maxShort; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = tw;
        canvas.height = th;
        canvas.getContext('2d').drawImage(img, 0, 0, tw, th);
        canvas.toBlob(
          (blob) => {
            if (!blob) return reject(new Error('Compression failed'));
            resolve(new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' }));
          },
          'image/jpeg',
          0.82,
        );
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// ─── Helpers ──────────────────────────────────────────────────

export function getDaysRemaining(expiresAt) {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt) - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function stripHtml(html) {
  if (!html) return '';
  return html.replace(/<[^>]*>/g, '').trim();
}

export function charCount(html) {
  return stripHtml(html).length;
}
