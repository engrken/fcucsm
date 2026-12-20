import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FCUCSM | Client Satisfaction Measurement",
  description: "Filamer Christian University Client Satisfaction Measurement platform.",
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
