import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export async function fetchReportHistory() {
  const { data } = await api.get('/reports');
  return data;
}

export async function fetchReportDashboard(id) {
  const { data } = await api.get(`/reports/${id}`);
  return data;
}

export async function createReport({ title, scopeType, authCode, filesByField }) {
  const form = new FormData();
  form.append('title', title);
  form.append('scopeType', scopeType);
  form.append('authCode', authCode);
  for (const [field, file] of Object.entries(filesByField)) {
    form.append(field, file);
  }
  const { data } = await api.post('/reports', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function verifyAuthCode(code) {
  await api.post('/auth/verify-code', { code });
}

export async function setReportIncluded(id, includeInDashboard, authCode) {
  const { data } = await api.patch(`/reports/${id}`, { includeInDashboard, authCode });
  return data;
}

export async function deleteReport(id, authCode) {
  const { data } = await api.delete(`/reports/${id}`, { data: { authCode } });
  return data;
}

export async function fetchDashboardReport() {
  const { data } = await api.get('/dashboard-report');
  return data;
}

export function extractErrorMessage(err) {
  return err?.response?.data?.error || err?.message || 'Terjadi kesalahan tak terduga';
}
