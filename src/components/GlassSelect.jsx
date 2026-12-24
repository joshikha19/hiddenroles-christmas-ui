import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export default function GlassSelect({
  value,
  onChange,
  options,
  ariaLabel,
  disabled = false,
  isDark = false,
  className = '',
  buttonClassName = '',
  menuPlacement = 'bottom', // 'bottom' | 'top'
  align = 'left', // 'left' | 'right'
  size = 'md', // 'sm' | 'md'
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef(null);

  const normalized = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === 'object' && opt !== null ? opt : { value: opt, label: String(opt) }
      ),
    [options]
  );

  const selectedIndex = normalized.findIndex((o) => o.value === value);
  const selected = normalized[selectedIndex] || normalized[0];

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const openMenu = () => {
    if (disabled) return;
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen((prev) => !prev);
  };

  const selectOption = (opt) => {
    onChange(opt.value);
    setOpen(false);
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
        setOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % normalized.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + normalized.length) % normalized.length);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (normalized[activeIndex]) selectOption(normalized[activeIndex]);
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const triggerSize =
    size === 'sm' ? 'px-2.5 py-1 text-[11.5px] font-mono rounded-lg' : 'px-3.5 py-2.5 text-sm rounded-xl';

  const triggerTheme = isDark
    ? open
      ? 'border-white/25 bg-white/[0.08] text-ink ring-2 ring-white/10'
      : 'border-line bg-canvas/90 text-ink hover:border-line-hover hover:bg-white/[0.05]'
    : open
      ? 'border-black/20 bg-white/95 text-cream-ink ring-2 ring-black/[0.06] shadow-sm'
      : 'border-cream-line bg-cream/90 text-cream-ink hover:border-black/15 hover:bg-white/90';

  const menuTheme = isDark
    ? 'border-white/[0.14] bg-[#16181D]/80 text-ink ring-1 ring-white/[0.05] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.7)]'
    : 'border-white/80 bg-white/75 text-cream-ink ring-1 ring-black/[0.06] shadow-[0_20px_50px_-12px_rgba(17,19,21,0.2)]';

  const itemHover = isDark ? 'bg-white/[0.09] text-ink' : 'bg-black/[0.055] text-cream-ink';
  const itemSelected = isDark ? 'bg-white/[0.11] text-ink font-semibold' : 'bg-black/[0.06] text-cream-ink font-semibold';
  const itemIdle = isDark ? 'text-ink/85 hover:bg-white/[0.08]' : 'text-cream-ink/85 hover:bg-black/[0.05]';

  const placementCls = menuPlacement === 'top' ? 'bottom-full mb-2 origin-bottom' : 'top-full mt-2 origin-top';
  const alignCls = align === 'right' ? 'right-0' : 'left-0';

  return (
    <div ref={rootRef} className={`relative ${open ? 'z-40' : 'z-10'} ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={openMenu}
        onKeyDown={handleKeyDown}
        className={`flex w-full items-center justify-between gap-2 border backdrop-blur-md transition-all duration-150 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${triggerSize} ${triggerTheme} ${buttonClassName}`}
      >
        <span className="truncate">{selected?.label}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          } ${isDark ? 'text-muted' : 'text-cream-muted'}`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute ${placementCls} ${alignCls} z-50 max-h-72 ${
            size === 'sm' ? 'min-w-[5.5rem]' : 'min-w-[11rem]'
          } w-full overflow-y-auto rounded-2xl border p-1.5 backdrop-blur-2xl backdrop-saturate-150 transition-all duration-150 ${menuTheme}`}
        >
          {normalized.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isActive = idx === activeIndex;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => selectOption(opt)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13px] transition-colors ${
                    isSelected ? itemSelected : isActive ? itemHover : itemIdle
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <Check
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isDark ? 'text-live' : 'text-emerald-600'
                      }`}
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
