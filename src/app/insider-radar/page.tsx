import InsiderRadar from "@/components/InsiderRadar";

export const metadata = {
  title: "Insider Radar",
  description: "New videos and posts from people who speak publicly about UAP, in one place. Their own claims, not checked reporting.",
  openGraph: {
    title: "Insider Radar | The Theorist",
    description: "New videos and posts from people who speak publicly about UAP.",
  },
};

export default function InsiderRadarPage() {
  return <InsiderRadar />;
}
