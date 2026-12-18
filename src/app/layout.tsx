import type { Metadata, Viewport } from "next";
import { Outfit, Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const outfit = Outfit({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
});

const playfair = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#070709" },
    { media: "(prefers-color-scheme: light)", color: "#f6f6f8" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://korta-five.vercel.app"),
  title: "KORTA — By CJTP Systems | Fidelización QR & Recordatorios para Barberías",
  description:
    "Escanea, guarda tu corte, acumula sellos y recibe recordatorios automáticos sin instalar aplicaciones. Desarrollado por CJTP Systems.",
  icons: {
    icon: "/korta-icon.png",
    apple: "/korta-icon.png",
  },
  openGraph: {
    title: "KORTA — By CJTP Systems",
    description:
      "Sistema inteligente de fidelización QR y recordatorios automáticos para barberías.",
    images: [
      {
        url: "/korta-og.png",
        width: 1024,
        height: 1024,
        alt: "KORTA — By CJTP Systems",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "KORTA — By CJTP Systems",
    description:
      "Sistema inteligente de fidelización QR y recordatorios automáticos para barberías.",
    images: ["/korta-og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      data-theme="dark"
      suppressHydrationWarning
      className={`${jakarta.variable} ${outfit.variable} ${playfair.variable} antialiased`}
    >
      <body className="min-h-dvh w-full overflow-x-clip flex flex-col selection:bg-amber-500/30">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
