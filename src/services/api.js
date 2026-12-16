export async function apiRequest(url, options = {}) {
  const { method = 'GET', body, headers = {}, isFormData = false } = options;

  const requestHeaders = {
    'X-Requested-With': 'Go4it-Client',
    'X-Timezone-Offset': String(new Date().getTimezoneOffset()),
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

export function formatDate(dateStr, { utcDateOnly = false } = {}) {
  if (!dateStr) return 'Not specified';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return 'Not specified';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...(utcDateOnly ? { timeZone: 'UTC' } : {}),
  });
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return null;
  const targetUtcDay = Date.UTC(
    target.getUTCFullYear(),
    target.getUTCMonth(),
    target.getUTCDate()
  );
  const now = new Date();
  const localTodayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((targetUtcDay - localTodayUtc) / (1000 * 60 * 60 * 24));
}

export function computeReminderDateStr(deadlineStr, leadDays) {
  if (!deadlineStr) return null;
  const target = new Date(deadlineStr);
  if (Number.isNaN(target.getTime())) return null;
  const targetUtcDay = Date.UTC(
    target.getUTCFullYear(),
    target.getUTCMonth(),
    target.getUTCDate()
  );
  const remDate = new Date(targetUtcDay - Number(leadDays || 0) * 24 * 60 * 60 * 1000);
  return formatDate(remDate.toISOString(), { utcDateOnly: true });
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
