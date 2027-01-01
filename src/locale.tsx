import React from "react";
import words from "./translations.json";
const table: Record<string, string[]> = words;
export let locale = "en";
const key = "desk-lang";
try {
  const saved = localStorage.getItem(key);
  if (saved === "hi" || saved === "mr") locale = saved;
} catch {}
document.documentElement.lang = locale;
export function changeLocale(value: string, remember = true) {
  if (!["en", "hi", "mr"].includes(value)) return;
  locale = value;
  document.documentElement.lang = value;
  if (remember)
    try {
      localStorage.setItem(key, value);
    } catch {}
  window.dispatchEvent(new Event("icing-language"));
}
export function ui(s: string) {
  if (locale === "en" || !s || typeof s !== "string") return s;
  if (s.startsWith("Error: ")) return ui(s.slice(7));
  const k = s.trim().replace(/\s+/g, " ");
  if (!Object.hasOwn(table, k)) return s;
  return s.replace(
    /\S[\s\S]*\S|\S/,
    () => table[k][locale === "hi" ? 0 : 1] || k,
  );
}
export function Languages({ demo = false, dashboard = false } = {}) {
  return (
    <select
      className="localePicker"
      value={locale}
      aria-label={dashboard ? "Dashboard language" : "Language / भाषा"}
      onChange={(e) => changeLocale(e.target.value, !demo)}
    >
      <option value="en" lang="en">
        English
      </option>
      <option value="hi" lang="hi">
        हिन्दी
      </option>
      <option value="mr" lang="mr">
        मराठी
      </option>
    </select>
  );
}
