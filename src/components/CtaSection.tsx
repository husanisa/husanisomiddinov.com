import type { ReactNode } from "react";
import Image from "next/image";

interface CtaSectionProps {
  title?: string;
  text: string;
  /** The section's one primary button. */
  action: ReactNode;
  /** Optional still illustration shown on the right, from a path under /public (500x500 canvas). */
  image?: string;
  className?: string;
}

/** Heading, short text and a green button, with an optional illustration on the right. */
export function CtaSection({ title, text, action, image, className }: CtaSectionProps) {
  return (
    <section
      className={`flex items-center justify-between gap-6 ${className ?? ""}`}
    >
      <div className="flex min-w-0 flex-col items-start gap-3">
        {title && (
          <h2 className="font-heading tracking-heading text-2xl font-bold text-gray-800">
            {title}
          </h2>
        )}
        <p className="text-prose text-ink">{text}</p>
        <div className="mt-1">{action}</div>
      </div>
      {image && (
        <Image
          src={image}
          alt=""
          width={500}
          height={500}
          sizes="(max-width: 640px) 112px, 144px"
          className="h-auto w-28 shrink-0 sm:w-36"
        />
      )}
    </section>
  );
}
