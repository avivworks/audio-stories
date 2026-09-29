import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Audio Stories",
  description: "Parent-approved interactive audio stories for young children.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
