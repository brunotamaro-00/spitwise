import { setLocale } from "@/i18n";

// Los tests esperan los textos en castellano. Sin esto dependerían del huso
// horario de la máquina que los corre. Los de inglés lo cambian ellos mismos.
setLocale("es");
