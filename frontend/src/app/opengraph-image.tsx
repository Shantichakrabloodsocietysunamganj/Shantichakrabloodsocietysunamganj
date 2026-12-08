import { ImageResponse } from "next/og";
import { readFile } from "fs/promises";
import path from "path";
import { site } from "@/data/site";

export const alt = "Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  // Circular organisation logo (optimized 256px copy) embedded as a data URL —
  // full-size logo.png (~725KB) is too heavy to inline on every OG request.
  let logoSrc: string | null = null;
  try {
    const buf = await readFile(path.join(process.cwd(), "public/images/logo-og.png"));
    logoSrc = `data:image/png;base64,${buf.toString("base64")}`;
  } catch {
    logoSrc = null;
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          backgroundColor: "#08244a",
          backgroundImage: "linear-gradient(135deg, #093f7d 0%, #0b4f9c 55%, #630e0e 130%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoSrc}
              alt="Shantichakra Blood Society Logo"
              width="76"
              height="76"
              style={{
                borderRadius: "50%",
                marginRight: "20px",
                boxShadow: "0 0 0 6px rgba(255,255,255,0.16)",
                backgroundColor: "#ffffff",
              }}
            />
          ) : (
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "50%",
                backgroundColor: "#d62828",
                marginRight: "20px",
                boxShadow: "0 0 0 6px rgba(214,40,40,0.22)",
              }}
            />
          )}
          <div
            style={{
              fontSize: "30px",
              opacity: "0.85",
              letterSpacing: "3px",
              textTransform: "uppercase",
            }}
          >
            Sunamganj · Sylhet Division · Bangladesh
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: "78px", fontWeight: 800, lineHeight: "1.05" }}>
            Shantichakra Blood Society
          </div>
          <div style={{ fontSize: "78px", fontWeight: 800, lineHeight: "1.05", color: "#fecaca" }}>
            Sunamganj
          </div>
          <div style={{ fontSize: "34px", opacity: "0.92", marginTop: "20px" }}>
            Voluntary Blood Donation & Emergency Support
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "26px",
            opacity: "0.7",
            borderTop: "1px solid rgba(255,255,255,0.18)",
            paddingTop: "24px",
          }}
        >
          <div>Voluntary blood donation network</div>
          <div>{site.phone}</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
