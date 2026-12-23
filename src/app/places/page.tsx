import { notFound } from "next/navigation";
import { BackButton } from "@/components/places/BackButton";
import { PlacesMap } from "@/components/places/PlacesMap";
import { MAP_HEIGHT, MAP_WIDTH } from "@/components/places/projection";
import { WorldMap } from "@/components/places/WorldMap";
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
  const places = getPlaces();
  return (
    // Full screen over the site nav: the map is the whole page.
    <div className="fixed inset-0 z-[300] flex items-center justify-center overflow-y-auto bg-page-bg px-4 py-20 sm:px-16">
      <h1 className="sr-only">Places</h1>
      <div className="absolute top-5 left-5 z-40 sm:top-6 sm:left-6">
        <BackButton fallback="/studio" />
      </div>
      {/* As wide as the screen allows while the whole map still fits in its height. */}
      <div className="w-full" style={{ maxWidth: `calc((100dvh - 10rem) * ${MAP_WIDTH / MAP_HEIGHT})` }}>
        <PlacesMap places={places}>
          <WorldMap places={places} />
        </PlacesMap>
      </div>
    </div>
  );
}
