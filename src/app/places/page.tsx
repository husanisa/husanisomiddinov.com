import { notFound } from "next/navigation";
import { PageTitle } from "@/components";
import { PlacesMap } from "@/components/places/PlacesMap";
import { getPlaces } from "@/lib/data";
import { isDevOnlyAvailable } from "@/lib/dev-only";
import { buildMetadata } from "@/lib/metadata";

export const metadata = buildMetadata({
  title: "Places",
  description: "A map of everywhere I've been.",
  path: "/places",
});

export default function PlacesPage() {
  // Local-only: 404 on any deployed build, before the (untracked) places data is read.
  if (!isDevOnlyAvailable) notFound();
  return (
    <div className="flex w-full flex-col items-stretch gap-6">
      <PageTitle>Places</PageTitle>
      <PlacesMap places={getPlaces()} />
    </div>
  );
}
