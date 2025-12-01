import "./../styles/globals.css";
import { ReactNode } from "react";
import { ThemeProvider } from "next-themes";

export const metadata = { title: "G-Intellect OS", description: "Your autonomous intelligence system." };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="light">{children}</ThemeProvider>
      </body>
    </html>
  );
}
