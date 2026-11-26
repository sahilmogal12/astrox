import { NextResponse } from "next/server";

function classifyXray(flux) {
    if (flux >= 1e-4) return `X${(flux / 1e-4).toFixed(1)}`;
    if (flux >= 1e-5) return `M${(flux / 1e-5).toFixed(1)}`;
    if (flux >= 1e-6) return `C${(flux / 1e-6).toFixed(1)}`;
    if (flux >= 1e-7) return `B${(flux / 1e-7).toFixed(1)}`;
    return "A";
}

function parseFinite(val, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export async function GET() {
    try {
        const opts = { next: { revalidate: 60 } };
        const [plasmaRes, magRes, kpRes, xrayRes] = await Promise.all([
            fetch("https://services.swpc.noaa.gov/products/solar-wind/plasma-1-day.json", opts),
            fetch("https://services.swpc.noaa.gov/products/solar-wind/mag-1-day.json", opts),
            fetch("https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json", opts),
            fetch("https://services.swpc.noaa.gov/json/goes/primary/xrays-6-hour.json", opts),
        ]);

        const [plasma, mag, kp, xray] = await Promise.all([
            plasmaRes.json(),
            magRes.json(),
            kpRes.json(),
            xrayRes.json(),
        ]);

        // NOAA table arrays have headers at index [0]; latest reading is the last row
        const latestPlasma = plasma[plasma.length - 1] || [];
        const latestMag = mag[mag.length - 1] || [];
        const latestKp = kp[kp.length - 1] || [];
        const latestXray = xray[xray.length - 1] || {};

    return NextResponse.json({
      live: true,
      windSpeedKms: parseFinite(latestPlasma[2], 400),
      bzNt: parseFinite(latestMag[3], 0),
      kpIndex: parseFinite(latestKp[1], 1),
      xrayClass: latestXray.flux ? classifyXray(parseFinite(latestXray.flux, 1e-7)) : "A-B",
      updatedAt: new Date().toISOString(),
    });
    } catch {
        return NextResponse.json({
            live: false,
            windSpeedKms: 400,
            bzNt: 0,
            kpIndex: 1,
            xrayClass: "A-B",
            updatedAt: null,
        });
    }
}