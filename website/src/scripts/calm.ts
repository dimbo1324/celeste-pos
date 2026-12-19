/** The "Less motion" button: keeps the choice and starts the page again in place. */
export function initCalm(): void {
  for (const button of document.querySelectorAll("[data-calm]")) {
    button.addEventListener("click", () => {
      try {
        if (document.documentElement.classList.contains("calm")) {
          localStorage.removeItem("celeste-motion");
        } else localStorage.setItem("celeste-motion", "calm");
      } catch {
        return;
      }
      location.reload();
    });
  }
}
