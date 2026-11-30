import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Arrivo — Predictable Campus & Last-Mile Transit",
  description:
    "Real-time intra-campus shuttle tracking, stop-level crowd signals, bunching prevention, and fair-fare last-mile transparency for LPU.",
  icons: {
    icon: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-slate-900 font-sans antialiased selection:bg-blue-100 selection:text-blue-900">
        {children}
      </body>
    </html>
  );
}
