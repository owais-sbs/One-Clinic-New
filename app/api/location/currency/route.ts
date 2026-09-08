import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    // 1. Try standard CDN geo-location headers first (fast, free, and works in production)
    let countryCode = (
      request.headers.get("x-vercel-ip-country") || 
      request.headers.get("cf-ipcountry") ||
      request.headers.get("x-country-code") ||
      request.headers.get("x-country") ||
      ""
    ).trim().toUpperCase();

    let isIndia = true;
    let currency = "INR";

    if (countryCode && /^[A-Z]{2}$/.test(countryCode)) {
      isIndia = countryCode === "IN";
      currency = isIndia ? "INR" : "USD";
      console.log(`Detected country from headers: ${countryCode}, currency: ${currency}`);
    } else {
      // 2. Fallback: Parse client IP and query ipapi.co with client IP
      const xForwardedFor = request.headers.get("x-forwarded-for");
      let clientIp = "";
      if (xForwardedFor) {
        clientIp = xForwardedFor.split(",")[0].trim();
      } else {
        clientIp = request.headers.get("x-real-ip") || "";
      }

      if (clientIp.startsWith("::ffff:")) {
        clientIp = clientIp.substring(7);
      }

      const isLocalhost = !clientIp || clientIp === "::1" || clientIp === "127.0.0.1" || clientIp.startsWith("192.168.") || clientIp.startsWith("10.");
      const url = isLocalhost ? "https://ipapi.co/json/" : `https://ipapi.co/${clientIp}/json/`;

      console.log(`Geo lookup fallback for IP: ${clientIp || "localhost"} -> fetching ${url}`);

      const geoResponse = await fetch(url, {
        headers: { "User-Agent": "oneclinic-app/1.0" },
        signal: AbortSignal.timeout(3000),
      });

      if (!geoResponse.ok) {
        throw new Error(`ipapi.co returned ${geoResponse.status}`);
      }

      const geo = await geoResponse.json();
      countryCode = (geo?.country_code || "").toUpperCase();
      const hasValidCountryCode = /^[A-Z]{2}$/.test(countryCode);
      isIndia = !hasValidCountryCode || countryCode === "IN";
      currency = isIndia ? "INR" : "USD";
      console.log(`Detected country from ipapi: ${countryCode || "unknown"}, currency: ${currency}`);
    }

    return NextResponse.json({
      success: true,
      country_code: countryCode || null,
      currency,
      is_india: isIndia,
    });
  } catch (err) {
    console.error("Currency detection failed:", err);
    // Safe fallback — default to INR
    return NextResponse.json({
      success: true,
      country_code: null,
      currency: "INR",
      is_india: true,
    });
  }
}
