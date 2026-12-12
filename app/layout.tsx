import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CineAI Studio — AI Filmmaking",
  description: "Turn your ideas into cinematic stories, images and videos."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
