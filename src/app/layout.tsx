import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://hatim.pikselai.com"),
  title: "Hatim Okuma Takvimi • Dönüşümlü Grup Takip",
  description:
    "Kişiye özel başlangıç cüzüyle 30 günlük dönüşümlü hatim, cüz/sayfa paylaşımı ve sure takip sistemi.",
  openGraph: {
    type: "website",
    locale: "tr_TR",
    url: "https://hatim.pikselai.com",
    siteName: "Hatim Okuma Takvimi",
    title: "Hatim Okuma Takvimi • Dönüşümlü Grup Takip",
    description:
      "Grubunuzla hatim odası kurun, kısa linkle katılın, cüz ve sayfaları gün gün kalıcı takip edin.",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "HatimTakip",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#113821",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased overflow-x-clip w-full max-w-[100vw]`}
    >
      <body className="min-h-full flex flex-col bg-[#FAF9F5] text-[#14261C] overflow-x-clip w-full max-w-[100vw]">
        {children}
      </body>
    </html>
  );
}
