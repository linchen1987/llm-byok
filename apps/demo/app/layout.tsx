import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LLM BYOK Demo",
  description: "Bring Your Own Key — @link1987/llm-byok + Vercel AI SDK",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
