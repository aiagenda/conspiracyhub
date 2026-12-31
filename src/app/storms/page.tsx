import type { Metadata } from "next";
import StormTracker from "@/components/StormTracker";

const description = "Tropical cyclones worldwide with track and wind speed, and live US tornado warnings and reports, from official public feeds.";
export const metadata: Metadata = {
  title: "Storm Monitor",
  description,
  openGraph: { title: "Storm Monitor | The Theorist", description },
};

export default async function StormsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  return <StormTracker initialTab={(await searchParams).tab === "tornadoes" ? "tornadoes" : "cyclones"} />;
}
