import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CaretDown,
  Check,
  MagnifyingGlass,
  X,
} from '@phosphor-icons/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { NIGERIAN_LOCATIONS, STATE_MAP } from '../../shared/states';

interface StateDropdownProps {
  id?: string;
  value: string;
  onChange: (code: string) => void;
}

export function StateDropdown({ id, value, onChange }: StateDropdownProps) {
  const prefersReduced = useReducedMotion();
  const generatedId = useId();
  const listboxId = `${id ?? generatedId}-listbox`;

  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const [activeIndex, setActiveIndex] = useState<number>(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selectedLocation = value ? STATE_MAP.get(value) ?? null : null;

  const filteredLocations = useMemo(() => {
    const normalized = filter.trim().toLowerCase();
    if (!normalized) return NIGERIAN_LOCATIONS;
    return NIGERIAN_LOCATIONS.filter(
      (loc) =>
        loc.name.toLowerCase().includes(normalized) ||
        loc.code.toLowerCase().includes(normalized),
    );
  }, [filter]);

  const showClearRow = Boolean(value) && filter.trim() === '';
  const totalOptions = filteredLocations.length + (showClearRow ? 1 : 0);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setFilter('');
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [open]);

  // Focus filter input when opened and reset active index to current selection
  useEffect(() => {
    if (!open) return;
    const selectedIdx = value
      ? filteredLocations.findIndex((loc) => loc.code === value)
      : -1;
    setActiveIndex(
      selectedIdx >= 0 ? selectedIdx + (showClearRow ? 1 : 0) : totalOptions > 0 ? 0 : -1,
    );
    const raf = window.requestAnimationFrame(() => {
      searchRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
    // Only trigger when open toggles to true.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Keep keyboard-active option visible in scroll container
  useEffect(() => {
    if (!open || activeIndex < 0 || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(
      `[data-option-index="${activeIndex}"]`,
    );
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  const closeAndFocusTrigger = () => {
    setOpen(false);
    setFilter('');
    triggerRef.current?.focus();
  };

  const selectOption = (code: string) => {
    onChange(code);
    closeAndFocusTrigger();
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!open) {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Enter' ||
        event.key === ' '
      ) {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      closeAndFocusTrigger();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (totalOptions === 0) return;
      setActiveIndex((prev) => (prev + 1) % totalOptions);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (totalOptions === 0) return;
      setActiveIndex((prev) => (prev <= 0 ? totalOptions - 1 : prev - 1));
      return;
    }

    if (event.key === 'Enter') {
      if (activeIndex < 0 || totalOptions === 0) return;
      event.preventDefault();
      if (showClearRow && activeIndex === 0) {
        selectOption('');
        return;
      }
      const locIdx = activeIndex - (showClearRow ? 1 : 0);
      const loc = filteredLocations[locIdx];
      if (loc) {
        selectOption(loc.code);
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full shrink-0 md:w-64"
      onKeyDown={handleKeyDown}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => {
          setOpen((prev) => {
            if (prev) {
              setFilter('');
              return false;
            }
            return true;
          });
        }}
        className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2 text-left text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#008751]/12 ${
          open
            ? 'border-[#008751] bg-white ring-4 ring-[#008751]/12'
            : 'border-[#0C3324]/15 bg-[#F8FAF8] hover:border-[#008751]/45 hover:bg-white'
        }`}
      >
        <span
          className={`truncate ${
            selectedLocation ? 'text-[#0C3324]' : 'text-[#426355]'
          }`}
        >
          {selectedLocation
            ? selectedLocation.name
            : 'All 36 states & Diaspora...'}
        </span>

        <span
          aria-hidden="true"
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-colors ${
            open
              ? 'bg-[#008751] text-white'
              : 'bg-[#ECFDF3] text-[#008751]'
          }`}
        >
          <CaretDown
            weight="bold"
            className={`h-3.5 w-3.5 transition-transform duration-200 ${
              open ? 'rotate-180' : 'rotate-0'
            }`}
          />
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-0 top-full z-40 mt-2 w-full min-w-[260px] overflow-hidden rounded-2xl border border-[#0C3324]/12 bg-white shadow-[0_14px_36px_rgba(12,51,36,0.12)]"
          >
            {/* Filter input */}
            <div className="flex items-center gap-2 border-b border-[#0C3324]/8 bg-[#F8FAF8] px-3 py-2.5">
              <MagnifyingGlass
                weight="bold"
                className="h-3.5 w-3.5 shrink-0 text-[#008751]"
                aria-hidden="true"
              />
              <input
                ref={searchRef}
                type="text"
                value={filter}
                onChange={(event) => {
                  setFilter(event.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Filter state or Diaspora..."
                aria-label="Filter Nigerian state or Diaspora"
                className="w-full min-w-0 bg-transparent text-xs font-medium text-[#0C3324] placeholder:text-[#5C7A6D] focus:outline-none"
              />
              {filter && (
                <button
                  type="button"
                  onClick={() => {
                    setFilter('');
                    setActiveIndex(0);
                    searchRef.current?.focus();
                  }}
                  aria-label="Clear state filter"
                  className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-[#426355] hover:text-[#0C3324]"
                >
                  <X weight="bold" className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Options listbox */}
            <ul
              ref={listRef}
              id={listboxId}
              role="listbox"
              aria-label="Nigerian states and Diaspora"
              className="custom-scrollbar max-h-60 overflow-y-auto p-1.5"
            >
              {showClearRow && (
                <li
                  role="option"
                  aria-selected={false}
                  data-option-index={0}
                  onMouseEnter={() => setActiveIndex(0)}
                  onClick={() => selectOption('')}
                  className={`flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    activeIndex === 0
                      ? 'bg-[#F4F8F5] text-[#0C3324]'
                      : 'text-[#547264]'
                  }`}
                >
                  <span>Clear selection</span>
                  <X weight="bold" className="h-3.5 w-3.5 opacity-70" />
                </li>
              )}

              {filteredLocations.length === 0 ? (
                <li className="px-3 py-5 text-center text-xs font-medium text-[#547264]">
                  No state matched &ldquo;{filter}&rdquo;
                </li>
              ) : (
                filteredLocations.map((loc, idx) => {
                  const optionIndex = idx + (showClearRow ? 1 : 0);
                  const isSelected = loc.code === value;
                  const isActive = optionIndex === activeIndex;

                  return (
                    <li
                      key={loc.code}
                      role="option"
                      aria-selected={isSelected}
                      data-option-index={optionIndex}
                      onMouseEnter={() => setActiveIndex(optionIndex)}
                      onClick={() => selectOption(loc.code)}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition-colors ${
                        isSelected
                          ? 'bg-[#ECFDF3] font-bold text-[#005A35]'
                          : isActive
                            ? 'bg-[#F4F8F5] font-semibold text-[#0C3324]'
                            : 'font-medium text-[#0C3324]'
                      }`}
                    >
                      <span className="truncate">{loc.name}</span>
                      {isSelected && (
                        <Check
                          weight="bold"
                          className="h-4 w-4 shrink-0 text-[#008751]"
                          aria-hidden="true"
                        />
                      )}
                    </li>
                  );
                })
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
