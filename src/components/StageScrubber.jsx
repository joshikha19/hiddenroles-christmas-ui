import React, { useEffect, useState } from 'react';

const STAGES = [
  { id: 'section-discover', label: 'Discover' },
  { id: 'section-companies', label: 'Brands' },
  { id: 'section-elite', label: 'Elite' },
  { id: 'section-live', label: 'Apply' },
];

export default function StageScrubber() {
  const [activeId, setActiveId] = useState(STAGES[0].id);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 240);
      const marker = window.scrollY + window.innerHeight * 0.4;
      let current = STAGES[0].id;
      for (const stage of STAGES) {
        const el = document.getElementById(stage.id);
        if (el && el.offsetTop <= marker) {
          current = stage.id;
        }
      }
      setActiveId(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const jumpTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      className={`pointer-events-none fixed bottom-5 left-1/2 z-40 -translate-x-1/2 transition-all duration-300 ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
      }`}
    >
      <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/10 bg-[#121614]/92 px-2 py-1.5 shadow-2xl backdrop-blur-md">
        {STAGES.map((stage, idx) => {
          const isActive = stage.id === activeId;
          return (
            <React.Fragment key={stage.id}>
              <button
                type="button"
                onClick={() => jumpTo(stage.id)}
                className={`relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-white text-cream-ink shadow-sm'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-2 left-1/2 h-2 w-2 -translate-x-1/2 rounded-sm bg-live shadow-sm"
                  />
                )}
                {stage.label}
              </button>
              {idx < STAGES.length - 1 && (
                <span className="h-3 w-[1px] bg-white/15" aria-hidden="true" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
