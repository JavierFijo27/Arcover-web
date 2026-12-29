import { LegalPage } from "@/components/LegalPage";
import { legales } from "@/content/site";

export const metadata = { title: legales.privacidad.titulo };

export default function Privacidad() {
  return <LegalPage pagina={legales.privacidad} />;
}
