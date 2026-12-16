"use client";

export function ThemeSwitch() {
  return (
    <button
      type="button"
      data-emphasis="quiet"
      onClick={() => {
        const theme = document.querySelector("af-theme");
        if (theme === null) return;
        const nextName = theme.getAttribute("name") === "dark" ? "light" : "dark";
        theme.setAttribute("name", nextName);
      }}
    >
      Switch light and dark
    </button>
  );
}
