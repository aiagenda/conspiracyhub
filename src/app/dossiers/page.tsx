import Link from "next/link";
import type { Metadata } from "next";
import PublicationHeader from "@/components/PublicationHeader";
import { DOSSIERS } from "@/lib/dossiers";
import { getSiteUrl } from "@/lib/siteUrl";
import "@/app/publication-pages.css";

const title = "Dossiers: declassified programs and cases";
const description =
  "Sourced files on MKULTRA, Stargate, COINTELPRO, the JFK records and more: what is established, what is not, a timeline and the declassified records.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${getSiteUrl()}/dossiers` },
  openGraph: { title, description, url: `${getSiteUrl()}/dossiers` },
};

export default function DossiersPage() {
  return (
    <div className="journal-page">
      <PublicationHeader section="Dossiers" />
      <div className="journal-shell">
        <header className="journal-hero">
          <span className="journal-kicker">Subject files</span>
          <h1>Dossiers</h1>
          <p>
            One page per subject. Each separates what the record establishes from what it does not,
            links a source to every statement, and points to the declassified documents themselves.
          </p>
        </header>
        <div className="journal-topic-grid">
          {DOSSIERS.map((dossier) => (
            <article className="journal-topic" key={dossier.slug}>
              <span className="journal-kicker">{dossier.period}</span>
              <h2><Link href={`/dossiers/${dossier.slug}`}>{dossier.name}</Link></h2>
              <p>{dossier.description}</p>
              <Link href={`/dossiers/${dossier.slug}`} aria-label={`Open the ${dossier.name} dossier`}>Open the dossier →</Link>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
