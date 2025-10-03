import React from 'react';

export default function HeroSlider({ slides = [], autoMs = 5000, className = '', heightClass = 'h-screen', fullBleed = true }) {
  // Active slide index and progress ratio (0..1) for the active dot fill
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [ratio, setRatio] = React.useState(0);

  // Animation timing refs
  const rafRef = React.useRef(null);
  const startTimeRef = React.useRef(0);
  const pausedRef = React.useRef(false);
  const pauseStartedAtRef = React.useRef(0);
  const lastIndexRef = React.useRef(0);

  // Start or restart the progress animation whenever the active slide changes or duration changes
  React.useEffect(() => {
    // Reset timing
    cancelAnimationFrame(rafRef.current);
    startTimeRef.current = performance.now();
    pausedRef.current = false;
    pauseStartedAtRef.current = 0;
    setRatio(0);
    lastIndexRef.current = activeIndex;

    const tick = (now) => {
      if (!pausedRef.current) {
        const elapsed = now - startTimeRef.current;
        let next = Math.max(0, Math.min(1, elapsed / (autoMs || 1)));
        // Only update state when it meaningfully changes to avoid excessive renders
        setRatio((prev) => (Math.abs(prev - next) > 0.003 ? next : prev));
        // When progress completes, advance to next slide and restart timer
        if (next >= 1) {
          const count = slides.length || 1;
          const nextIndex = ((lastIndexRef.current ?? activeIndex) + 1) % count;
          lastIndexRef.current = nextIndex;
          setActiveIndex(nextIndex);
          // Reset for next cycle
          startTimeRef.current = performance.now();
          setRatio(0);
          next = 0;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafRef.current);
    };
  }, [activeIndex, autoMs, slides.length]);

  // Hover pause helpers to keep progress in sync with Flowbite's pauseOnHover behavior
  const handleMouseEnter = () => {
    if (!pausedRef.current) {
      pausedRef.current = true;
      pauseStartedAtRef.current = performance.now();
    }
  };
  const handleMouseLeave = () => {
    if (pausedRef.current) {
      const now = performance.now();
      const pausedDelta = now - (pauseStartedAtRef.current || now);
      // Shift the start time forward by how long we were paused so the ratio resumes correctly
      startTimeRef.current += pausedDelta;
      pausedRef.current = false;
      pauseStartedAtRef.current = 0;
    }
  };

  return (
    <section
      role="region"
      aria-label="Bannière en vedette"
      className={`relative ${heightClass} ${fullBleed ? 'w-screen mx-[calc(50%-50vw)]' : 'w-full'} ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Crossfade carousel */}
      <div className="relative h-full w-full overflow-hidden">
        {slides.map((s, i) => {
          const isActive = i === activeIndex;
          return (
            <div
              key={i}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${isActive ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
              style={{ pointerEvents: isActive ? 'auto' : 'none' }}
            >
              <img
                src={s.image}
                alt={s.title || `Slide ${i + 1}`}
                className={`h-full w-full object-cover ${s.blur ? 'blur-md scale-105' : ''}`}
                draggable={false}
              />
              <div aria-hidden="true" className="absolute inset-0 bg-black/50" />
              <div className="absolute inset-0 grid [grid-template-columns:55%_45%] items-stretch w-full h-full my-0 mx-auto pr-[5%] pl-[16.5rem]">
                <div className="flex items-center">
                  <div className="max-w-3xl text-white">
                    {s.title && (
                      <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
                        {s.title}
                      </h1>
                    )}
                    {s.subtitle && (
                      <p className="mt-4 text-lg md:text-2xl text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
                        {s.subtitle}
                      </p>
                    )}
                    {s.ctaHref && (
                      <div className="mt-8">
                        <a
                          href={s.ctaHref}
                          className="uiverse-btn"
                          style={s.ctaColor ? { ['--uiverse-color']: s.ctaColor } : undefined}
                          aria-label={s.ctaAria || `Aller vers ${s.title || 'la section'}`}
                        >
                          <span>{s.ctaText || 'Découvrir'}</span>
                          <div className="top" />
                          <div className="left" />
                          <div className="bottom" />
                          <div className="right" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
                <div />
              </div>
            </div>
          );
        })}
      </div>

      {/* Custom indicators: active dot turns into a bar with time-synced fill */}
      {slides.length > 1 && (
        <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-4" aria-hidden="true">
          {slides.map((_, i) => {
            const isActive = i === activeIndex;
            return (
              <div
                key={i}
                className={
                  isActive
                    ? 'relative h-2 w-10 rounded-full bg-white/25 overflow-hidden'
                    : 'h-2 w-2 rounded-full bg-white'
                }
                style={{ boxShadow: '0 0 8px rgba(0,0,0,0.35)' }}
              >
                {isActive && (
                  <div
                    className="absolute inset-y-0 left-0 bg-[#bebebe]"
                    style={{ width: `${Math.round(Math.min(1, Math.max(0, ratio)) * 100)}%` }}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
