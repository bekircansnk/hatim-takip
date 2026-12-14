import type { Metadata } from "next";
import { EvradTemplateSelector } from "@/components/evrad/EvradTemplateSelector";

export const metadata: Metadata = {
  title: "Büyük Cevşen & Evrâd-Ezkâr Paylaşımı • HatimTakip",
  description:
    "Büyük Cevşen tam hatmi, 100 Bab Cevşen, Sekîne, Delâilü'n-Nûr, Salât-ı Tefriciye, Yâsîn ve Risale-i Nur okuma gruplarını tek linkte paylaşın.",
  openGraph: {
    type: "website",
    locale: "tr_TR",
    url: "https://hatim.pikselai.com/evrad",
    siteName: "HatimTakip",
    title: "Büyük Cevşen & Evrâd-Ezkâr Paylaşımı",
    description:
      "Hazır evrad programlarıyla grup odası açın, bab ve adet kırılımlarını tek WhatsApp bağlantısında paylaşın.",
  },
};

export default function EvradHomePage() {
  return <EvradTemplateSelector />;
}
