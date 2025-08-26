import type { Metadata } from "next";
import { NextSSRPlugin } from "@uploadthing/react/next-ssr-plugin";
import { extractRouterConfig } from "uploadthing/server";
import { ourFileRouter } from "@/app/api/uploadthing/core";
import ConvexProvider from "./ConvexProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "STEVEN FROM NORWICH.",
  description: "STEVEN FROM NORWICH.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <NextSSRPlugin routerConfig={extractRouterConfig(ourFileRouter)} />
        <ConvexProvider>{children}</ConvexProvider>
      </body>
    </html>
  );
}
