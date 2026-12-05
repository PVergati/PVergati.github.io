// The example table in the opening: shows the raw export, then sorts itself once; the button switches back and forth.
(() => {
  const sheet = document.getElementById("sheet");
  const toggle = document.getElementById("sheet-toggle");
  if (!sheet || !toggle) return;
  const labels = document.documentElement.lang === "it"
    ? { clean: "Mostra il risultato", raw: "Mostra l’originale" }
    : { clean: "Show cleaned", raw: "Show original" };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const duplicates = sheet.querySelectorAll("tr.dup");
  let hideTimer;

  const show = (clean) => {
    clearTimeout(hideTimer);
    if (!clean) duplicates.forEach((row) => row.classList.remove("gone"));
    else hideTimer = setTimeout(() => duplicates.forEach((row) => row.classList.add("gone")), reduce ? 0 : 1000);
    sheet.classList.toggle("clean", clean);
    toggle.setAttribute("aria-pressed", String(clean));
    toggle.textContent = clean ? labels.raw : labels.clean;
    sheet.querySelectorAll("[data-clean]").forEach((cell) => {
      const next = clean ? cell.dataset.clean : cell.dataset.raw;
      if (reduce) { cell.textContent = next; return; }
      cell.style.opacity = "0";
      setTimeout(() => { cell.textContent = next; cell.style.opacity = "1"; }, 250);
    });
  };

  toggle.textContent = labels.clean;
  toggle.addEventListener("click", () => show(!sheet.classList.contains("clean")));
  setTimeout(() => show(true), reduce ? 0 : 1400);
})();
