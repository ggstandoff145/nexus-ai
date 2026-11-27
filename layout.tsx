import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "NEXUS AI", description: "Your intelligent workspace" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body>{children}</body></html>;
}