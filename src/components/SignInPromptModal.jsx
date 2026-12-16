import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import BrandMark from './BrandMark.jsx';

export default function SignInPromptModal({
  isOpen,
  onClose,
  actionDescription = 'save opportunities, track applications, and set customizable deadline reminders',
  returnTo = '/explore',
}) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1D2B27]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-[#DCEAE5] rounded-2xl p-6 space-y-5 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandMark size={32} />
            <div>
              <h3 id="signin-modal-title" className="font-display text-lg font-bold text-[#1D2B27]">
                Sign in to continue
              </h3>
              <p className="text-xs text-[#53645F]">Go4it Student Workspace</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in prompt"
            className="p-1.5 text-[#53645F] hover:text-[#1D2B27] rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-[#53645F] leading-relaxed">
          An account is required to {actionDescription}. Your preferences, tracked statuses, and reminder schedules are stored privately for your account.
        </p>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              navigate('/auth', { state: { from: returnTo } });
            }}
            className="flex-1 py-2.5 px-4 text-sm font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg transition-colors cursor-pointer"
          >
            Login / Sign Up
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 text-sm font-medium text-[#1D2B27] bg-[#F7FAF9] border border-[#DCEAE5] hover:border-[#35B6A4] rounded-lg transition-colors cursor-pointer"
          >
            Continue Browsing
          </button>
        </div>
      </div>
    </div>
  );
}
