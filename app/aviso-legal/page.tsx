import { LegalPage } from "@/components/LegalPage";
import { legales } from "@/content/site";

export const metadata = { title: legales.avisoLegal.titulo };

export default function AvisoLegal() {
  return <LegalPage pagina={legales.avisoLegal} />;
}
