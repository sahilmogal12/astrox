import localFont from "next/font/local";
import "./globals.css";

const silkscreen = localFont({
  src: [
    { path: "../../public/fonts/Silkscreen-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../public/fonts/Silkscreen-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-silkscreen",
  display: "swap",
});

const pixelOperator = localFont({
  src: "../../public/fonts/PixelOperator.ttf",
  weight: "400",
  style: "normal",
  variable: "--font-pixel-operator",
  display: "swap",
});

const ibmPlexMono = localFont({
  src: [
    { path: "../../public/fonts/IBMPlexMono-Regular.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/IBMPlexMono-Medium.woff2", weight: "500", style: "normal" },
    { path: "../../public/fonts/IBMPlexMono-SemiBold.woff2", weight: "600", style: "normal" },
    { path: "../../public/fonts/IBMPlexMono-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-ibm-mono",
  display: "swap",
});

const spaceMono = localFont({
  src: [
    { path: "../../public/fonts/SpaceMono-Regular.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/SpaceMono-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-space-mono",
  display: "swap",
});

const shareTechMono = localFont({
  src: "../../public/fonts/ShareTechMono-Regular.woff2",
  weight: "400",
  style: "normal",
  variable: "--font-tech-mono",
  display: "swap",
});

export const metadata = {
  title: "ASTROX // Interactive Space Observatory",
  description:
    "EXPLORE BEYOND THE KNOWN. Interactive 3D Solar System observatory, space weather telemetry, asteroid tracking, and deep space exploration platform.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#050505",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${silkscreen.variable} ${pixelOperator.variable} ${ibmPlexMono.variable} ${spaceMono.variable} ${shareTechMono.variable}`}
    >
      <body className="astrox-body">
        <div className="astrox-crt-overlay" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
