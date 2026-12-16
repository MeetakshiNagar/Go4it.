import { useEffect, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest, computeReminderDateStr, daysUntil } from '../services/api.js';

const LEAD_DAY_OPTIONS = Array.from({ length: 31 }, (_, i) => i);

function formatLeadOption(days) {
  if (days === 0) return '0 days (on deadline day)';
  if (days === 1) return '1 day before deadline';
  if (days === 3) return '3 days before deadline';
  if (days === 7) return '7 days (1 week before)';
  return `${days} days before deadline`;
}

export default function ReminderControl({
  opportunity,
  reminder,
  applicationStatus = null,
  isGuest = false,
  onRequireAuth,
  onUpdated,
  compact = false,
}) {
  const { refreshUnreadCount } = useAuth();
  const [leadDays, setLeadDays] = useState(reminder?.leadDays ?? 3);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setLeadDays(reminder?.leadDays ?? 3);
  }, [reminder?.leadDays, reminder?.isActive]);

  const isApplied = String(applicationStatus || '').toUpperCase() === 'APPLIED';
  const deadlineStr = opportunity?.applicationDeadline || null;
  const daysLeft = daysUntil(deadlineStr);
  const isExpired = deadlineStr ? daysLeft !== null && daysLeft < 0 : false;
  const isActive = Boolean(reminder?.isActive) && !isApplied && !isExpired && Boolean(deadlineStr);

  const handleSaveReminder = async (nextActive, nextLeadDays = leadDays) => {
    if (isGuest) {
      onRequireAuth?.('save reminder preferences and receive persistent deadline reminders');
      return;
    }
    setSaving(true);
    setError('');
    setMessage('');
    try {
      if (!nextActive) {
        const res = await apiRequest(`/api/workspace/reminders/${opportunity.id}`, {
          method: 'DELETE',
        });
        onUpdated?.(res.reminder || { ...reminder, isActive: false });
        setMessage('Reminder disabled.');
      } else {
        const res = await apiRequest(`/api/workspace/reminders/${opportunity.id}`, {
          method: 'PUT',
          body: { leadDays: Number(nextLeadDays), isActive: true },
        });
        onUpdated?.(res.reminder);
        setMessage(
          `Reminder scheduled for ${computeReminderDateStr(deadlineStr, nextLeadDays)}.`
        );
      }
      await refreshUnreadCount();
    } catch (err) {
      setError(err.message || 'Unable to update reminder.');
    } finally {
      setSaving(false);
    }
  };

  if (isGuest) {
    return (
      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-[#1D2B27] inline-flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-[#1B7A6D]" />
            <span>Deadline Reminder</span>
          </span>
          <button
            type="button"
            onClick={() =>
              onRequireAuth?.('save reminder preferences and receive persistent deadline reminders')
            }
            className="px-2.5 py-1 font-medium text-[#1B7A6D] bg-[#E8F7F3] hover:bg-[#A9E5DA]/60 rounded-md cursor-pointer"
          >
            Set Reminder
          </button>
        </div>
        <p className="text-[11px] text-[#53645F]">
          An account is required to save reminder preferences and receive persistent reminders.
        </p>
      </div>
    );
  }

  if (!deadlineStr) {
    return (
      <div className="text-xs text-[#53645F] flex items-center gap-1.5">
        <BellOff className="w-3.5 h-3.5 shrink-0" />
        <span>No fixed deadline listed — reminders unavailable.</span>
      </div>
    );
  }

  if (isExpired) {
    return (
      <div className="text-xs text-[#53645F] flex items-center gap-1.5">
        <BellOff className="w-3.5 h-3.5 shrink-0" />
        <span>Application deadline has passed — reminders closed.</span>
      </div>
    );
  }

  if (isApplied) {
    return (
      <div className="text-xs text-[#53645F] bg-[#F7FAF9] border border-[#E6F0EC] rounded-lg px-3 py-2 flex items-start gap-2">
        <BellOff className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#53645F]" />
        <span>
          Reminders disabled because this role is marked Applied. Change status away from Applied to re-enable.
        </span>
      </div>
    );
  }

  const scheduledDateText = computeReminderDateStr(deadlineStr, leadDays);

  return (
    <div className={compact ? 'space-y-2 text-xs' : 'space-y-2.5 text-xs'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex items-center gap-2 font-medium text-[#1D2B27] cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            disabled={saving}
            onChange={(e) => handleSaveReminder(e.target.checked, leadDays)}
            className="w-4 h-4 accent-[#35B6A4] rounded cursor-pointer"
          />
          <Bell className="w-3.5 h-3.5 text-[#1B7A6D]" />
          <span>{isActive ? 'Reminder enabled' : 'Remind me before deadline'}</span>
        </label>

        {isActive && scheduledDateText && (
          <span className="font-mono tabular-nums text-[11px] text-[#1B7A6D]">
            Notify {scheduledDateText}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Reminder lead time in days"
          value={leadDays}
          disabled={saving}
          onChange={(e) => {
            const next = Number(e.target.value);
            setLeadDays(next);
            if (isActive) {
              handleSaveReminder(true, next);
            }
          }}
          className="flex-1 min-w-[180px] px-2.5 py-1.5 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27] focus:outline-none focus:border-[#35B6A4]"
        >
          {LEAD_DAY_OPTIONS.map((d) => (
            <option key={d} value={d}>
              {formatLeadOption(d)}
            </option>
          ))}
        </select>

        {!isActive && (
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveReminder(true, leadDays)}
            className="px-3 py-1.5 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
          >
            {saving ? 'Saving...' : 'Enable'}
          </button>
        )}
      </div>

      {error && <div className="text-[11px] text-[#B42318]">{error}</div>}
      {message && !error && <div className="text-[11px] text-[#1B7A6D]">{message}</div>}
    </div>
  );
}
