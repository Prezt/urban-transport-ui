import "./globals.css";
import type { ReactNode } from "react";
import { Providers } from "@/ui/providers";

export const metadata = { title: "METRO BUILDER" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
