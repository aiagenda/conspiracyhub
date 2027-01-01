import OutbreakTracker from "@/components/OutbreakTracker";

export const metadata = {
  title: "Outbreak Tracker",
  description: "Disease outbreaks worldwide on one map: confirmed cases and deaths from WHO and ECDC reports, with the date of each figure and local news coverage.",
  openGraph: {
    title: "Outbreak Tracker | The Theorist",
    description: "Confirmed cases and deaths from WHO and ECDC reports, with the date of each figure and local news.",
  },
};

export default function OutbreaksPage() {
  return <OutbreakTracker />;
}
