/* Tabella d'esempio in alto: passa all'istante fra file originale e file pulito, senza dissolvenze. */
(() => {
  const sheet = document.getElementById("sheet");
  const button = document.getElementById("sheet-toggle");
  if (!sheet || !button) return;
  const it = document.documentElement.lang === "it";
  const labels = it ? { raw: "Mostra il file pulito", clean: "Mostra l'originale" } : { raw: "Show cleaned", clean: "Show original" };
  const set = (clean) => {
    sheet.classList.toggle("clean", clean);
    sheet.querySelectorAll(".fixed").forEach((cell) => { cell.textContent = clean ? cell.dataset.clean : cell.dataset.raw; });
    button.setAttribute("aria-pressed", String(clean));
    button.textContent = clean ? labels.clean : labels.raw;
  };
  button.addEventListener("click", () => set(!sheet.classList.contains("clean")));
  set(true);
})();
