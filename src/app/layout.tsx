import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { PwaRegister } from "@/components/layout/PwaRegister";
import { SoftwareTranslator } from "@/components/i18n/SoftwareTranslator";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "MyPrepMaster — Learn • Practice • Achieve | MPSC Group B & Group C Platform",
  description:
    "Your complete bilingual (English & Marathi) preparation partner for MPSC Group B, Group C, STI, PSI, ASO & Maharashtra Government Exams.",
  manifest: "/manifest.json",
  applicationName: "MyPrepMaster",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MyPrepMaster",
  },
};

export const viewport: Viewport = {
  themeColor: "#7a0d27",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${devanagari.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#faf6f2] text-[#1f1216]">
        <PwaRegister />
        <SoftwareTranslator />
        {children}
      </body>
    </html>
  );
}
