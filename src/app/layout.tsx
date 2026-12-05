import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/lib/cart";
import { CartDrawer, CartToast } from "@/components/cart";

const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  variable: "--font-ibm-plex-arabic",
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#070b0e",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "مطابخ الشويمي | تصاميم معمارية فاخرة ومطابخ خشبية",
  description:
    "مطابخ فاخرة تُصنع بحرفية استثنائية لمنزلك العصري. خبرة ٢٤ عاماً وضمان ١٥ سنة حقيقي مع تصنيع بماكينات إيطالية وخامات أوروبية 100%.",
  keywords: [
    "مطابخ الشويمي",
    "مطابخ مودرن",
    "دريسينج روم",
    "خشب طبيعي",
    "تصميم مطابخ 3D",
    "المنصورة",
    "المحلة",
    "سمنود",
  ],
  authors: [{ name: "Al Shewimy Kitchens" }],
  icons: {
    icon: [
      { url: "/favicon-32x32.png?v=4", sizes: "32x32", type: "image/png" },
      { url: "/favicon-48x48.png?v=4", sizes: "48x48", type: "image/png" },
      { url: "/images/logo.png?v=4", type: "image/png" },
      { url: "/favicon.ico?v=4", sizes: "32x32" },
    ],
    apple: [
      { url: "/apple-touch-icon.png?v=4", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/favicon-32x32.png?v=4",
  },
  openGraph: {
    title: "مطابخ الشويمي | Al Shewimy Kitchens",
    description: "مطابخ فاخرة تُصنع بحرفية استثنائية لمنزلك العصري.",
    locale: "ar_EG",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      data-scroll-behavior="smooth"
      className={`${ibmPlexSansArabic.variable} scroll-smooth`}
    >
      <head>
        <link rel="icon" href="/favicon-32x32.png?v=4" sizes="32x32" type="image/png" />
        <link rel="icon" href="/favicon-48x48.png?v=4" sizes="48x48" type="image/png" />
        <link rel="icon" href="/images/logo.png?v=4" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=4" />
      </head>
      <body className="min-h-screen flex flex-col font-sans bg-surface text-on-surface antialiased selection:bg-secondary-container selection:text-on-secondary-container">
        <CartProvider>
          {children}
          <CartDrawer />
          <CartToast />
        </CartProvider>
      </body>
    </html>
  );
}
