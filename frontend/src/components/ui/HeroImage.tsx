import { SmartImage } from "./SmartImage";

/**
 * HeroImage — পেজ/সেকশনের হিরো ছবি।
 * `src` থাকলে Cloudinary ছবি (SmartImage + gradient overlay)।
 * `src` না থাকলে সাজসজ্জার gradient + রক্ত-বিন্দু প্যাটার্ন (stock ছবি নয়) —
 * তাই ছবি ছাড়াও পেজ খালি লাগে না।
 */
export function HeroImage({
  src,
  alt,
  className = "",
  priority = false,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  if (src) {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl border border-line shadow-card ${className}`}
      >
        <div className="relative aspect-[16/9] w-full">
          <SmartImage
            src={src}
            alt={alt}
            priority={priority}
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent"
          />
        </div>
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden rounded-2xl border border-line bg-brand-gradient ${className}`}
    >
      <div className="relative aspect-[16/9] w-full">
        <svg
          className="absolute inset-0 h-full w-full opacity-[0.14]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern
              id="hero-drops"
              width="56"
              height="56"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M28 10c4 6 9 11 9 16a9 9 0 1 1-18 0c0-5 5-10 9-16z"
                fill="white"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#hero-drops)" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/30">
            <svg
              viewBox="0 0 24 24"
              className="h-8 w-8 text-white"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 2.7c3.2 4.8 7 8.9 7 13a7 7 0 1 1-14 0c0-4.1 3.8-8.2 7-13z" />
            </svg>
          </span>
        </div>
      </div>
    </div>
  );
}

export default HeroImage;
