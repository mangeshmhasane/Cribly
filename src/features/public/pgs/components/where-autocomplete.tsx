"use client";

import { useId, useMemo, useState } from "react";

type WhereAutocompleteProps = {
  name: string;
  defaultValue?: string;
  placeholder?: string;
  className?: string;
  suggestions?: string[];
};

const defaultWhereSuggestions = [
  "Mumbai",
  "Bengaluru",
  "Pune",
  "Hyderabad",
  "Delhi NCR",
  "Chennai",
  "Gurgaon",
  "Noida",
  "Ahmedabad",
  "Andheri",
  "Koramangala",
  "Hinjewadi",
  "Gachibowli",
  "Madhapur",
  "Hitech City",
  "Kondapur",
  "Whitefield",
  "Electronic City",
  "Near college",
  "Near office",
  "Near metro station",
  "Near IT park",
];

export function WhereAutocomplete({
  name,
  defaultValue = "",
  placeholder,
  className,
  suggestions: providedSuggestions,
}: WhereAutocompleteProps) {
  const listboxId = useId();
  const [value, setValue] = useState(defaultValue);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const whereSuggestions = useMemo(
    () =>
      Array.from(
        new Set([
          ...(providedSuggestions?.filter((suggestion) => suggestion.trim().length > 0) ?? []),
          ...defaultWhereSuggestions,
        ]),
      ),
    [providedSuggestions],
  );

  const suggestions = useMemo(() => {
    const query = value.trim().toLowerCase();
    const matches = query
      ? whereSuggestions.filter((suggestion) =>
          suggestion.toLowerCase().includes(query),
        )
      : whereSuggestions.slice(0, 8);

    return matches.slice(0, 8);
  }, [value, whereSuggestions]);

  function chooseSuggestion(suggestion: string) {
    setValue(suggestion);
    setIsOpen(false);
    setActiveIndex(0);
  }

  return (
    <div className="relative w-full">
      <input
        name={name}
        value={value}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen && suggestions.length > 0}
        aria-controls={listboxId}
        className={`w-full ${className ?? ""}`}
        placeholder={placeholder}
        onChange={(event) => {
          setValue(event.target.value);
          setIsOpen(true);
          setActiveIndex(0);
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => {
          window.setTimeout(() => setIsOpen(false), 120);
        }}
        onKeyDown={(event) => {
          if (!isOpen || suggestions.length === 0) {
            return;
          }

          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActiveIndex((index) => (index + 1) % suggestions.length);
          }

          if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex((index) =>
              index === 0 ? suggestions.length - 1 : index - 1,
            );
          }

          if (event.key === "Enter") {
            event.preventDefault();
            chooseSuggestion(suggestions[activeIndex]);
            event.currentTarget.form?.requestSubmit();
          }

          if (event.key === "Escape") {
            setIsOpen(false);
          }
        }}
      />

      {isOpen && suggestions.length > 0 ? (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+0.35rem)] z-50 overflow-hidden rounded-md border bg-background text-sm text-foreground shadow-lg"
        >
          {suggestions.map((suggestion, index) => (
            <button
              key={suggestion}
              type="button"
              role="option"
              aria-selected={activeIndex === index}
              className={
                activeIndex === index
                  ? "block w-full bg-accent px-3 py-2 text-left text-accent-foreground"
                  : "block w-full px-3 py-2 text-left hover:bg-accent hover:text-accent-foreground"
              }
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(event) => {
                event.preventDefault();
                chooseSuggestion(suggestion);
              }}
            >
              {suggestion}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
