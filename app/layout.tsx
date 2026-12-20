import type { Metadata } from "next";
import "@fontsource/pixelify-sans/latin-700.css";
import "@fontsource/vt323/latin-400.css";
import "./globals.css";
import "./story.css";
import "./team.css";
import "./title.css";

export const metadata: Metadata = {
  title: "Pipe Dreams",
  description: "Run a neighborhood sprinkler repair business.",
  icons: { icon: "/assets/ui/item6.png" },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
