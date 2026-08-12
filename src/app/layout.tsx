import type { Metadata } from "next";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "負けヒロインが多すぎる！| キャラ生成・ステージ生成",
  description:
    "Makehiroine game prototype - character generation and stage generation interface (MVC, serverless-ready)."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
