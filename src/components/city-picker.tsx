import { useEffect, useRef, useState } from "react";
import { searchCities } from "@/lib/actions";
import type { CityHit } from "@/lib/bazi/types";
import type { Locale } from "@/lib/i18n";
import { findLocalExactPlace, localizePlaceHit as localizeCityHit, needsTimezone, resolveCityTimezone, searchLocalPlaces } from "@/lib/geo/city-search";

type PickerProps = {
  id: string;
  label: string;
  placeholder: string;
  optional?: boolean;
  optionalLabel: string;
  popularLabel: string;
  locale: Locale;
  value?: CityHit | null;
  onSelect: (city: CityHit | null) => void;
  onQueryChange?: (query: string) => void;
  invalid?: boolean;
  errorMessage?: string;
};

/**
 * Birthplace picker.
 * Owner 2026-10-08: typing felt stuck. Root causes fixed here:
 *  - the input text is never rewritten while the visitor is typing (exact matches
 *    are confirmed silently and the label is normalised only on blur/selection);
 *  - IME composition (iPhone 注音/拼音) does not trigger searches mid-composition;
 *  - stale responses are discarded and repeated queries are cached.
 */
export function CityPicker({
  id,
  label,
  placeholder,
  optional = false,
  optionalLabel,
  popularLabel,
  locale,
  value = null,
  onSelect,
  onQueryChange,
  invalid = false,
  errorMessage,
}: PickerProps) {
  const [query, setQuery] = useState(value?.display ?? "");
  const [hits, setHits] = useState<CityHit[]>([]);
  const [selected, setSelected] = useState<CityHit | null>(value);
  const [completedSearch, setCompletedSearch] = useState<{ query: string; locale: Locale } | null>(null);
  const [resolving, setResolving] = useState(false);
  const [tzError, setTzError] = useState(false);
  const [open, setOpen] = useState(false);
  const focused = useRef(false);
  const commitSeq = useRef(0);
  const composing = useRef(false);
  const requestSeq = useRef(0);
  const listId = `${id}-results`;
  const errorId = `${id}-error`;
  const optionalToken = optionalLabel.trim().toLowerCase();
  const showOptionalLabel = optional
    && Boolean(optionalToken)
    && !label.toLowerCase().includes(optionalToken);

  const copy = locale === "en"
    ? { searching: "Searching places…", none: "No match yet — try the town name in English or a nearby city.", confirmed: "Confirmed", resolving: "Confirming time zone…", tzFailed: "Could not confirm this place’s time zone. Please select a matching city or try again before generating your chart." }
    : locale === "zh-Hans"
      ? { searching: "正在搜索地点…", none: "暂时没有找到，可试试英文地名或附近城镇。", confirmed: "已确认", resolving: "正在确认时区…", tzFailed: "无法确认地点时区，请选择匹配城市或重试后再生成命盘。" }
      : { searching: "正在搜尋地點…", none: "暫時沒有找到，可試試英文地名或附近城鎮。", confirmed: "已確認", resolving: "正在確認時區…", tzFailed: "無法確認地點時區，請選擇匹配城市或重試後再生成命盤。" };

  useEffect(() => {
    const localized = value ? localizeCityHit(value, locale) : null;
    setSelected(localized);
    // Parent echoes of a cleared or silently matched value must not replace active typing.
    if (!focused.current) setQuery(localized?.display ?? "");
    if (value && localized && localized.display !== value.display) onSelect(localized);
  }, [locale, value?.display, value?.latitude, value?.longitude]);

  function closeResults() {
    focused.current = false;
    setOpen(false);
    ++requestSeq.current;
    setCompletedSearch(null);
    setHits([]);
  }

  useEffect(() => () => { ++requestSeq.current; ++commitSeq.current; }, []);

  async function commit(city: CityHit, rewriteText: boolean) {
    const seq = ++commitSeq.current;
    closeResults();
    setTzError(false);
    let ready: CityHit | null = city;
    if (needsTimezone(city)) {
      setResolving(true);
      ready = await resolveCityTimezone(city).catch(() => null);
      if (seq !== commitSeq.current) return;
      setResolving(false);
    }
    if (!ready) {
      setTzError(true);
      setSelected(null);
      onSelect(null);
      return;
    }
    setSelected(ready);
    if (rewriteText) {
      setQuery(ready.display);
      onQueryChange?.(ready.display);
    }
    setHits([]);
    onSelect(ready);
  }

  function commitBestAvailable() {
    const q = query.trim();
    // Only an unambiguous offline place may be committed without the visitor
    // picking from the dropdown. A remote row is never silently confirmed.
    const pick = findLocalExactPlace(q);
    if (pick) {
      void commit(localizeCityHit(pick, locale), true);
      return;
    }
    if (!optional && q) setTzError(true);
  }

  function runSearch(raw: string) {
    if (!focused.current) return;
    const q = raw.trim();
    const seq = ++requestSeq.current;
    if (q.length < 2) {
      setHits([]);
      setCompletedSearch(null);
      return;
    }
    setCompletedSearch(null);
    // Local-first: the offline gazetteer answers instantly. The remote merge below can take up to its
    // 6s timeout when Open-Meteo / Photon are slow or unreachable (e.g. from mainland China), and must
    // never hold the offline results back.
    const instant = searchLocalPlaces(q);
    if (instant.length) setHits(instant.map((city) => localizeCityHit(city, locale)));
    // Confirm an exact match silently only when the offline gazetteer names it
    // unambiguously ("Sydney" -> Sydney, Australia). Remote rows are never
    // silently confirmed: the same name can be another country's city.
    const localExact = findLocalExactPlace(q);
    if (localExact && !needsTimezone(localExact)) {
      const hit = localizeCityHit(localExact, locale);
      setSelected(hit);
      onSelect(hit);
    }
    void searchCities({ data: q })
      .then((rows) => {
        if (seq !== requestSeq.current) return;
        const localized = rows.map((city) => localizeCityHit(city, locale));
        setHits(localized);
      })
      .catch(() => {
        if (seq === requestSeq.current) setHits(instant.map((city) => localizeCityHit(city, locale)));
      })
      .finally(() => {
        if (seq === requestSeq.current) setCompletedSearch({ query: q, locale });
      });
  }

  useEffect(() => {
    if (composing.current || !focused.current) return;
    const q = query.trim();
    if (selected && selected.display === q) return;
    const timer = window.setTimeout(() => runSearch(q), 320);
    return () => window.clearTimeout(timer);
  }, [locale, query]); // eslint-disable-line react-hooks/exhaustive-deps

  // An untouched pending query also has zero hits during debounce. Announce no
  // matches only after this exact query in this locale has actually finished.
  const currentQuery = query.trim();
  const mayShowFeedback = open && !composing.current && !selected && currentQuery.length >= 2 && hits.length === 0;
  const isCurrentSearchComplete = completedSearch?.query === currentQuery && completedSearch.locale === locale;
  const showSearching = mayShowFeedback && !isCurrentSearchComplete;
  const showEmpty = mayShowFeedback && isCurrentSearchComplete;
  const tzErrorId = `${id}-tz-error`;
  const emptyId = `${id}-empty`;
  const describedBy = [
    invalid && errorMessage ? errorId : null,
    tzError ? tzErrorId : null,
    showEmpty ? emptyId : null,
  ].filter(Boolean).join(" ") || undefined;

  return (
    <div className="relative" data-city-picker onBlur={(event) => {
      if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
      if (!selected) commitBestAvailable();
      closeResults();
    }}>
      <label htmlFor={id} className="mb-2 block text-sm text-ink-soft">
        {label}
        {showOptionalLabel ? <span className="ml-2 text-xs text-ink-mute">{optionalLabel}</span> : null}
      </label>
      <input
        id={id}
        value={query}
        placeholder={placeholder}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="search"
        inputMode="search"
        role="combobox"
        aria-autocomplete="list"
        aria-controls={listId}
        aria-expanded={open && hits.length > 0}
        aria-invalid={invalid || tzError || undefined}
        aria-describedby={describedBy}
        className={`h-12 w-full rounded-md border bg-cream px-4 text-base outline-none transition focus:border-cinnabar ${invalid || tzError ? "border-cinnabar" : "border-line"}`}
        onFocus={() => {
          focused.current = true;
          setOpen(true);
          if (selected) return;
          if (query.trim().length >= 2) { runSearch(query); return; }
          const seq = ++requestSeq.current;
          void searchCities({ data: "" })
            .then((rows) => { if (seq === requestSeq.current) setHits(rows.map((city) => localizeCityHit(city, locale))); })
            .catch(() => { if (seq === requestSeq.current) setHits([]); });
        }}
        onCompositionStart={() => {
          composing.current = true;
          ++requestSeq.current;
          setCompletedSearch(null);
        }}
        onCompositionEnd={(e) => {
          composing.current = false;
          setQuery(e.currentTarget.value);
          onQueryChange?.(e.currentTarget.value);
          runSearch(e.currentTarget.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") closeResults();
          if (e.key === "Enter" && !composing.current) {
            e.preventDefault();
            if (!selected) commitBestAvailable();
            closeResults();
          }
        }}
        onChange={(e) => {
          ++requestSeq.current;
          ++commitSeq.current;
          focused.current = true;
          setOpen(true);
          setResolving(false);
          setHits([]);
          setCompletedSearch(null);
          setQuery(e.target.value);
          onQueryChange?.(e.target.value);
          setTzError(false);
          if (selected) {
            setSelected(null);
            onSelect(null);
          }
        }}
      />
      {selected && !hits.length ? (
        <p className="mt-2 text-xs text-ink-mute" data-city-confirmed>{copy.confirmed}：{selected.display} · {selected.timezone}</p>
      ) : null}
      {showSearching || resolving ? <p className="mt-2 text-xs text-ink-mute" role="status">{resolving ? copy.resolving : copy.searching}</p> : null}
      {showEmpty ? <p id={emptyId} className="mt-2 text-xs text-cinnabar" role="status">{copy.none}</p> : null}
      {tzError ? <p id={tzErrorId} role="alert" className="mt-2 text-sm text-cinnabar">{copy.tzFailed}</p> : null}
      {invalid && errorMessage ? <p id={errorId} role="alert" className="mt-2 text-sm text-cinnabar">{errorMessage}</p> : null}
      {open && hits.length ? (
        <div id={listId} role="listbox" aria-label={query.trim().length < 2 ? popularLabel : label} className="relative z-10 mt-1 max-h-48 w-full overflow-auto overscroll-contain rounded-md border border-line bg-cream shadow-xl">
          {query.trim().length < 2 ? (
            <p className="border-b border-line/60 px-4 py-2 text-xs tracking-[0.16em] text-ink-mute">{popularLabel}</p>
          ) : null}
          {hits.map((city) => (
            <button
              key={`${city.display}-${city.latitude}-${city.longitude}`}
              type="button"
              role="option"
              aria-selected={selected?.display === city.display}
              className="block min-h-[48px] w-full border-b border-line/60 px-4 py-3 text-left text-[15px] last:border-0 hover:bg-paper"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => void commit(city, true)}
            >
              <span className="block text-ink">{city.display}</span>
              {city.timezone ? <span className="mt-1 block text-xs text-ink-mute">{city.timezone}</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
