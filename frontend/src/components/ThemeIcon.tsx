import type { Theme } from "../theme";

export default function ThemeIcon({ theme }: { theme: Theme }) {
  return (
    <svg className={`theme-icon theme-icon-${theme}`} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false">
      {theme === "light" ? (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </>
      ) : theme === "dark" ? (
        <path d="M20.9 13.1A9 9 0 0 1 10.9 3.1a9 9 0 1 0 10 10Z" />
      ) : (
        <>
          <rect x="5" y="7" width="14" height="13" rx="3" />
          <path d="M12 7V3m-2 0h4M2 11v5m20-5v5M9 11v2m6-2v2m-6 3h6" />
        </>
      )}
    </svg>
  );
}
