import React, { useEffect, useState } from 'react';
import { Flag, ShieldAlert, X } from 'lucide-react';
import { ReportTarget } from '../types';

const REPORT_REASONS = [
  'Spam or misleading',
  'Inappropriate content',
  'Harassment or bullying',
  'Violence or harmful acts',
  'Impersonation or scam',
  'Copyright or rights violation',
];

interface ReportModalProps {
  target: ReportTarget | null;
  onClose: () => void;
  onSubmit: (target: ReportTarget, reason: string, note: string) => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({ target, onClose, onSubmit }) => {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (target) {
      setReason(REPORT_REASONS[0]);
      setNote('');
    }
  }, [target?.id, target?.kind]);

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  if (!target) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(target, reason, note.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Report ${target.kind}`}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#181818] border border-white/[0.1] shadow-2xl overflow-hidden animate-sheet-up sm:animate-modal-in pb-safe"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-[#ff0033]/15 text-[#ff0033] flex items-center justify-center shrink-0">
              <Flag className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-white truncate">
                Report {target.kind === 'video' ? 'Video' : 'User'}
              </h2>
              <p className="text-[11.5px] text-zinc-400 truncate">{target.label}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.1] shrink-0"
            aria-label="Close report modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Reasons */}
        <div className="px-5 py-4 space-y-4">
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-zinc-400 mb-2">
              Why are you reporting this?
            </legend>
            {REPORT_REASONS.map((opt) => {
              const selected = reason === opt;
              return (
                <label
                  key={opt}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border cursor-pointer transition-colors ${
                    selected
                      ? 'border-[#ff0033]/70 bg-[#ff0033]/10 text-white'
                      : 'border-white/[0.08] hover:bg-white/[0.05] text-zinc-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="report-reason"
                    value={opt}
                    checked={selected}
                    onChange={() => setReason(opt)}
                    className="accent-[#ff0033]"
                  />
                  <span className="text-sm font-medium">{opt}</span>
                </label>
              );
            })}
          </fieldset>

          <div>
            <label htmlFor="report-note" className="block text-xs font-medium text-zinc-400 mb-1.5">
              Additional details (optional)
            </label>
            <textarea
              id="report-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Share any context that helps us review this quickly..."
              className="w-full px-3.5 py-2 rounded-xl bg-[#121217] border border-white/[0.1] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30 resize-none"
            />
          </div>

          <p className="text-[11px] text-zinc-500 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            Reports are private — the creator won&apos;t see who submitted this.
          </p>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-white/[0.08] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 h-9 rounded-full text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/[0.08] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 h-9 rounded-full bg-[#ff0033] hover:bg-[#e0002d] text-xs font-semibold text-white transition-colors"
          >
            Submit Report
          </button>
        </div>
      </form>
    </div>
  );
};
