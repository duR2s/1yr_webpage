import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { visualAssets } from '@/data/assets';
import { siteContent, type MessageChoice } from '@/data/content';
import { playReactionSound } from '@/lib/reactionSounds';

interface ReactionPopup {
  id: number;
  choice: MessageChoice;
  image: string;
  leftPct: number;
  topPct: number;
  rotationDeg: number;
}

const REACTION_DURATION_MS = 750;

function getReactionImage(choice: MessageChoice): string | undefined {
  switch (choice) {
    case 'No':
      return visualAssets.reactionNo;
    case 'Tal vez':
      return visualAssets.reactionMaybe;
    case 'Sí':
      return visualAssets.reactionYes;
  }
}

/**
 * 05 · Escena final: respuesta interactiva (#77:27 y #81:2)
 * - El globo de mensaje y el hombre sentado viven en el mismo contenedor vertical
 *   en flujo normal (uno encima del otro) para que jamás se sobrepongan.
 * - La pintura de hombre_sentado.webp ocupa SIEMPRE el 100% del ancho de pantalla
 *   (sin max-w-[1440px] que la corte en monitores grandes), tocando bordes izquierdo,
 *   derecho e inferior en todo momento.
 * - La tarjeta de respuestas (Sí / No / Tal vez) se superpone a la derecha del personaje.
 */
export function MessageSection() {
  const options = siteContent.messageScene.options;
  const [selectedChoice, setSelectedChoice] = useState<MessageChoice | null>(
    null,
  );
  const [popups, setPopups] = useState<ReactionPopup[]>([]);
  const [shakeKey, setShakeKey] = useState<{ option: MessageChoice; tick: number } | null>(
    null,
  );
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const popupIdRef = useRef(0);
  const timeoutsRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timeoutsRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.length = 0;
    };
  }, []);

  const selectedIndex = selectedChoice ? options.indexOf(selectedChoice) : -1;

  const triggerChoice = (option: MessageChoice) => {
    // Solo "Sí" queda marcado; "No" y "Tal vez" vibran como error y no se marcan
    if (option === 'Sí') {
      setSelectedChoice('Sí');
    } else {
      setShakeKey((prev) => ({ option, tick: (prev?.tick ?? 0) + 1 }));
      try {
        navigator.vibrate?.([40, 30, 40]);
      } catch {
        // Ignorar si el navegador no soporta vibración
      }
    }

    playReactionSound(option);

    const image = getReactionImage(option);
    if (!image) return;

    popupIdRef.current += 1;
    const id = popupIdRef.current;
    const leftPct = 14 + Math.random() * 72;
    const topPct = 16 + Math.random() * 64;
    const rotationDeg = Math.round((Math.random() - 0.5) * 26);

    setPopups((prev) => [
      ...prev,
      { id, choice: option, image, leftPct, topPct, rotationDeg },
    ]);

    const timerId = window.setTimeout(() => {
      setPopups((prev) => prev.filter((item) => item.id !== id));
      timeoutsRef.current = timeoutsRef.current.filter((t) => t !== timerId);
    }, REACTION_DURATION_MS);
    timeoutsRef.current.push(timerId);
  };

  const focusOption = (index: number) => {
    const normalized = (index + options.length) % options.length;
    buttonRefs.current[normalized]?.focus();
  };

  const handleRadioKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        event.preventDefault();
        focusOption(index + 1);
        break;
      case 'ArrowUp':
      case 'ArrowLeft':
        event.preventDefault();
        focusOption(index - 1);
        break;
      case 'Home':
        event.preventDefault();
        focusOption(0);
        break;
      case 'End':
        event.preventDefault();
        focusOption(options.length - 1);
        break;
      case ' ':
      case 'Enter':
        event.preventDefault();
        triggerChoice(options[index]);
        break;
      default:
        break;
    }
  };

  return (
    <section
      data-snap="end"
      aria-label="Escena del mensaje"
      className="relative w-full overflow-x-clip bg-[#EDE8D8]"
    >
      {/* Fondo unificado a sangre (100% bordes de pantalla) */}
      {visualAssets.paintedSkyCanvas && (
        <img
          src={visualAssets.paintedSkyCanvas}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block h-full w-full object-cover object-top select-none"
          loading="lazy"
        />
      )}

      {/* Contenedor vertical de ancho completo (w-full): en mobile ocupa mínimo 100svh */}
      <div className="relative z-20 flex min-h-[100svh] w-full flex-col justify-end pt-20 sm:pt-28 md:min-h-0 lg:pt-[150px]">
        {/* Fila del globo alineada a la retícula central */}
        <div className="mx-auto w-full max-w-[1440px] px-6 lg:px-0">
          <div className="relative z-20 mx-auto mb-10 w-full max-w-[540px] sm:mb-12 lg:mx-0 lg:ml-[28%] lg:w-[38%]">
            <div className="flex flex-col justify-between rounded-[24px] bg-[#D9FDD3] px-5 pt-5 pb-4 sm:rounded-[28px] sm:px-7 sm:pt-6 sm:pb-5">
              <p className="font-sans text-[17px] leading-[1.38] font-normal text-[#111B21] sm:text-[21px] sm:leading-[1.38] xl:text-[24px] xl:leading-[1.36]">
                {siteContent.messageScene.lines.map((line, index) => (
                  <span key={index} className={index > 0 ? 'mt-2 block' : 'block'}>
                    {line}
                  </span>
                ))}
              </p>

              {/* Hora "21:00" y doble check azul de WhatsApp */}
              <div className="mt-3 flex items-center justify-end gap-1.5 sm:gap-2">
                <span className="font-sans text-[13px] leading-none text-[#465C57] sm:text-[15px] xl:text-[16px]">
                  {siteContent.messageScene.timestamp}
                </span>
                <svg
                  width="34"
                  height="19"
                  viewBox="0 0 34 19"
                  fill="none"
                  aria-label="Leído"
                  className="h-3 w-5 sm:h-3.5 sm:w-6"
                >
                  <path
                    d="M2 10.2L7.8 16L20.2 2.5"
                    stroke="#00699C"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M11.2 10.2L17 16L30.5 2.5"
                    stroke="#00699C"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            {/* Punta diagonal inferior derecha */}
            <svg
              viewBox="0 0 96 62"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute right-7 -bottom-[30px] h-[32px] w-[50px] sm:right-9 sm:-bottom-[36px] sm:h-[38px] sm:w-[60px]"
            >
              <path
                d="M0 0L82 59C84.5 60.8 87.5 58.6 86.8 55.6L74 0H0Z"
                fill="#D9FDD3"
              />
            </svg>
          </div>
        </div>

        {/* Pintura del hombre sentado: completa en mobile + base #8C5F27 con respuestas centradas */}
        <div className="relative z-10 -mt-[4%] flex w-full flex-1 flex-col sm:-mt-[5%] md:block md:flex-none">
          <div className="w-full overflow-hidden">
            {visualAssets.seatedManHill && (
              <img
                src={visualAssets.seatedManHill}
                alt="Hombre sentado en una colina"
                className="pointer-events-none relative left-1/2 mb-0 block h-auto w-full min-w-[680px] -translate-x-1/2 select-none md:-mb-[11.25%]"
                loading="lazy"
              />
            )}
          </div>

          {/* Mobile: bloque #8C5F27 con pb-28 para librar la cápsula de playlist · Tablet/Desktop: overlay flotante */}
          <div className="flex w-full flex-1 items-center justify-center bg-[#8C5F27] px-4 pt-6 pb-28 md:pointer-events-none md:absolute md:inset-0 md:mx-auto md:block md:max-w-[1440px] md:bg-transparent md:p-0">
            <div
              role="radiogroup"
              aria-label="Responder al mensaje"
              className="pointer-events-auto relative z-20 w-full rounded-[14px] border border-[#E6D4A6] bg-[#F9F0D9] px-4 py-2 shadow-[0_4px_18px_rgba(31,26,15,0.08)] md:absolute md:right-[6%] md:bottom-[26%] md:w-[294px] md:rounded-[20px] md:px-[24px] md:py-[14px] lg:right-auto lg:bottom-[42%] lg:left-[65.55%]"
            >
              {options.map((option, index) => {
                const isSelected = option === 'Sí' && selectedChoice === 'Sí';
                const isShaking = shakeKey?.option === option;
                const isTabStop =
                  selectedIndex === -1 ? index === 0 : index === selectedIndex;

                return (
                  <div
                    key={isShaking ? `${option}-${shakeKey.tick}` : option}
                    className={isShaking ? 'option-shake' : undefined}
                  >
                    {index > 0 && (
                      <div
                        className="h-px w-full bg-[#E6D4A6]"
                        aria-hidden="true"
                      />
                    )}
                    <button
                      ref={(el) => {
                        buttonRefs.current[index] = el;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={isTabStop ? 0 : -1}
                      onClick={() => triggerChoice(option)}
                      onKeyDown={(event) => handleRadioKeyDown(event, index)}
                      className="group flex h-[36px] w-full cursor-pointer items-center gap-2.5 rounded-md text-left transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#33291F] md:h-[54px] md:gap-[16px]"
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 border-[#A23E2B] transition-colors md:h-[22px] md:w-[22px] ${
                          isSelected ? 'bg-[#A23E2B]' : 'bg-transparent'
                        }`}
                      >
                        {isSelected && (
                          <svg
                            viewBox="0 0 12 10"
                            fill="none"
                            className="h-2.5 w-2.5 md:h-3 md:w-3"
                          >
                            <path
                              d="M1.5 5.2L4.5 8.2L10.5 1.8"
                              stroke="#F9F0D9"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </span>

                      <span
                        className={`font-literary text-[19px] leading-[26px] text-[#33291F] md:text-[34px] md:leading-[41px] ${
                          isSelected
                            ? 'underline decoration-[#A23E2B] decoration-2 underline-offset-4'
                            : ''
                        }`}
                      >
                        {option}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Popups aleatorios de reacción (.75s en pantalla, múltiples en paralelo) */}
      {popups.map((popup) => (
        <img
          key={popup.id}
          src={popup.image}
          alt=""
          aria-hidden="true"
          className="reaction-popup pointer-events-none fixed z-[80] h-32 w-32 rounded-2xl border-2 border-white/80 object-cover shadow-[0_14px_38px_rgba(0,0,0,0.34)] select-none sm:h-40 sm:w-40"
          style={
            {
              left: `${popup.leftPct}%`,
              top: `${popup.topPct}%`,
              '--rx-rot': `${popup.rotationDeg}deg`,
            } as CSSProperties
          }
        />
      ))}
    </section>
  );
}
