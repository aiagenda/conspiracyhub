/**
 * Outlets and public bodies whose feeds the daily news run reads, next to the Guardian API.
 * Every one answered with dated items and article pages we can read when it was added
 * (2026-12-31). The run records a feed that stops answering and the admin console shows it,
 * so a dead one no longer goes unnoticed for months.
 *
 * Google News is left out on purpose: its links lead to a redirect page that cannot be read,
 * so none of its items ever became an article. Reddit refuses anonymous readers.
 */
export type NewsSource = { id: string; label: string; url: string; section: string };

export const NEWS_SOURCES: NewsSource[] = [
  // Investigative reporting
  { id: "propublica", label: "ProPublica", url: "https://feeds.propublica.org/propublica/main", section: "investigative" },
  { id: "the-intercept", label: "The Intercept", url: "https://theintercept.com/feed/?lang=en", section: "investigative" },
  { id: "bellingcat", label: "Bellingcat", url: "https://www.bellingcat.com/feed/", section: "investigative" },
  { id: "icij", label: "ICIJ", url: "https://www.icij.org/feed/", section: "investigative" },
  { id: "occrp", label: "OCCRP", url: "https://www.occrp.org/en/feed", section: "corruption" },
  { id: "balkaninsight", label: "Balkan Insight", url: "https://balkaninsight.com/feed/", section: "investigative" },
  // Technology and surveillance
  { id: "404media", label: "404 Media", url: "https://www.404media.co/rss/", section: "technology" },
  { id: "wired-security", label: "WIRED", url: "https://www.wired.com/feed/category/security/latest/rss", section: "surveillance" },
  { id: "ars-policy", label: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/tech-policy", section: "technology" },
  { id: "the-markup", label: "The Markup", url: "https://themarkup.org/feeds/rss.xml", section: "technology" },
  { id: "restofworld", label: "Rest of World", url: "https://restofworld.org/feed/latest", section: "technology" },
  { id: "therecord", label: "The Record", url: "https://therecord.media/feed", section: "surveillance" },
  { id: "krebs", label: "Krebs on Security", url: "https://krebsonsecurity.com/feed/", section: "surveillance" },
  { id: "citizenlab", label: "The Citizen Lab", url: "https://citizenlab.ca/feed/", section: "surveillance" },
  { id: "eff", label: "EFF", url: "https://www.eff.org/rss/updates.xml", section: "surveillance" },
  // Records, law and oversight
  { id: "blackvault", label: "The Black Vault", url: "https://www.theblackvault.com/documentarchive/feed/", section: "foia" },
  { id: "lawfare", label: "Lawfare", url: "https://www.lawfaremedia.org/feeds/articles", section: "law" },
  { id: "gao", label: "U.S. GAO", url: "https://www.gao.gov/rss/reports.xml", section: "oversight" },
  { id: "sec-litigation", label: "U.S. SEC", url: "https://www.sec.gov/enforcement-litigation/litigation-releases/rss", section: "corruption" },
  { id: "ftc", label: "U.S. FTC", url: "https://www.ftc.gov/feeds/press-release.xml", section: "oversight" },
  // Science, fact checks and society
  { id: "undark", label: "Undark", url: "https://undark.org/feed/", section: "science" },
  { id: "retractionwatch", label: "Retraction Watch", url: "https://retractionwatch.com/feed/", section: "science" },
  { id: "snopes", label: "Snopes", url: "https://www.snopes.com/feed/", section: "fact-check" },
  { id: "fullfact", label: "Full Fact", url: "https://fullfact.org/feed/all/", section: "fact-check" },
  { id: "commondreams", label: "Common Dreams", url: "https://www.commondreams.org/rss.xml", section: "society" },
];
