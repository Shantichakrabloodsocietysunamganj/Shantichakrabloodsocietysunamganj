"use client";
import { QRCodeSVG } from "qrcode.react";

/** Render locally: record URLs must not be sent to a third-party QR image API. */
export default function PublicRecordQr({ value, label }: { value: string; label: string }) {
  return <div role="img" aria-label={label}><QRCodeSVG value={value} size={150} marginSize={3} aria-hidden="true" /></div>;
}
