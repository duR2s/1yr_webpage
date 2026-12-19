import { useRef, useState, type KeyboardEvent } from 'react';
import { visualAssets } from '@/data/assets';
import { siteContent, type MessageChoice } from '@/data/content';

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
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedIndex = selectedChoice ? options.indexOf(selectedChoice) : -1;

  const selectAndFocus = (index: number) => {
    const normalized = (index + options.length) % options.length;
    setSelectedChoice(options[normalized]);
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
        selectAndFocus(index + 1);
        break;
      case 'ArrowUp':
      case 'ArrowLeft':
        event.preventDefault();
        selectAndFocus(index - 1);
        break;
      case 'Home':
        event.preventDefault();
        selectAndFocus(0);
        break;
      case 'End':
        event.preventDefault();
        selectAndFocus(options.length - 1);
        break;
      case ' ':
      case 'Enter':
        event.preventDefault();
        setSelectedChoice(options[index]);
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
          <div className="relative z-20 mb-14 w-full max-w-[718px] sm:mb-16 lg:ml-[21.39%] lg:w-[49.86%]">
            <div className="flex min-h-[200px] flex-col justify-between rounded-[32px] bg-[#D9FDD3] px-7 pt-8 pb-6 sm:min-h-[260px] sm:rounded-[36px] sm:px-[48px] sm:pt-[48px] sm:pb-[34px] xl:h-[296px]">
              <p className="font-sans text-[23px] leading-[1.33] font-normal text-[#111B21] sm:text-[34px] xl:text-[43px] xl:leading-[57px]">
                {siteContent.messageScene.lines.map((line, index) => (
                  <span key={index} className="block">
                    {line}
                  </span>
                ))}
              </p>

              {/* Hora "21:00" y doble check azul de WhatsApp */}
              <div className="mt-5 flex items-center justify-end gap-2 sm:gap-[10px]">
                <span className="font-sans text-[18px] leading-none text-[#465C57] sm:text-[25px] xl:text-[27px]">
                  {siteContent.messageScene.timestamp}
                </span>
                <svg
                  width="34"
                  height="19"
                  viewBox="0 0 34 19"
                  fill="none"
                  aria-label="Leído"
                  className="h-4 w-7 sm:h-[18px] sm:w-[33px]"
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
              className="pointer-events-none absolute right-9 -bottom-[44px] h-[46px] w-[74px] sm:right-[46px] sm:-bottom-[56px] sm:h-[58px] sm:w-[92px]"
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

          {/* Mobile: bloque #8C5F27 llenando hasta 100svh con respuestas centradas · Tablet/Desktop: overlay flotante */}
          <div className="flex w-full flex-1 items-center justify-center bg-[#8C5F27] px-4 py-8 md:pointer-events-none md:absolute md:inset-0 md:mx-auto md:block md:max-w-[1440px] md:bg-transparent md:p-0">
            <div
              role="radiogroup"
              aria-label="Responder al mensaje"
              className="pointer-events-auto relative z-20 w-[196px] rounded-[14px] border border-[#E6D4A6] bg-[#F9F0D9] px-4 py-2 shadow-[0_4px_18px_rgba(31,26,15,0.08)] md:absolute md:right-[6%] md:bottom-[26%] md:w-[294px] md:rounded-[20px] md:px-[24px] md:py-[14px] lg:right-auto lg:bottom-[42%] lg:left-[65.55%]"
            >
              {options.map((option, index) => {
                const isSelected = selectedChoice === option;
                const isTabStop =
                  selectedIndex === -1 ? index === 0 : index === selectedIndex;

                return (
                  <div key={option}>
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
                      onClick={() => setSelectedChoice(option)}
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
    </section>
  );
}
