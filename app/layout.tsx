import type { Metadata } from "next";
import "./globals.css";

const siteUrl = "https://qetaa-web-production.up.railway.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "QETAA | كل قطعة.. في مكانها",
    template: "%s | QETAA",
  },
  description:
    "منصة متخصصة للعثور على قطع غيار السيارات والهواتف الذكية وطلب توفير القطع غير المتاحة في اليمن.",
  applicationName: "QETAA",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ar_YE",
    url: siteUrl,
    siteName: "QETAA",
    title: "QETAA | كل قطعة.. في مكانها",
    description: "ابحث عن قطع غيار السيارات والهواتف الذكية أو اطلب توفير القطعة التي تحتاجها.",
  },
  twitter: {
    card: "summary",
    title: "QETAA | كل قطعة.. في مكانها",
    description: "منصة قطع غيار السيارات والهواتف الذكية.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
