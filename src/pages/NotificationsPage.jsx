import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest, formatDate } from '../services/api.js';

export default function NotificationsPage() {
  const { user, refreshUnreadCount } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest('/api/workspace/notifications');
      setNotifications(data.notifications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [user?.id]);

  const handleMarkRead = async (id) => {
    try {
      await apiRequest(`/api/workspace/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      await refreshUnreadCount();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/api/workspace/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      await refreshUnreadCount();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!user) {
    return (
      <div className="bg-white border border-[#DCEAE5] rounded-2xl p-8 max-w-xl mx-auto text-center space-y-4">
        <h2 className="font-display text-xl font-bold text-[#1D2B27]">
          Sign in to view notifications
        </h2>
        <p className="text-sm text-[#53645F]">
          Receive in-app updates when your application statuses change, saved deadlines approach, or new roles are published.
        </p>
        <Link
          to="/auth"
          state={{ from: '/notifications' }}
          className="inline-block px-5 py-2.5 text-sm font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1D2B27]">
            Notifications
          </h2>
          <p className="text-sm text-[#53645F] mt-1">
            Database-stored activity updates for application changes, deadlines, and newly added roles.
          </p>
        </div>

        {notifications.some((n) => !n.isRead) && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1B7A6D] bg-[#E8F7F3] hover:bg-[#A9E5DA]/60 rounded-lg cursor-pointer self-start"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark All Read</span>
          </button>
        )}
      </div>

      {error && (
        <div className="bg-[#FEF3F2] border border-[#FECDCA] rounded-xl p-4 text-xs text-[#B42318]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-48 bg-white border border-[#DCEAE5] rounded-xl animate-pulse" />
      ) : notifications.length === 0 ? (
        <div className="bg-white border border-[#DCEAE5] rounded-xl p-8 text-center space-y-2">
          <Bell className="w-6 h-6 text-[#35B6A4] mx-auto" />
          <div className="text-sm font-semibold text-[#1D2B27]">No notifications yet</div>
          <p className="text-xs text-[#53645F]">
            Updates appear here when you bookmark deadlines, track applications, or new roles are added.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#DCEAE5] rounded-xl divide-y divide-[#EDF4F1]">
          {notifications.map((item) => (
            <div
              key={item.id}
              className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                item.isRead ? 'bg-white' : 'bg-[#E8F7F3]/50'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-[#53645F]">
                  <span className="font-semibold text-[#1B7A6D]">
                    {item.type.replace(/_/g, ' ')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatDate(item.createdAt)}</span>
                  {!item.isRead && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#1D2B27]">Unread</span>
                    </>
                  )}
                </div>
                <div className="text-sm font-semibold text-[#1D2B27]">{item.title}</div>
                <p className="text-xs text-[#53645F]">{item.message}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {item.linkUrl && (
                  <Link
                    to={item.linkUrl}
                    className="text-xs font-medium text-[#1B7A6D] hover:underline whitespace-nowrap"
                  >
                    Open →
                  </Link>
                )}
                {!item.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(item.id)}
                    className="px-3 py-1.5 text-xs font-medium text-[#53645F] border border-[#DCEAE5] rounded-lg hover:bg-white cursor-pointer"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
