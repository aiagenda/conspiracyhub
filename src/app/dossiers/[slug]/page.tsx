import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import PublicationHeader from "@/components/PublicationHeader";
import { DOSSIERS, DOSSIER_UPDATED, dossierSources, findDossier, type DossierPoint } from "@/lib/dossiers";
import { blogArticleOgImageUrl } from "@/lib/blogSeo";
import { getSiteUrl } from "@/lib/siteUrl";
import "@/app/publication-pages.css";
import styles from "./dossier.module.css";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return DOSSIERS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const dossier = findDossier((await params).slug);
  if (!dossier) return {};
  const { title, description } = dossier;
  const url = `${getSiteUrl()}/dossiers/${dossier.slug}`;
  const images = [blogArticleOgImageUrl(dossier.name)];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", title, description, url, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function DossierPage({ params }: Props) {
  const dossier = findDossier((await params).slug);
  if (!dossier) notFound();

  const url = `${getSiteUrl()}/dossiers/${dossier.slug}`;
  const sources = dossierSources(dossier);
  const number = new Map(sources.map(({ id }, index) => [id, index + 1]));
  const related = dossier.related.flatMap((slug) => findDossier(slug) ?? []);
  const updated = new Date(DOSSIER_UPDATED).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  const cite = (point: DossierPoint) => (
    <a className={styles.cite} href={`#source-${number.get(point.source)}`} aria-label={`Source ${number.get(point.source)}`}>
      [{number.get(point.source)}]
    </a>
  );

  const organization = { "@type": "Organization", name: "The Theorist", url: getSiteUrl() };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: dossier.title,
        description: dossier.description,
        mainEntityOfPage: url,
        image: blogArticleOgImageUrl(dossier.name),
        datePublished: DOSSIER_UPDATED,
        dateModified: DOSSIER_UPDATED,
        author: organization,
        publisher: organization,
        citation: sources.map((source) => source.url),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Dossiers", item: `${getSiteUrl()}/dossiers` },
          { "@type": "ListItem", position: 2, name: dossier.name, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: dossier.faq.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
    ],
  };

  return (
    <div className="journal-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PublicationHeader section="Dossier" />
      <div className="journal-shell">
        <header className="journal-hero">
          <nav className={styles.breadcrumb} aria-label="Breadcrumb"><Link href="/dossiers">Dossiers</Link> / {dossier.name}</nav>
          <h1>{dossier.name}</h1>
          {dossier.summary.map((paragraph) => <p key={paragraph} className={styles.lead}>{paragraph}</p>)}
        </header>

        <dl className={styles.facts}>
          <div><dt>Period</dt><dd>{dossier.period}</dd></div>
          <div><dt>Bodies involved</dt><dd>{dossier.agency}</dd></div>
          <div><dt>Last checked</dt><dd>{updated}</dd></div>
        </dl>

        <div className={styles.columns}>
          <section className={styles.panel} aria-labelledby="established">
            <h2 id="established">What is established</h2>
            <ul>{dossier.established.map((point) => <li key={point.text}>{point.text} {cite(point)}</li>)}</ul>
          </section>
          <section className={`${styles.panel} ${styles.open}`} aria-labelledby="not-established">
            <h2 id="not-established">What is not established</h2>
            <ul>{dossier.notEstablished.map((point) => <li key={point.text}>{point.text} {cite(point)}</li>)}</ul>
          </section>
        </div>

        <section className={styles.section} aria-labelledby="timeline">
          <h2 id="timeline">Timeline</h2>
          <ol className={styles.timeline}>
            {dossier.timeline.map((item) => (
              <li key={item.date + item.text}>
                <strong>{item.date}</strong>
                <p>{item.text} {cite(item)}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.section} aria-labelledby="records">
          <h2 id="records">Key records</h2>
          <ul className={styles.records}>
            {dossier.records.map((record) => (
              <li key={record.url}>
                <a href={record.url} target="_blank" rel="noopener noreferrer">{record.title}</a>
                <span>
                  {record.holder}
                  {record.pdf ? <> · <a href={record.pdf} target="_blank" rel="noopener noreferrer" aria-label={`PDF: ${record.title}`}>PDF ↗</a></> : null}
                </span>
              </li>
            ))}
          </ul>
          <Link className="journal-read" href={`/documents?q=${encodeURIComponent(dossier.indexQuery)}`}>Search all records on this subject →</Link>
        </section>

        <section className={styles.section} aria-labelledby="questions">
          <h2 id="questions">Common questions</h2>
          <dl className={styles.faq}>
            {dossier.faq.map(({ question, answer }) => <div key={question}><dt>{question}</dt><dd>{answer}</dd></div>)}
          </dl>
        </section>

        <div className={styles.columns}>
          <section className={styles.section} aria-labelledby="analysis">
            <h2 id="analysis">Our analysis</h2>
            <ul className={styles.links}>{dossier.articles.map(({ slug, title }) => <li key={slug}><Link href={`/blog/${slug}`}>{title}</Link></li>)}</ul>
          </section>
          <section className={styles.section} aria-labelledby="related">
            <h2 id="related">Related dossiers</h2>
            <ul className={styles.links}>{related.map(({ slug, name }) => <li key={slug}><Link href={`/dossiers/${slug}`}>{name}</Link></li>)}</ul>
          </section>
        </div>

        <section className={styles.section} aria-labelledby="sources">
          <h2 id="sources">Sources</h2>
          <ol className={styles.sources}>
            {sources.map((source, index) => (
              <li key={source.id} id={`source-${index + 1}`}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a></li>
            ))}
          </ol>
          <p className="journal-muted">Found a mistake? <Link href="/contact">Tell us</Link> and we will check it against the record.</p>
        </section>
      </div>
    </div>
  );
}
