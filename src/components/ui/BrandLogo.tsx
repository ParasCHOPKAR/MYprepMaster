import React from "react";
import Image from "next/image";

interface BrandLogoProps {
  variant?: "full" | "compact" | "light-card";
  className?: string;
}

export function BrandLogo({ variant = "full", className = "" }: BrandLogoProps) {
  if (variant === "light-card") {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-xl bg-white px-2.5 py-1 shadow-sm ${className}`}
      >
        <Image
          src="/images/myprepmaster-logo.webp"
          alt="MyPrepMaster — Learn • Practice • Achieve"
          width={420}
          height={140}
          priority
          className="h-11 w-auto object-contain"
        />
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <Image
        src="/images/myprepmaster-logo.webp"
        alt="MyPrepMaster — Learn • Practice • Achieve"
        width={420}
        height={140}
        priority
        className={`h-14 sm:h-[64px] w-auto object-contain ${className}`}
      />
    );
  }

  return (
    <Image
      src="/images/myprepmaster-logo.webp"
      alt="MyPrepMaster — Learn • Practice • Achieve"
      width={480}
      height={160}
      priority
      className={`h-16 sm:h-20 w-auto object-contain ${className}`}
    />
  );
}
