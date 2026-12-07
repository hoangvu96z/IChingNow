import { useState, useCallback, useEffect, useRef } from 'react';
import { decryptData } from '../utils/cryptoUtils';
import { ssoRequest } from '../services/ssoApi';
import { encryptedSsoRequest } from '../services/tuviAnnualApi';
import { decryptLegacyReadingFields } from '../../../shared/src/utils/decryptLegacyReadingFields.mjs';
import { createReadingsApi } from '../../../shared/src/utils/readingsApi.mjs';
import {
  findMatchingHistoryReading,
  mergeReadingUpdatePayload,
} from '../utils/historyDedup';

const readingsRequest = (path, options = {}) => {
  const method = String(options.method || 'GET').toUpperCase();
  if (method === 'POST' || method === 'PATCH') {
    return encryptedSsoRequest(path, options);
  }
  return ssoRequest(path, options);
};

const readingsApi = createReadingsApi({ app: 'tuvi', request: readingsRequest });

// Readings use 'tuvi'; quota uses 'tuvinow', matching the existing SSO contract.
export function useReadingsApi(isAuthenticated, userId) {
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const generation = useRef(0);
  const historyRef = useRef(history);
  historyRef.current = history;
  const historyLoadPromiseRef = useRef(null);

  const loadHistory = useCallback(async () => {
    const current = ++generation.current;
    setHistory([]);
    setError('');
    if (!isAuthenticated || !userId) {
      historyLoadPromiseRef.current = null;
      return;
    }
    setLoading(true);
    const task = (async () => {
      try {
        const { readings = [] } = await readingsApi.list();
        const rows = await Promise.all(readings.map(async reading => {
          const { data, decryptionError } = await decryptLegacyReadingFields(
            reading.data,
            ['inputData', 'aiConversation', 'question'],
            userId,
            decryptData,
          );
          return { ...reading, data, ...(decryptionError ? { _decryptionError: true } : {}) };
        }));
        if (generation.current === current) setHistory(rows);
      } catch (err) {
        if (generation.current === current) setError(err.message);
      } finally {
        if (generation.current === current) setLoading(false);
        if (historyLoadPromiseRef.current === task) {
          historyLoadPromiseRef.current = null;
        }
      }
    })();
    historyLoadPromiseRef.current = task;
    await task;
  }, [isAuthenticated, userId]);

  useEffect(() => { loadHistory(); return () => { generation.current++; }; }, [loadHistory]);

  const persistReading = useCallback(async (id, data) => {
    if (!isAuthenticated || !userId) throw new Error('Vui lòng đăng nhập để lưu lá số');
    const current = generation.current;

    let resolvedId = id || null;
    let matchedRow = null;

    if (!resolvedId && data?.inputData) {
      if (historyLoadPromiseRef.current) {
        try {
          await historyLoadPromiseRef.current;
        } catch {
          // Ignore initial load error; continue with what is loaded locally
        }
      }
      matchedRow = findMatchingHistoryReading(historyRef.current, data.inputData);
      if (matchedRow?.id) {
        resolvedId = matchedRow.id;
      }
    }

    if (resolvedId && historyRef.current.some(row => String(row.id) === String(resolvedId) && row._decryptionError)) {
      throw new Error('Không thể giải mã dữ liệu đã lưu; bản ghi cũ được giữ nguyên và chưa có nội dung mới nào được ghi đè.');
    }

    let payload = data;
    if (resolvedId && (matchedRow || data?.result !== undefined || data?.inputData !== undefined)) {
      const existingRow = matchedRow || historyRef.current.find(row => String(row.id) === String(resolvedId));
      payload = mergeReadingUpdatePayload(existingRow?.data, data);
    }

    const { reading } = resolvedId
      ? await readingsApi.update(resolvedId, payload)
      : await readingsApi.create({
        app: 'tuvi',
        type: 'tuvi-laso',
        title: 'Lá số Tử Vi',
        question: 'Lá số Tử Vi',
        data: payload,
      });

    if (!reading?.id) throw new Error('Máy chủ chưa xác nhận đã lưu lá số');
    if (generation.current === current && reading) {
      setHistory(previous => {
        const existing = previous.find(row => String(row.id) === String(reading.id));
        return [
          { ...reading, data: { ...existing?.data, ...payload } },
          ...previous.filter(row => String(row.id) !== String(reading.id)),
        ];
      });
    }
    return reading?.id;
  }, [isAuthenticated, userId]);

  const updateFavorite = async (id, favorite) => {
    const current = generation.current;
    await readingsApi.update(id, { favorite });
    if (generation.current === current) setHistory(previous => previous.map(row =>
      row.id === id ? { ...row, data: { ...row.data, favorite } } : row
    ));
  };

  const deleteReading = async (id) => {
    const current = generation.current;
    await readingsApi.delete(id);
    if (generation.current === current) setHistory(previous => previous.filter(row => row.id !== id));
  };

  const deleteAllReadings = async () => {
    const current = generation.current;
    await readingsApi.clear();
    if (generation.current === current) setHistory([]);
  };

  return { history, error, loading, loadHistory, persistReading, updateFavorite, deleteReading, deleteAllReadings };
}
