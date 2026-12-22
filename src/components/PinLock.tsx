'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function PinLock() {
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/auth/pin');
        const data = (await res.json()) as {
          unlocked?: boolean;
          error?: string;
        };
        if (res.status === 503) {
          setConfigError(
            data.error ||
              'PIN authentication is not configured. Set the LOOM_PLANNER_PIN environment variable.'
          );
          return;
        }
        if (data.unlocked) {
          router.replace('/dashboard');
        }
      } catch {
        // Stay on the lock screen if the session check fails.
      }
    })();
  }, [router]);

  const rejectPin = () => {
    setError(true);
    setShake(true);
    setTimeout(() => {
      setInput('');
      setError(false);
      setShake(false);
      setSubmitting(false);
    }, 600);
  };

  const submitPin = async (pin: string) => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = (await res.json()) as { unlocked?: boolean; error?: string };

      if (res.status === 503) {
        setConfigError(
          data.error ||
            'PIN authentication is not configured. Set the LOOM_PLANNER_PIN environment variable.'
        );
        setInput('');
        setSubmitting(false);
        return;
      }

      if (res.ok && data.unlocked) {
        router.push('/dashboard');
        return;
      }

      rejectPin();
    } catch {
      rejectPin();
    }
  };

  const handlePress = (digit: string) => {
    if (submitting || configError || input.length >= 4) return;
    const next = input + digit;
    setInput(next);
    setError(false);

    if (next.length === 4) {
      void submitPin(next);
    }
  };

  const handleBackspace = () => {
    if (submitting || configError) return;
    setInput((prev) => prev.slice(0, -1));
    setError(false);
  };

  const dots = Array.from({ length: 4 }, (_, i) => i < input.length);

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-[#0a0a0f]">
      {/* Background gradient */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-[#6366f1]/5 rounded-full blur-3xl" />
      </div>

      <div className={`relative z-10 flex flex-col items-center gap-8 ${shake ? 'animate-shake' : ''}`}>
        {/* Logo/Title */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-3 mb-2">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <rect width="32" height="32" rx="8" fill="#6366f1" fillOpacity="0.15" />
              <rect x="6" y="10" width="20" height="2" rx="1" fill="#6366f1" />
              <rect x="6" y="15" width="20" height="2" rx="1" fill="#6366f1" />
              <rect x="6" y="20" width="20" height="2" rx="1" fill="#6366f1" />
              <rect x="10" y="8" width="2" height="16" rx="1" fill="#818cf8" />
              <rect x="20" y="8" width="2" height="16" rx="1" fill="#818cf8" />
            </svg>
            <h1 className="text-2xl font-semibold tracking-tight text-[#e2e8f0]">
              Axminster Loom Planner
            </h1>
          </div>
          <p className="text-sm text-[#64748b]">Enter your PIN to continue</p>
        </div>

        {/* PIN dots */}
        <div className="flex gap-4">
          {dots.map((filled, i) => (
            <div
              key={i}
              className={`w-4 h-4 rounded-full transition-all duration-150 ${
                error
                  ? 'bg-red-500'
                  : filled
                  ? 'bg-[#6366f1] scale-110'
                  : 'bg-[#1e1e2e] border border-[#2d2d42]'
              }`}
            />
          ))}
        </div>

        {/* Error message */}
        <div
          className={`text-sm text-center max-w-sm transition-opacity duration-200 ${
            error || configError ? 'opacity-100' : 'opacity-0'
          } ${configError ? 'text-amber-400' : 'text-red-400'}`}
        >
          {configError || 'Incorrect PIN. Try again.'}
        </div>

        {/* Number pad */}
        <div className="grid grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button
              key={n}
              onClick={() => handlePress(String(n))}
              disabled={submitting || Boolean(configError)}
              className="w-16 h-16 rounded-xl bg-[#12121a] border border-[#1e1e2e] text-[#e2e8f0] text-xl font-medium
                hover:bg-[#1a1a28] hover:border-[#6366f1]/40 active:scale-95
                transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#6366f1]/50
                disabled:opacity-50 disabled:pointer-events-none"
            >
              {n}
            </button>
          ))}
          <div /> {/* spacer */}
          <button
            onClick={() => handlePress('0')}
            disabled={submitting || Boolean(configError)}
            className="w-16 h-16 rounded-xl bg-[#12121a] border border-[#1e1e2e] text-[#e2e8f0] text-xl font-medium
              hover:bg-[#1a1a28] hover:border-[#6366f1]/40 active:scale-95
              transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#6366f1]/50
              disabled:opacity-50 disabled:pointer-events-none"
          >
            0
          </button>
          <button
            onClick={handleBackspace}
            disabled={submitting || Boolean(configError)}
            className="w-16 h-16 rounded-xl bg-[#12121a] border border-[#1e1e2e] text-[#64748b] text-lg
              hover:bg-[#1a1a28] hover:border-[#1e1e2e] active:scale-95
              transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#6366f1]/50
              flex items-center justify-center
              disabled:opacity-50 disabled:pointer-events-none"
            aria-label="Backspace"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M8 5L3 10L8 15M3 10H17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(8px); }
          60% { transform: translateX(-6px); }
          80% { transform: translateX(6px); }
        }
        .animate-shake {
          animation: shake 0.5s ease-in-out;
        }
      `}</style>
    </div>
  );
}
