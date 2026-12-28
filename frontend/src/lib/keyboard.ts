/** El teclado del celular tapa la página sin achicarla. Se mide una sola vez
 *  para toda la app: `--kb` es cuánto tapa abajo, y las hojas (`ui/Modal`) se
 *  apoyan en eso para que el botón de guardar quede siempre a la vista. */
export function watchKeyboard(): void {
  const v = window.visualViewport;
  const root = document.documentElement;
  if (!v) return;
  let height = 0;
  const fit = () => {
    // Con zoom de pellizco el viewport también se achica, y no es el teclado.
    const zoomed = v.scale > 1.01;
    const covered = zoomed ? 0 : Math.max(0, Math.round(window.innerHeight - v.height - v.offsetTop));
    root.style.setProperty("--kb", `${covered}px`);
    if (v.height === height) return;
    height = v.height;
    // Ya con el lugar nuevo, el campo en uso tiene que quedar a la vista.
    requestAnimationFrame(() => {
      const el = document.activeElement;
      if (covered > 120 && el?.matches("input, textarea")) el.scrollIntoView({ block: "nearest" });
    });
  };
  fit();
  v.addEventListener("resize", fit);
  v.addEventListener("scroll", fit);
}
