import type { Metadata } from "next";

import { SITE_NAME, SITE_URL } from "@/utils/constants";
import "./globals.css";
import { Toaster } from "sonner";
import ClientThemeProvider from "@/components/shared/ClientThemeProvider";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  title: {
    default: `${SITE_NAME} | Custom Tailoring & African Fashion`,
    template: `%s | ${SITE_NAME}`,
  },

  description:
    "ZiaDeTailor offers custom tailoring, alterations, embroidery, African-inspired fashion, and bespoke garments made for your perfect fit.",

  keywords: [
    SITE_NAME,
    "custom tailor",
    "tailoring",
    "seamstress",
    "fashion designer",
    "bespoke clothing",
    "African fashion",
    "African wear",
    "batakari",
    "jalabia",
    "embroidery",
    "alterations",
    "Columbus Ohio tailor",
  ],

  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} | Custom Tailoring & African Fashion`,
    description:
      "Discover custom tailoring, African-inspired fashion, alterations, embroidery, and bespoke garments by ZiaDeTailor.",
    url: SITE_URL,
    images: [
      {
        url: "/images/logo.jpeg",
        alt: `${SITE_NAME} logo`,
      },
    ],
  },

  robots: {
    index: true,
    follow: true,
  },

  alternates: {
    canonical: SITE_URL,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning className="">
        <Toaster
          position="top-right"
          theme="system"
          duration={5000}
          richColors
          visibleToasts={1}
          closeButton
        />

        <ClientThemeProvider>{children}</ClientThemeProvider>
      </body>
    </html>
  );
}
