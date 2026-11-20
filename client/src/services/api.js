const BASE_URL = '/api';

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('aquawatch_token');

  const headers = {
    ...options.headers,
  };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.error || 'Network or server error');
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  // Health
  checkHealth: () => apiRequest('/health'),

  // Auth
  login: (credentials) =>
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),
  register: (userData) =>
    apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),
  getMe: () => apiRequest('/auth/me'),
  getWorkers: () => apiRequest('/auth/workers'),

  // Reports
  createReport: (reportData) =>
    apiRequest('/reports', {
      method: 'POST',
      body: JSON.stringify(reportData),
    }),
  getReports: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/reports${query ? `?${query}` : ''}`);
  },
  getReportById: (id) => apiRequest(`/reports/${id}`),
  updateStatus: (id, newStatus, remarks) =>
    apiRequest(`/reports/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ newStatus, remarks }),
    }),
  assignReport: (id, assignedToId, remarks) =>
    apiRequest(`/reports/${id}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ assignedToId, remarks }),
    }),
  resolveDuplicateFlag: (flagId, reviewStatus, adminRemarks) =>
    apiRequest(`/reports/duplicate-flags/${flagId}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ reviewStatus, adminRemarks }),
    }),
  getPublicMap: () => apiRequest('/reports/public-map'),

  // Analytics
  getAnalytics: () => apiRequest('/analytics'),
};
