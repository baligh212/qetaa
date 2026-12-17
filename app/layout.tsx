import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "QETAA | كل قطعة.. في مكانها",
    template: "%s | QETAA",
  },
  description:
    "منصة متخصصة للعثور على قطع غيار السيارات والهواتف الذكية وطلب توفير القطع غير المتاحة.",
  applicationName: "QETAA",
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
