import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
  type WheelEvent,
} from 'react';
import { Loader2 } from 'lucide-react';
import { EXPECTED_LOGIN_DATE, setCachedPasscode } from '@/lib/galleryAuth';

export interface LoginGateProps {
  isPageReady: boolean;
  onAuthenticated: (passcode: string) => void;
  onRevealComplete: () => void;
}

const DIGIT_GROUPS: ReadonlyArray<ReadonlyArray<number>> = [
  [0, 1],
  [2, 3],
  [4, 5, 6, 7],
];

const PLACEHOLDERS = ['0', '1', '0', '1', '2', '0', '0', '0'];

export function LoginGate({
  isPageReady,
  onAuthenticated,
  onRevealComplete,
}: LoginGateProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [digits, setDigits] = useState<string[]>(() => Array(8).fill(''));
  const [isValidating, setIsValidating] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (!isVerified || !isPageReady) return;
    setIsFadingOut(true);
    const timer = window.setTimeout(() => {
      onRevealComplete();
    }, 700);
    return () => window.clearTimeout(timer);
  }, [isVerified, isPageReady, onRevealComplete]);

  const focusSlot = (index: number) => {
    const clamped = Math.max(0, Math.min(7, index));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const stepDigit = (index: number, delta: 1 | -1) => {
    if (error) setError(null);
    setDigits((prev) => {
      const next = [...prev];
      const current = prev[index];
      if (current === '') {
        next[index] = delta === 1 ? '0' : '9';
      } else {
        const num = (Number(current) + delta + 10) % 10;
        next[index] = String(num);
      }
      return next;
    });
  };

  const handleChange = (index: number, event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value.replace(/\D/g, '');
    if (error) setError(null);

    if (!raw) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    const digit = raw.slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });

    if (index < 7) {
      focusSlot(index + 1);
    }
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault();
        stepDigit(index, 1);
        break;
      case 'ArrowDown':
        event.preventDefault();
        stepDigit(index, -1);
        break;
      case 'ArrowLeft':
        event.preventDefault();
        if (index > 0) focusSlot(index - 1);
        break;
      case 'ArrowRight':
        event.preventDefault();
        if (index < 7) focusSlot(index + 1);
        break;
      case 'Backspace':
        if (digits[index]) {
          event.preventDefault();
          if (error) setError(null);
          setDigits((prev) => {
            const next = [...prev];
            next[index] = '';
            return next;
          });
        } else if (index > 0) {
          event.preventDefault();
          if (error) setError(null);
          setDigits((prev) => {
            const next = [...prev];
            next[index - 1] = '';
            return next;
          });
          focusSlot(index - 1);
        }
        break;
      default:
        break;
    }
  };

  const handleWheel = (index: number, event: WheelEvent<HTMLInputElement>) => {
    if (document.activeElement !== inputRefs.current[index]) return;
    event.preventDefault();
    if (event.deltaY < 0) stepDigit(index, 1);
    else if (event.deltaY > 0) stepDigit(index, -1);
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 8);
    if (!text) return;
    event.preventDefault();
    if (error) setError(null);

    setDigits((prev) => {
      const next = [...prev];
      for (let i = 0; i < 8; i += 1) {
        next[i] = text[i] ?? next[i];
      }
      return next;
    });

    focusSlot(Math.min(7, text.length - 1));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (digits.some((d) => d === '')) {
      setError('Completa los 8 dígitos.');
      const firstEmpty = digits.findIndex((d) => d === '');
      if (firstEmpty !== -1) focusSlot(firstEmpty);
      return;
    }

    const day = digits.slice(0, 2).join('');
    const month = digits.slice(2, 4).join('');
    const year = digits.slice(4, 8).join('');
    const formatted = `${year}-${month}-${day}`;

    setIsValidating(true);
    try {
      let authorized = false;

      try {
        const response = await fetch('/api/memories', {
          cache: 'no-store',
          headers: { 'x-gallery-passcode': formatted },
        });
        const contentType = response.headers.get('content-type') ?? '';
        const isJson = contentType.includes('application/json');

        if (response.status === 401) {
          authorized = false;
        } else if (response.ok && isJson) {
          authorized = true;
        } else if (response.status === 404 || !isJson) {
          authorized = formatted === EXPECTED_LOGIN_DATE;
        } else {
          authorized = formatted === EXPECTED_LOGIN_DATE;
        }
      } catch {
        authorized = formatted === EXPECTED_LOGIN_DATE;
      }

      if (!authorized) {
        setError('Fecha incorrecta');
        return;
      }

      setCachedPasscode(formatted);
      onAuthenticated(formatted);
      setIsVerified(true);
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Acceso a Aniversario"
      className={`fixed inset-0 z-[100] flex items-center justify-center p-4 transition-opacity duration-700 ease-out sm:p-6 ${
        isFadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 35%, #FFFDF7 0%, #F4ECDA 54%, #E6DEC8 100%)',
      }}
    >
      <div className="flex w-full max-w-[520px] flex-col items-center text-center">
        <h1 className="font-script text-[48px] leading-none font-normal text-[#1A1714] sm:text-[58px]">
          Aniversario
        </h1>

        {!isVerified ? (
          <form
            onSubmit={handleSubmit}
            className="mt-8 flex w-full flex-col items-center gap-5 sm:mt-10"
          >
            <div
              className="flex flex-wrap items-center justify-center gap-x-2 gap-y-3 sm:flex-nowrap sm:gap-x-3"
              aria-label="Fecha en formato DD-MM-AAAA"
            >
              {DIGIT_GROUPS.map((group, groupIdx) => (
                <div key={groupIdx} className="flex items-center gap-1.5 sm:gap-2">
                  {groupIdx > 0 && (
                    <span
                      aria-hidden="true"
                      className="px-0.5 font-literary text-lg text-[#1A1714]/40 select-none"
                    >
                      –
                    </span>
                  )}
                  <div className="flex items-center gap-1 sm:gap-1.5">
                    {group.map((slotIdx) => (
                      <input
                        key={slotIdx}
                        ref={(el) => {
                          inputRefs.current[slotIdx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={1}
                        value={digits[slotIdx]}
                        placeholder={PLACEHOLDERS[slotIdx]}
                        aria-label={`Dígito ${slotIdx + 1}`}
                        onChange={(event) => handleChange(slotIdx, event)}
                        onKeyDown={(event) => handleKeyDown(slotIdx, event)}
                        onWheel={(event) => handleWheel(slotIdx, event)}
                        onPaste={handlePaste}
                        className="h-12 w-9 rounded-xl border border-[#1A1714]/20 bg-white/75 text-center font-numeral text-[22px] text-[#1A1714] transition-colors outline-none placeholder:text-[20px] placeholder:text-[#1A1714]/25 focus:border-[#1A1714]/65 focus:bg-white sm:h-14 sm:w-11 sm:text-[26px] sm:placeholder:text-[24px]"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {error && (
              <p
                role="alert"
                className="font-literary text-[15px] text-[#8A2C1D]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isValidating}
              className="mt-1 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#1A1714] px-8 py-2.5 font-titling text-xs tracking-[0.12em] text-[#FFF9E8] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isValidating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Entrar
            </button>
          </form>
        ) : (
          <div
            role="status"
            aria-live="polite"
            className="mt-9 flex flex-col items-center gap-4"
          >
            <div className="relative h-10 w-10">
              <div className="absolute inset-0 rounded-full border border-[#C9A65C]/30" />
              <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-[#B89242] border-r-[#E6D4A6]" />
            </div>
            <p className="font-literary text-[17px] text-[#1A1714]/80">
              Preparando nuestra noche...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
