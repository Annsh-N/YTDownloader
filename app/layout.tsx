import type { Metadata } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "Veer's Youtube Downloader",
  description: "Download permitted YouTube videos as MP4 files.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
