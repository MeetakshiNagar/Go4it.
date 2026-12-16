export async function apiRequest(url, options = {}) {
  const { method = 'GET', body, headers = {}, isFormData = false } = options;

  const requestHeaders = {
    'X-Requested-With': 'Go4it-Client',
    ...headers,
  };

  if (!isFormData && body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  const response = await fetch(url, {
    method,
    credentials: 'include',
    headers: requestHeaders,
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const message = data?.error || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function formatDate(dateStr) {
  if (!dateStr) return 'Not specified';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return 'Not specified';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return null;
  const diff = Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return diff;
}

export function formatWorkMode(mode) {
  if (mode === 'ONSITE') return 'On-site';
  if (mode === 'HYBRID') return 'Hybrid';
  if (mode === 'REMOTE') return 'Remote';
  return mode || 'Not specified';
}

export function formatOpportunityType(type) {
  if (type === 'INTERNSHIP') return 'Internship';
  if (type === 'FULL_TIME') return 'Full-Time';
  return type || 'Role';
}

export function formatAppStatus(status) {
  const map = {
    PLANNED: 'Planned',
    APPLIED: 'Applied',
    ONLINE_ASSESSMENT: 'Online Assessment',
    INTERVIEWING: 'Interviewing',
    OFFERED: 'Offered',
    REJECTED: 'Rejected',
    WITHDRAWN: 'Withdrawn',
  };
  return map[status] || status;
}
