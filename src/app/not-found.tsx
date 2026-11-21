import { SearchX } from "lucide-react";
import { Logo } from "@/components/logo";
import { LinkButton } from "@/components/ui";
import { t } from "@/i18n";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-4 py-10 text-center">
      <div>
        <div className="mb-8 flex justify-center"><Logo /></div>
        <span className="mx-auto mb-5 grid size-20 place-items-center rounded-3xl bg-brand-50 text-brand-600"><SearchX className="size-10" /></span>
        <h1 className="text-3xl font-black">{t.common.notFoundTitle}</h1>
        <p className="mx-auto mt-2 max-w-sm text-muted">{t.common.notFoundBody}</p>
        <div className="mt-7 flex justify-center gap-3">
          <LinkButton href="/">{t.common.goHome}</LinkButton>
          <LinkButton href="/products" variant="outline">{t.nav.market}</LinkButton>
        </div>
      </div>
    </div>
  );
}
