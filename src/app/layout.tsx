import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CSM Portal | Client Satisfaction Measurement",
  description: "An institutional Client Satisfaction Measurement system for service feedback, reporting, and improvement.",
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
