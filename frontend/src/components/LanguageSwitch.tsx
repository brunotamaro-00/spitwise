import { Languages } from "lucide-react";

import Button from "@/components/ui/Button";
import { chooseLocale, t, useLocale } from "@/i18n";

/** Pasa al otro idioma. El idioma sale solo del país; esto es para quien
 *  prefiere el otro, y por eso está escrito en ese otro idioma. */
export default function LanguageSwitch({ className, disabled }: {
  className?: string;
  disabled?: boolean;
}) {
  const other = useLocale() === "es" ? "en" : "es";
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={className}
      disabled={disabled}
      lang={other}
      aria-label={t.language.switchLabel}
      onClick={() => chooseLocale(other)}
    >
      <Languages size={18} strokeWidth={2} aria-hidden="true" />
      {t.language.switchTo}
    </Button>
  );
}
