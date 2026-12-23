"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components";

/** Goes back to wherever the visitor came from, or to `fallback` when the page was opened directly. */
export function BackButton({ fallback }: { fallback: string }) {
  const router = useRouter();
  return (
    <Button
      variant="secondary"
      size="sm"
      className="bg-page-bg"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
    >
      ← Back
    </Button>
  );
}
