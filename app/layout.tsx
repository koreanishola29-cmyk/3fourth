import type { Metadata } from "next";
import "./globals.css";
import HomeButton from "./components/HomeButton";

export const metadata: Metadata = {
  title: "3FOURTH | JAMB CBT",
  description: "Prepare smarter for JAMB with 3FOURTH.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <HomeButton />
      </body>
    </html>
  );
}
