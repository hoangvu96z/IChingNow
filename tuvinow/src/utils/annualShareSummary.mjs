/**
 * Pure summary & query-param helpers for AnnualShareCard (9:16) and annual URL deep links.
 */

export function readValidYearParam(search = '', fallbackYear) {
  if (!search) return fallbackYear;
  const raw = new URLSearchParams(search).get('year');
  const parsed = raw ? Math.trunc(Number(raw)) : NaN;
  if (Number.isInteger(parsed) && parsed >= 1900 && parsed <= 2100) {
    return parsed;
  }
  return fallbackYear;
}

export function slugifyVietnameseFilename(name = '') {
  const cleaned = String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || 'tuvi';
}

export function buildAnnualShareSummary(forecast) {
  if (!forecast || !Array.isArray(forecast.months)) return null;

  const bp = forecast.birthProfile || {};
  const isTetYear = Number(forecast.targetYear) === 2027;
  const sihua = forecast.liuNianSihua || {};
  const months = forecast.months.slice(0, 12).map((m) => ({
    month: m.month,
    score: Math.round(Number(m.scores100?.overall ?? 60)),
    posture: m.posture || 'balanced',
  }));

  const topMonths = (Array.isArray(forecast.topMonths) ? forecast.topMonths : [])
    .slice(0, 3)
    .map((m) => ({
      month: m.month,
      score: Math.round(Number(m.scores100?.overall ?? 60)),
    }));

  const cautionMonths = (Array.isArray(forecast.cautionMonths) ? forecast.cautionMonths : [])
    .slice(0, 2)
    .map((m) => ({
      month: m.month,
      score: Math.round(Number(m.scores100?.overall ?? 60)),
    }));

  const overviewRaw = forecast.yearHumanSummary?.overviewText || '';
  const overviewSnippet =
    overviewRaw.length > 175 ? `${overviewRaw.slice(0, 172).trimEnd()}…` : overviewRaw;

  return {
    isTetYear,
    targetYear: forecast.targetYear,
    yearCanChi: forecast.yearCanChi || '',
    name: bp.name || 'Đương số',
    genderLabel: bp.gender === 0 ? 'Nữ' : 'Nam',
    age: forecast.age || null,
    overallScore: Math.round(Number(forecast.annualOverallScore100 ?? 60)),
    overallStars: Number(forecast.annualOverallStars ?? 3).toFixed(1),
    posture: forecast.annualPosture || 'balanced',
    postureLabel: forecast.annualPostureLabel || 'Bình hòa',
    months,
    topMonths,
    cautionMonths,
    sihuaItems: [
      { key: 'Loc', label: 'LN.Lộc', star: sihua.Loc?.star || '—', palace: sihua.Loc?.palace || '' },
      { key: 'Quyen', label: 'LN.Quyền', star: sihua.Quyen?.star || '—', palace: sihua.Quyen?.palace || '' },
      { key: 'Khoa', label: 'LN.Khoa', star: sihua.Khoa?.star || '—', palace: sihua.Khoa?.palace || '' },
      { key: 'Ky', label: 'LN.Kỵ', star: sihua.Ky?.star || '—', palace: sihua.Ky?.palace || '' },
    ],
    overviewSnippet,
    downloadName: `van-trinh-${forecast.targetYear}-${slugifyVietnameseFilename(bp.name)}.png`,
  };
}
