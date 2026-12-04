import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Syne } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const syne = Syne({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["700", "800"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
    { media: "(prefers-color-scheme: light)", color: "#f4f4f6" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://korta-five.vercel.app"),
  title: "KORTA — By CJTP Systems | Gestión & Fidelización para Barberías",
  description:
    "Escanea, guarda tu corte, acumula sellos y recibe recordatorios sin instalar aplicaciones. Desarrollado por CJTP Systems.",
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
      className={`${jakarta.variable} ${syne.variable} antialiased`}
    >
      <body className="min-h-dvh w-full overflow-x-clip flex flex-col selection:bg-amber-500/30">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
