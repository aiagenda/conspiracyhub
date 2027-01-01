import type { Metadata } from "next";

/** A tool or a personal page: of no use as a search result. */
export const metadata: Metadata = { robots: { index: false, follow: true } };

export default function NoIndexLayout({ children }: { children: React.ReactNode }) {
  return children;
}
