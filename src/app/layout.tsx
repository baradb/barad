import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ClickSound } from "@/components/ClickSound";
import { CursorAura } from "@/components/CursorAura";
import { DeepFooter } from "@/components/DeepFooter";
import { Header } from "@/components/Header";
import { NowPlaying } from "@/components/NowPlaying";
import { PixelBackground } from "@/components/PixelBackground";
import { site } from "@/data/site";

const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f2e8" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1014" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://baradbadri.com"),
  title: { default: site.name, template: `%s · ${site.name}` },
  description: `${site.name}: mechanical engineering student at Waterloo: projects, experience and interests.`,
  alternates: { canonical: "/" },
  openGraph: {
    title: site.name,
    description: `${site.name}: mechanical engineering student at Waterloo: projects, experience and interests.`,
    type: "website",
    url: "https://baradbadri.com",
    siteName: site.name,
  },
};

// Runs before paint: apply the theme so there is no flash. Dark is the default;
// only an explicit saved 'light' choice switches to light.
const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(t!=='light'){document.documentElement.classList.add('dark');}}catch(e){document.documentElement.classList.add('dark');}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // The pre-paint script adds `dark` here before React loads, hence the suppression.
    <html lang="en" className={`${display.variable} ${mono.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only rounded-lg bg-accent px-4 py-2 text-sm font-medium text-on-accent focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
        >
          Skip to content
        </a>
        <PixelBackground />
        <ClickSound />
        <CursorAura />
        <div className="w-full overflow-x-clip px-6 sm:px-8">
          <div className="mx-auto w-full max-w-3xl">
            <Header />
            <main id="main" className="pb-24 sm:pb-32">
              {children}
            </main>
          </div>
        </div>
        <DeepFooter />
        <NowPlaying />
      </body>
    </html>
  );
}
