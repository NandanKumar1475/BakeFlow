import { ui } from "./locale";
import React, { useState } from "react";
import { Moon, Sun } from "lucide-react";

// Standalone file exports and privacy settings can block browser storage.
const body = document.body;
try {
  body.classList.toggle("night", localStorage.theme === "dark");
} catch {
  // Keep a usable in-memory switch.
}

export function ThemeButton({ compact = false, hi = false }) {
  const [dark, setDark] = useState(() => body.classList.contains("night"));
  const label = hi
    ? dark
      ? "लाइट मोड"
      : "डार्क मोड"
    : ui(dark ? "Light" : "Dark");
  const Icon = dark ? Sun : Moon;
  return (
    <button
      type="button"
      className={compact ? "themeSwitch" : "themeText"}
      aria-label={label}
      title={label}
      onClick={() => {
        const next = body.classList.toggle("night");
        setDark(next);
        try {
          localStorage.theme = next ? "dark" : "light";
        } catch {
          // The preference lasts for this page only.
        }
      }}
    >
      {compact ? <Icon size={18} aria-hidden /> : label}
    </button>
  );
}
