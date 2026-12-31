"use client";

import Image from "next/image";
import { useState } from "react";

type Props = { src: string | null; alt: string; sizes: string; priority?: boolean };

/** Shows a picture, or the demo picture when there is none or it cannot be loaded. */
export function ProductPhoto({ src, alt, sizes, priority }: Props) {
  // Remembers the address, so a new picture gets its own chance
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || src === failedSrc) return <DemoImage />;
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      // Other hosts cannot be listed in advance, so those pictures are shown as they are
      unoptimized={!src.startsWith("/")}
      priority={priority}
      onError={() => setFailedSrc(src)}
      className="object-cover"
    />
  );
}

/** Part of the page instead of a file, so it cannot fail to load as well. */
function DemoImage() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="absolute inset-0 size-full text-neutral-400"
    >
      <rect x="28" y="32" width="44" height="36" rx="4" />
      <circle cx="40" cy="44" r="4" />
      <path d="m29 64 13-11 8 7 10-10 11 10" />
    </svg>
  );
}
