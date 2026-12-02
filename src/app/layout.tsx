import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space",
  weight: ["500", "600", "700"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#131622" },
  ],
};

export const metadata: Metadata = {
  title: "CETI Helvídio Nunes • Quizzes Interativos",
  description:
    "Apresentação interativa e plataforma de quizzes mobile-first do CETI Helvídio Nunes com validação de nomes brasileiros (IBGE) e modo ao vivo com PIN.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "CETI Quiz",
  },
};

// Inline script prevents dark-mode flash before React hydration (rendering-hydration-no-flicker)
const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('ceti-theme');var dark=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(dark){document.documentElement.classList.add('dark');}else{document.documentElement.classList.remove('dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${jakarta.variable} ${spaceGrotesk.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh antialiased selection:bg-[#46178F]/25 selection:text-inherit">
        {children}
      </body>
    </html>
  );
}
