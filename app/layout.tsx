import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Archivo_Black, Mukta, Space_Grotesk } from "next/font/google";
import { I18nProvider } from "@/components/i18n/i18n-provider";
import "./globals.css";

const archivoBlack = Archivo_Black({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-archivo-black",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const mukta = Mukta({
  subsets: ["devanagari", "latin"],
  weight: ["400", "600", "800"],
  variable: "--font-mukta",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Chaupal · चौपाल", template: "%s · Chaupal" },
  description:
    "A voice-first companion for elders. Speak in Hindi or English to play chess with family, draw rangoli and share moments — nothing leaves without your say.",
  applicationName: "Chaupal",
  icons: { icon: "/chaupal-mark.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${archivoBlack.variable} ${spaceGrotesk.variable} ${mukta.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ClerkProvider>
          <I18nProvider>{children}</I18nProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
