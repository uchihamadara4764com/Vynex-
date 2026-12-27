import React, { useMemo } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { checkUsernameAvailability, normalizeUsername } from '../utils/username';

interface UsernameFieldProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (normalizedHandle: string) => void;
  takenHandles: string[];
  currentOwnHandle?: string;
  placeholder?: string;
  required?: boolean;
}

export const UsernameField: React.FC<UsernameFieldProps> = ({
  id = 'username-field',
  label = 'Username (@handle)',
  value,
  onChange,
  takenHandles,
  currentOwnHandle,
  placeholder = 'yourname',
  required = true,
}) => {
  const status = useMemo(
    () => checkUsernameAvailability(value, takenHandles, currentOwnHandle),
    [value, takenHandles, currentOwnHandle]
  );

  const displayVal = normalizeUsername(value);

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-[11px] font-medium text-zinc-400">
          {label}
        </label>
      )}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-500 font-medium select-none">
          @
        </span>
        <input
          id={id}
          type="text"
          value={displayVal}
          onChange={(e) => onChange(normalizeUsername(e.target.value))}
          placeholder={placeholder}
          required={required}
          autoComplete="off"
          spellCheck={false}
          className={`w-full h-10 pl-7 pr-9 rounded-xl bg-[#191921] border text-sm text-white placeholder:text-zinc-500 focus:outline-none transition-colors ${
            status.state === 'taken'
              ? 'border-[#ff4747]/80 focus:border-[#ff4747]'
              : status.state === 'available'
                ? 'border-emerald-500/70 focus:border-emerald-400'
                : 'border-white/[0.09] focus:border-white/30'
          }`}
        />
        {status.state === 'available' && (
          <CheckCircle2
            className="w-4 h-4 text-emerald-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        )}
        {status.state === 'taken' && (
          <XCircle
            className="w-4 h-4 text-[#ff4747] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        )}
      </div>

      {status.state === 'too_short' && (
        <p className="text-[11px] text-zinc-400">
          Use at least 3 characters (letters, numbers, dots, underscores).
        </p>
      )}

      {status.state === 'available' && (
        <p className="text-[11.5px] font-medium text-emerald-400 flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          @{status.normalized} is available!
        </p>
      )}

      {status.state === 'taken' && (
        <div className="space-y-1.5">
          <p className="text-[11.5px] font-medium text-[#ff6b6b] flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5 shrink-0" />
            Username is already taken / not available
          </p>
          {status.suggestions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-zinc-500">Try:</span>
              {status.suggestions.map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => onChange(sug)}
                  className="px-2 py-0.5 rounded-md bg-white/[0.07] hover:bg-white/[0.14] text-[11px] font-medium text-zinc-200 transition-colors"
                >
                  @{sug}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
