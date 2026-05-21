import type { Metadata } from "next";
import { Syne, IBM_Plex_Sans, IBM_Plex_Mono, Bebas_Neue } from "next/font/google";
import "./globals.css";

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  weight: ["400", "600", "700", "800"],
});

const ibmPlex = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-ibm-plex",
  weight: ["400", "500", "600"],
});

const ibmMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-ibm-mono",
  weight: ["400", "500"],
});

const bebas = Bebas_Neue({
  subsets: ["latin"],
  variable: "--font-bebas",
  weight: "400",
});

export const metadata: Metadata = {
  title: {
    default: "iamcockroach — Main Bhi Cockroach",
    template: "%s | iamcockroach",
  },
  description:
    "Anonymous community for India's youth. We survive. We speak. We build. Reclaiming the cockroach label with solidarity.",
  keywords: ["cockroach", "india", "community", "unemployment", "activism", "anonymous"],
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "iamcockroach",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${syne.variable} ${ibmPlex.variable} ${ibmMono.variable} ${bebas.variable} min-h-screen`}
      >
        {children}
      </body>
    </html>
  );
}
