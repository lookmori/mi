import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MinIO 文件管理器",
  description: "在线文件管理系统",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="bg-gray-50">{children}</body>
    </html>
  );
}
