import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CSM Portal | Client Satisfaction & Quality Management",
  description: "A configurable client satisfaction and quality management platform for organizations.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
