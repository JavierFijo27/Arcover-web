import { LegalPage } from "@/components/LegalPage";
import { legales } from "@/content/site";

export const metadata = { title: legales.cookies.titulo };

export default function Cookies() {
  return <LegalPage pagina={legales.cookies} />;
}
