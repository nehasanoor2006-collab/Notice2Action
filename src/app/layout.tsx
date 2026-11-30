import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NOTICE2ACTION — Personal Opportunity Application Agent",
  description:
    "Convert scholarship, internship, fellowship, and competition notices into personalized, evidence-backed application workflows.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-[#0B192C] antialiased">
        {children}
      </body>
    </html>
  );
}
