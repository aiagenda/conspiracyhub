/**
 * Permanent subject files. Every dated or factual statement names the source it
 * was read in, and that source is linked on the page. Nothing here is generated
 * at request time: to change a dossier, read the source and edit this file.
 */

export type DossierSource = { label: string; url: string };
export type DossierPoint = { text: string; source: SourceId };
export type DossierRecord = { title: string; holder: string; url: string; pdf?: string };
export type Dossier = {
  slug: string;
  /** Short name, used as the page heading. */
  name: string;
  /** Browser and search-result title, without the site name. */
  title: string;
  description: string;
  period: string;
  agency: string;
  summary: string[];
  established: DossierPoint[];
  notEstablished: DossierPoint[];
  timeline: (DossierPoint & { date: string })[];
  records: DossierRecord[];
  /** Query that opens the rest of the holdings in the document index. */
  indexQuery: string;
  articles: { slug: string; title: string }[];
  related: string[];
  faq: { question: string; answer: string }[];
};

export const DOSSIER_UPDATED = "2027-01-01";

export const DOSSIER_SOURCES = {
  stargateFas: { label: "Federation of American Scientists: STAR GATE", url: "https://irp.fas.org/program/collect/stargate.htm" },
  utts: { label: "Jessica Utts: An Assessment of the Evidence for Psychic Functioning", url: "https://www.ics.uci.edu/~jutts/air.pdf" },
  hyman: { label: "Ray Hyman: Evaluation of Program on Anomalous Mental Phenomena", url: "https://www.ics.uci.edu/~jutts/hyman.html" },
  haines: { label: "Gerald Haines, Studies in Intelligence: CIA's Role in the Study of UFOs, 1947–90", url: "https://sgp.fas.org/library/ciaufo.html" },
  blueBook: { label: "National Archives: Project BLUE BOOK", url: "https://www.archives.gov/research/military/air-force/ufos" },
  aaro: { label: "AARO: Historical Record Report, Volume 1 (2024)", url: "https://media.defense.gov/2024/Mar/08/2003409233/-1/-1/0/DOPSR-CLEARED-508-COMPLIANT-HRRV1-08-MAR-2024-FINAL.PDF" },
  church1: { label: "Church Committee: Final Report, Book I (1976)", url: "https://archive.org/details/finalreportofsel01unit" },
  church3: { label: "Church Committee: Final Report, Book III (1976)", url: "https://archive.org/details/finalreportofsel03unit" },
  hearing1977: { label: "US Senate: Project MKULTRA joint hearing, 3 August 1977", url: "https://archive.org/details/jointhearing_project-mkultra_1977" },
  nsaBehavior: { label: "National Security Archive: CIA Behavior Control Experiments", url: "https://nsarchive.gwu.edu/briefing-book/dnsa-intelligence/2024-12-23/cia-behavior-control-experiments-focus-new-scholarly" },
  kingInstitute: { label: "King Institute, Stanford: Federal Bureau of Investigation", url: "https://kinginstitute.stanford.edu/federal-bureau-investigation-fbi" },
  hampton: { label: "National Archives: Fred Hampton", url: "https://www.archives.gov/research/african-americans/individuals/fred-hampton" },
  pigsState: { label: "US Office of the Historian: The Bay of Pigs Invasion", url: "https://history.state.gov/milestones/1961-1968/bay-of-pigs" },
  pigsProgram: { label: "FRUS: A Program of Covert Action Against the Castro Regime, 16 March 1960", url: "https://history.state.gov/historicaldocuments/frus1958-60v06/d481" },
  taylorNarrative: { label: "FRUS: Taylor study group, narrative of Operation Zapata", url: "https://history.state.gov/historicaldocuments/frus1961-63v10/d231" },
  taylorConclusions: { label: "FRUS: Taylor study group, conclusions", url: "https://history.state.gov/historicaldocuments/frus1961-63v10/d233" },
  pigsInspector: { label: "National Security Archive: Bay of Pigs, 40 Years After", url: "https://nsarchive2.gwu.edu/bayofpigs/press3.html" },
  pigsHistory2011: { label: "National Security Archive: CIA Official History of the Bay of Pigs (2011)", url: "https://nsarchive2.gwu.edu/NSAEBB/NSAEBB355/index.htm" },
  pigsHistory2016: { label: "National Security Archive: CIA releases Volume V (2016)", url: "https://nsarchive.gwu.edu/briefing-book/cuba/2016-10-31/cia-releases-controversial-bay-pigs-history" },
  warren: { label: "Warren Commission Report, Chapter 1", url: "https://www.archives.gov/research/jfk/warren-commission-report/chapter-1.html" },
  hsca: { label: "House Select Committee on Assassinations: summary of findings", url: "https://www.archives.gov/research/jfk/select-committee-report/summary.html" },
  acoustics: { label: "National Academies: Report of the Committee on Ballistic Acoustics", url: "https://www.nationalacademies.org/publications/10264" },
  arrb: { label: "Assassination Records Review Board: Final Report", url: "https://sgp.fas.org/advisory/arrb98/part03.htm" },
  jfkCollection: { label: "National Archives: JFK Assassination Records Collection", url: "https://www.archives.gov/research/jfk" },
  jfk2025: { label: "National Archives: 2025 Documents Release", url: "https://www.archives.gov/research/jfk/release-2025" },
  walsh: { label: "Independent Counsel Lawrence Walsh: Final Report, Executive Summary", url: "https://irp.fas.org/offdocs/walsh/execsum.htm" },
  walshCases: { label: "Walsh Final Report: Summary of Prosecutions", url: "https://irp.fas.org/offdocs/walsh/summpros.htm" },
  walshBush: { label: "Walsh Final Report, Chapter 28: George Bush", url: "https://irp.fas.org/offdocs/walsh/chap_28.htm" },
  pardon: { label: "Proclamation 6518: Grant of Executive Clemency", url: "https://www.presidency.ucsb.edu/documents/proclamation-6518-grant-executive-clemency" },
  rand: { label: "RAND: The Phoenix Program and Contemporary Counterinsurgency (2009)", url: "https://www.rand.org/pubs/occasional_papers/OP258.html" },
  vietnamHistories: { label: "National Security Archive: CIA histories of the Vietnam War", url: "https://nsarchive2.gwu.edu/NSAEBB/NSAEBB284/index.htm" },
  paperclipArchives: { label: "National Archives: Records of the Joint Intelligence Objectives Agency", url: "https://www.archives.gov/iwg/declassified-records/rg-330-defense-secretary" },
  iwg: { label: "Interagency Working Group: Final Report to Congress (2007)", url: "https://www.archives.gov/iwg/reports/final-report-2007.pdf" },
  vonBraun: { label: "NASA: Wernher von Braun", url: "https://www.nasa.gov/people/wernher-von-braun/" },
  osi: { label: "US Department of Justice: history of the Office of Special Investigations", url: "https://www.justice.gov/sites/default/files/criminal/legacy/2011/03/14/12-2008osu-accountability.pdf" },
  prismSlides: { label: "NSA: PRISM/US-984XN Overview, April 2013 (leaked slides)", url: "https://nsarchive2.gwu.edu/NSAEBB/NSAEBB436/docs/EBB-055.pdf" },
  dni702: { label: "Director of National Intelligence: Facts on Section 702, 8 June 2013", url: "https://nsarchive2.gwu.edu/NSAEBB/NSAEBB436/docs/EBB-070.pdf" },
  fisc2011: { label: "Foreign Intelligence Surveillance Court: opinion of 3 October 2011", url: "https://nsarchive2.gwu.edu/NSAEBB/NSAEBB436/docs/EBB-035.pdf" },
  crsLeaks: { label: "Congressional Research Service: NSA Surveillance Leaks (2013)", url: "https://www.everycrsreport.com/files/20130904_R43134_3667788af60a38d70ebd56c9b6ebfbbbabec5183.html" },
  snowdenCharges: { label: "CBS News: US files espionage charges against NSA leaker", url: "https://www.cbsnews.com/news/us-files-espionage-charges-against-nsa-leaker" },
  pclob2014: { label: "Privacy and Civil Liberties Oversight Board: Section 702 report (2014)", url: "https://documents.pclob.gov/prod/Documents/OversightReport/ba65702c-3541-4125-a67d-92a7f974fc4c/702-Report-2%20-%20Complete%20-%20Nov%2014%202022%201548.pdf" },
  pclob2023: { label: "Privacy and Civil Liberties Oversight Board: Section 702 report (2023)", url: "https://documents.pclob.gov/prod/Documents/OversightReport/054417e4-9d20-427a-9850-862a6f29ac42/2023%20PCLOB%20702%20Report%20(002).pdf" },
  pclob2026: { label: "Privacy and Civil Liberties Oversight Board: Section 702 staff report (2026)", url: "https://documents.pclob.gov/prod/Documents/OversightReport/315fe19c-07f3-4cc6-986a-ff199ce5b616/Unclassified%20PCLOB%20702%20Report%202026.pdf" },
  faa2008: { label: "Public Law 110–261: FISA Amendments Act of 2008", url: "https://www.govinfo.gov/app/details/PLAW-110publ261" },
  fisaJune2026: { label: "Public Law 119–87: extension to 12 June 2026", url: "https://www.govinfo.gov/content/pkg/PLAW-119publ87/pdf/PLAW-119publ87.pdf" },
  fisaDec2026: { label: "ZwillGen: Section 702 reauthorization update, 21 December 2026", url: "https://www.zwillgen.com/law-enforcement/fisa-section-702-reauthorization-extension-through-june-2027/" },
} as const satisfies Record<string, DossierSource>;

export type SourceId = keyof typeof DOSSIER_SOURCES;

const cia = (title: string, id: string, pdf = false): DossierRecord => ({
  title,
  holder: "CIA",
  url: `https://www.cia.gov/readingroom/document/${id}`,
  ...(pdf ? { pdf: `https://www.cia.gov/readingroom/docs/${id.toUpperCase()}.pdf` } : {}),
});
const govinfo = (title: string, holder: string, pkg: string): DossierRecord => ({
  title,
  holder,
  url: `https://www.govinfo.gov/app/details/${pkg}`,
  pdf: `https://www.govinfo.gov/content/pkg/${pkg}/pdf/${pkg}.pdf`,
});

export const DOSSIERS: Dossier[] = [
  {
    slug: "stargate-project",
    name: "Stargate Project",
    title: "Stargate Project: remote viewing files and timeline",
    description: "What the CIA and Army remote viewing program was, what the 1995 review concluded, and the declassified Grill Flame, Center Lane, Sun Streak and Star Gate records.",
    period: "1972–1995",
    agency: "CIA, US Army, DIA",
    summary: [
      "For more than two decades, US intelligence agencies paid for research into remote viewing: the claim that a person can describe a distant place or object without any ordinary means of knowing about it. The work ran under a series of names, including SCANATE, Grill Flame, Center Lane, Sun Streak and finally Star Gate.",
      "The program was real, and its records are public. Whether remote viewing works is a separate question. The two experts who reviewed the evidence in 1995 disagreed about the laboratory results, and the CIA closed the program.",
    ],
    established: [
      { text: "An operational unit at Fort Meade, Maryland, used remote viewers to attempt intelligence collection, separately from the laboratory research.", source: "stargateFas" },
      { text: "About $20 million was spent over more than two decades. Over forty people served in the program at various times, including about 23 remote viewers.", source: "stargateFas" },
      { text: "The CIA concluded that in no case had the information been used to guide intelligence operations.", source: "stargateFas" },
    ],
    notEstablished: [
      { text: "That psychic functioning was proven. Statistician Jessica Utts wrote that it had been well established by the standards of other sciences.", source: "utts" },
      { text: "Psychologist Ray Hyman, reviewing the same program, answered that the findings did not justify that conclusion, while admitting he had no ready explanation for the effects reported.", source: "hyman" },
    ],
    timeline: [
      { date: "1972", text: "Remote viewing research begins at the Stanford Research Institute in Menlo Park, California, led by Russell Targ and Harold Puthoff.", source: "stargateFas" },
      { date: "1978", text: "Army intelligence formalizes an operational collection project under the name Grill Flame.", source: "stargateFas" },
      { date: "1983", text: "The program is renamed the INSCOM Center Lane Project.", source: "stargateFas" },
      { date: "1985", text: "Army funding ends. The unit becomes Sun Streak and moves to the Defense Intelligence Agency.", source: "stargateFas" },
      { date: "1991", text: "The work moves to Science Applications International Corporation and is renamed Star Gate.", source: "stargateFas" },
      { date: "September 1995", text: "The American Institutes for Research completes a review commissioned by the CIA and recommends ending the program.", source: "stargateFas" },
      { date: "28 November 1995", text: "The review is released to the public.", source: "stargateFas" },
    ],
    records: [
      cia("An Evaluation of Remote Viewing: Research and Applications", "cia-rdp96-00791r000200180006-4", true),
      cia("Star Gate Project: An Overview", "cia-rdp96-00789r002800180001-2", true),
      cia("The Grill Flame Scientific Evaluation Committee Report", "cia-rdp96-00788r001200230056-4", true),
      cia("Grill Flame Evaluation in Support of the Iranian Hostage Situation", "cia-rdp96-00788r001000340001-4", true),
      cia("Star Gate: Final Response to CDA", "cia-rdp96-00791r000100150001-1", true),
    ],
    indexQuery: "remote viewing",
    articles: [{ slug: "cia-crest-archive-declassified-secrets-mr3fdcrz", title: "Unveiling the CIA's CREST Archive" }],
    related: ["mkultra", "project-artichoke", "cia-ufo-files"],
    faq: [
      { question: "Was the Stargate Project real?", answer: "Yes. It was a US government program that researched and tried to use remote viewing. It ran under several names from the 1970s until 1995, and its records are in the CIA's public reading room." },
      { question: "Did remote viewing ever help an intelligence operation?", answer: "The CIA concluded after the 1995 review that there was no case in which it had provided data used to guide intelligence operations." },
      { question: "Why was the Stargate Project closed?", answer: "The American Institutes for Research, hired by the CIA to review it, recommended in September 1995 that the program be terminated." },
    ],
  },
  {
    slug: "mkultra",
    name: "MKULTRA",
    title: "MKULTRA files: timeline and declassified records",
    description: "The CIA's behavioral control program from 1953: the dates, the destroyed files, the 149 subprojects found in 1977, and the declassified records you can read.",
    period: "1953–1964",
    agency: "CIA",
    summary: [
      "MKULTRA was the CIA's principal program for research into chemical and biological agents that could be used to control human behavior. Its best documented abuse is the secret dosing of people with LSD who did not know they were part of a test.",
      "Most of the files were destroyed in 1973. What is known today comes from a 1963 Inspector General report, Senate investigations, and seven boxes of documents that turned up in 1977.",
    ],
    established: [
      { text: "The CIA gave LSD to people without their knowledge. In the final phase, undercover officers of the Bureau of Narcotics did this on the CIA's behalf, in everyday settings.", source: "church1" },
      { text: "The recovered papers describe 149 subprojects and name 80 institutions, including 44 colleges or universities, 12 hospitals or clinics and 3 penal institutions.", source: "hearing1977" },
      { text: "The records were destroyed in January 1973 by staff acting on the verbal orders of Sidney Gottlieb, who was himself carrying out the order of CIA Director Richard Helms.", source: "church1" },
    ],
    notEstablished: [
      { text: "The full extent of the experiments. Senators were told that the extent of experimentation on human subjects was unknown, because the records had been destroyed.", source: "hearing1977" },
      { text: "The full circumstances of Frank Olson's death. It was officially ruled a suicide; members of his family and others have questioned that conclusion.", source: "nsaBehavior" },
    ],
    timeline: [
      { date: "13 April 1953", text: "The Director of Central Intelligence approves MKULTRA, along the lines proposed by Richard Helms.", source: "church1" },
      { date: "19 November 1953", text: "Army scientist Frank Olson is given LSD in a glass of Cointreau without his knowledge, at a meeting of Army and CIA scientists. He dies days later after falling from a New York hotel window.", source: "church1" },
      { date: "1963", text: "The CIA Inspector General's staff learns of the unwitting tests. The testing is halted after the resulting report.", source: "church1" },
      { date: "January 1973", text: "MKULTRA records are destroyed.", source: "church1" },
      { date: "26 April 1976", text: "The Church Committee publishes its account of CIA drug testing in Book I of its final report.", source: "church1" },
      { date: "3 August 1977", text: "CIA Director Stansfield Turner testifies to the Senate about seven newly found boxes of MKULTRA documents.", source: "hearing1977" },
    ],
    records: [
      cia("Report of Inspection of MKULTRA", "06767515"),
      cia("Project MKULTRA, the CIA's Program of Research in Behavioral Modification: Joint Hearing", "00163357"),
      cia("MKULTRA: Notification of Unwitting Subjects, Final Report", "00295568"),
    ],
    indexQuery: "MKULTRA",
    articles: [
      { slug: "cia-mkultra-declassified-documents-mszoxzk6", title: "The CIA's MKULTRA Program: What the Declassified Documents Actually Reveal" },
      { slug: "mknaomi-biological-weapons-cia-experiments-ms3g7ah8", title: "MKNaomi and Biological Weapons: The CIA's Secret Experiments" },
      { slug: "church-committee-cia-spying-americans-mpwmuv45", title: "The Church Committee Revelations" },
    ],
    related: ["project-artichoke", "stargate-project", "cointelpro"],
    faq: [
      { question: "When did MKULTRA start?", answer: "The Director of Central Intelligence approved it on 13 April 1953. The CIA later told the Senate that the project was conducted from 1953 to 1964." },
      { question: "Why are so many MKULTRA files missing?", answer: "Most were destroyed in January 1973 on the order of CIA Director Richard Helms. Seven boxes that the destruction missed were found in 1977." },
      { question: "Were universities involved in MKULTRA?", answer: "Yes. The documents found in 1977 name 44 colleges or universities where work was done or with which the researchers were affiliated. Some were not aware that the CIA was behind the money." },
    ],
  },
  {
    slug: "project-artichoke",
    name: "Project Artichoke",
    title: "Project Artichoke and Bluebird: CIA interrogation files",
    description: "The CIA interrogation projects that came before MKULTRA. What Bluebird and Artichoke set out to do, key dates, and the declassified records.",
    period: "1950–1953 and after",
    agency: "CIA",
    summary: [
      "Before MKULTRA there was Bluebird, approved in 1950 and renamed Artichoke in August 1951. The Senate later described Bluebird as the earliest of the CIA's major programs involving chemical and biological agents.",
      "It began as a defensive project, meant to stop others from extracting information from CIA staff. It grew into the study of special interrogation techniques, mainly hypnosis and so-called truth serums.",
    ],
    established: [
      { text: "One stated objective was to investigate the possibility of controlling an individual by applying special interrogation techniques.", source: "church1" },
      { text: "Interrogations overseas combined sodium pentothal with hypnosis, after physical and psychiatric examinations of the subjects.", source: "church1" },
      { text: "A 1952 report described as successful the use of narcosis and hypnosis on “Russian agents suspected of being doubled”, to induce regression and later amnesia.", source: "nsaBehavior" },
    ],
    notEstablished: [
      { text: "That the CIA achieved reliable control over a person. “Successful” in the 1952 report is the project's own word for its own work.", source: "nsaBehavior" },
    ],
    timeline: [
      { date: "5 April 1950", text: "Sheffield Edwards, head of CIA security, asks Director Roscoe Hillenkoetter to approve Project Bluebird.", source: "nsaBehavior" },
      { date: "August 1951", text: "Bluebird is renamed Artichoke.", source: "church1" },
      { date: "1952", text: "Responsibility passes from the Office of Scientific Intelligence to the Inspection and Security Office. The Senate read this as a shift from studying hostile powers to using the techniques.", source: "church1" },
      { date: "13 April 1953", text: "MKULTRA, which became the main CIA program in this field, is approved.", source: "church1" },
      { date: "26 April 1976", text: "The Church Committee describes Bluebird and Artichoke in Book I of its final report.", source: "church1" },
    ],
    records: [
      cia("Project Bluebird", "00144900"),
      cia("Review of Artichoke Activity, 12 May through 8 October 1951", "00148085"),
      cia("Summary of a Report on Artichoke, dated 2 February 1953", "00144661"),
    ],
    indexQuery: "ARTICHOKE",
    articles: [{ slug: "cia-mkultra-declassified-documents-mszoxzk6", title: "The CIA's MKULTRA Program: What the Declassified Documents Actually Reveal" }],
    related: ["mkultra", "stargate-project", "operation-paperclip"],
    faq: [
      { question: "What was Project Artichoke?", answer: "A CIA project on special interrogation techniques, mainly hypnosis and drugs described as truth serums. It was the new name given to Project Bluebird in August 1951." },
      { question: "What is the difference between Artichoke and MKULTRA?", answer: "Artichoke came first and centered on interrogation. MKULTRA, approved in April 1953, was a wider program of research into chemical and biological agents and behavior control." },
    ],
  },
  {
    slug: "cia-ufo-files",
    name: "CIA UFO files",
    title: "CIA UFO files: Robertson Panel, Blue Book and the record",
    description: "What the CIA's UFO files contain: the 1953 Robertson Panel, Project Blue Book's 12,618 reports, the 1978 release, and what the official reviews found.",
    period: "1947–2024",
    agency: "CIA, US Air Force",
    summary: [
      "The CIA did study UFO reports, and for years it preferred the public not to know. Its own historian later traced that interest from the late 1940s, through the scientific panel chaired by H. P. Robertson in 1953, to the court cases of the 1970s.",
      "The files show real secrecy, but the secrets that historians have documented concern the agency's own role and its spy planes, not visitors from elsewhere.",
    ],
    established: [
      { text: "The Robertson Panel found no evidence of a direct threat to national security, and no evidence that the objects might be extraterrestrial.", source: "haines" },
      { text: "The same panel recommended debunking UFO reports through a program of public education, using mass media, advertising, business clubs, schools and the Disney company.", source: "haines" },
      { text: "CIA officials estimated that secret reconnaissance flights, mainly by the U-2, accounted for over half of all UFO reports from the late 1950s through the 1960s. The Air Force gave misleading statements to protect the project.", source: "haines" },
      { text: "Project Blue Book recorded 12,618 sightings between 1947 and 1969. 701 of them remain unidentified.", source: "blueBook" },
    ],
    notEstablished: [
      { text: "That any sighting was extraterrestrial. The Pentagon's 2024 review found no official investigation that had confirmed this.", source: "aaro" },
      { text: "That recovered craft are being reverse-engineered. The same review found no empirical evidence for the claim.", source: "aaro" },
      { text: "That the files are complete. In 1978 the CIA withheld 57 documents, citing national security and the protection of sources and methods.", source: "haines" },
    ],
    timeline: [
      { date: "1948", text: "The Air Force begins Project Sign, later followed by Project Grudge.", source: "haines" },
      { date: "1952", text: "Project Blue Book becomes the main Air Force effort to study UFO reports.", source: "haines" },
      { date: "14–17 January 1953", text: "The Robertson Panel meets to review the evidence for the CIA.", source: "haines" },
      { date: "17 December 1969", text: "The Air Force announces the end of Project Blue Book.", source: "blueBook" },
      { date: "14 December 1978", text: "After a freedom of information lawsuit, the CIA releases about 900 pages of UFO documents, holding back 57 documents of about 100 pages.", source: "haines" },
      { date: "1997", text: "The CIA's journal Studies in Intelligence publishes Gerald Haines's history of the agency's role.", source: "haines" },
      { date: "March 2024", text: "The Pentagon's All-domain Anomaly Resolution Office publishes the first volume of its historical report.", source: "aaro" },
    ],
    records: [
      cia("Report of Meetings of Scientific Advisory Panel on Unidentified Flying Objects", "cia-rdp79b00752a000300100010-4", true),
      cia("Report of the Scientific Panel on Unidentified Flying Objects", "cia-rdp82-00400r000300050089-2", true),
      cia("Intelligence Advisory Committee: Unidentified Flying Objects", "0005516119"),
      cia("Meeting with Air Force Personnel Concerning the Scientific Advisory Panel Report", "0005516044"),
    ],
    indexQuery: "unidentified flying objects",
    articles: [
      { slug: "aaro-report-volume-one-uap-investigation-mr4jk56m", title: "AARO Report Volume One: A UAP Investigation Revisited" },
      { slug: "fbi-vault-ufo-files-impact-mq6ktj63", title: "Unveiling the FBI Vault: UFO Files and Their Impact" },
      { slug: "pentagon-secret-ufo-program-aatip-timeline-mq0iejbq", title: "The Pentagon's Secret UFO Program: AATIP Timeline and Key Witnesses" },
    ],
    related: ["stargate-project", "mkultra", "jfk-assassination-records"],
    faq: [
      { question: "What was the Robertson Panel?", answer: "A group of scientists chaired by physicist H. P. Robertson that met from 14 to 17 January 1953 to review UFO evidence for the CIA. It found no direct threat to national security and no evidence of extraterrestrial objects." },
      { question: "How many Blue Book cases are unexplained?", answer: "701 of the 12,618 sightings reported to Project Blue Book remain listed as unidentified. Unidentified means no explanation was settled on; it does not point to any particular one." },
      { question: "Did the CIA cover up UFOs?", answer: "It concealed its own interest in the subject, and the Air Force misled the public about sightings caused by U-2 flights. The released records do not show that it was hiding extraterrestrial visits." },
    ],
  },
  {
    slug: "bay-of-pigs",
    name: "Bay of Pigs",
    title: "Bay of Pigs declassified: CIA history and timeline",
    description: "The 1961 invasion of Cuba in the official record: Eisenhower's approval, the cancelled air strikes, the CIA's internal inquiry and the history it kept secret until 2016.",
    period: "1960–1961",
    agency: "CIA",
    summary: [
      "On 17 April 1961 a brigade of Cuban exiles, trained and funded by the CIA, landed at the Bay of Pigs to overthrow Fidel Castro. They were defeated within two days.",
      "The argument over who was to blame went on inside the government for decades. The CIA's Inspector General blamed CIA officials; the agency's own historian disputed that. The last volume of his history was only released in 2016.",
    ],
    established: [
      { text: "President Eisenhower approved the covert program on 17 March 1960. Its stated purpose was to replace the Castro regime.", source: "pigsProgram" },
      { text: "The air strikes planned for dawn on the day of the landing were called off the evening before, over the objections of CIA representatives.", source: "taylorNarrative" },
      { text: "The Taylor study group found that by about November 1960 it should have been recognized that the operation could not be run as a covert one under the CIA.", source: "taylorConclusions" },
    ],
    notEstablished: [
      { text: "That one decision lost the battle. The Inspector General blamed a failure at high levels of the CIA to apply informed and unwavering scrutiny.", source: "pigsInspector" },
      { text: "CIA historian Jack Pfeiffer rejected the view that the agency was primarily responsible and set out to spread the blame more widely.", source: "pigsHistory2011" },
    ],
    timeline: [
      { date: "17 March 1960", text: "Eisenhower approves “A Program of Covert Action Against the Castro Regime”.", source: "pigsProgram" },
      { date: "15 April 1961", text: "Eight B-26 aircraft attack three Cuban airfields. Later photographs show far less damage than the pilots had reported.", source: "taylorNarrative" },
      { date: "16 April 1961", text: "McGeorge Bundy tells the CIA that the next morning's air strikes should not be launched until they can be flown from a strip inside the beachhead.", source: "taylorNarrative" },
      { date: "17 April 1961", text: "Brigade 2506 lands. It is defeated within two days.", source: "pigsState" },
      { date: "November 1961", text: "The decision is made to start a new covert program against Cuba, Operation Mongoose.", source: "pigsState" },
      { date: "August 2011", text: "The National Security Archive posts four volumes of the CIA's internal history, released after its lawsuit.", source: "pigsHistory2011" },
      { date: "31 October 2016", text: "The CIA releases the fifth volume, which it had long withheld as a draft.", source: "pigsHistory2016" },
    ],
    records: [
      cia("Official History of the Bay of Pigs Operation, Volume II: Participation in the Conduct of Foreign Policy", "0001237696"),
      cia("Review of Official History of the Bay of Pigs Operation, Volume I: Air Operations", "cia-rdp80-00473a000600120003-4", true),
      cia("Access to Inspector General's Files re Bay of Pigs", "cia-rdp01-00569r000100020022-6", true),
      { title: "CIA Reading Room: Bay of Pigs collection", holder: "CIA", url: "https://www.cia.gov/readingroom/collection/bay-pigs-release" },
    ],
    indexQuery: "Bay of Pigs",
    articles: [{ slug: "operation-northwoods-false-flag-plan-mp5mb5ax", title: "Operation Northwoods: The Rejected False Flag Plan of the JFK Era" }],
    related: ["jfk-assassination-records", "iran-contra", "phoenix-program"],
    faq: [
      { question: "Who approved the Bay of Pigs invasion?", answer: "Eisenhower approved the covert program in March 1960. Kennedy learned of the invasion plan after his election and gave his consent for it to go ahead." },
      { question: "Why did the Bay of Pigs invasion fail?", answer: "The official reviews do not agree on one cause. They point to the cancelled air strikes, an operation too large to stay covert, poor scrutiny inside the CIA and an underestimate of Castro's forces." },
      { question: "Is the CIA's history of the Bay of Pigs public?", answer: "Yes. Four volumes were released by 2011 and the disputed fifth volume on 31 October 2016." },
    ],
  },
  {
    slug: "jfk-assassination-records",
    name: "JFK assassination records",
    title: "JFK assassination records: releases and official findings",
    description: "What the Warren Commission and the House committee concluded, why they differ, and what the National Archives released in 2025 and 2026.",
    period: "1963–2026",
    agency: "National Archives, CIA, FBI",
    summary: [
      "Two official investigations reached different conclusions about the murder of President Kennedy. The Warren Commission found in 1964 that Lee Harvey Oswald acted alone. A House committee found in 1979 that there was probably a conspiracy, largely because of a sound recording whose meaning scientists later disputed.",
      "The records behind both are held by the National Archives in a collection of more than six million pages. The vast majority is open to the public.",
    ],
    established: [
      { text: "The Warren Commission found no evidence that Lee Harvey Oswald or Jack Ruby was part of any conspiracy, domestic or foreign.", source: "warren" },
      { text: "The House Select Committee on Assassinations concluded that Kennedy was probably assassinated as a result of a conspiracy, and that it could not identify the other gunman.", source: "hsca" },
      { text: "The National Archives' collection holds more than six million pages, and the vast majority has been declassified and is open to the public.", source: "jfkCollection" },
      { text: "The House committee also found that the original inquiry into a possible conspiracy had been inadequate, and that the CIA and the FBI had been deficient in sharing information.", source: "hsca" },
    ],
    notEstablished: [
      { text: "That there was a second gunman. The House finding rested on acoustic evidence. A National Academy of Sciences committee then found that the recorded sounds came about a minute after the shooting and did not support a second gunman.", source: "acoustics" },
      { text: "That the Soviet government was involved. The House committee believed, on the evidence available to it, that it was not.", source: "hsca" },
    ],
    timeline: [
      { date: "22 November 1963", text: "President Kennedy is shot in Dallas. Lee Harvey Oswald is arrested the same day.", source: "warren" },
      { date: "September 1964", text: "The Warren Commission reports that Oswald acted alone.", source: "arrb" },
      { date: "1979", text: "The House Select Committee on Assassinations reports a probable conspiracy.", source: "arrb" },
      { date: "1982", text: "The National Academy of Sciences committee rejects the acoustic evidence for a second gunman.", source: "acoustics" },
      { date: "1992", text: "Congress passes the JFK Act, which opens the secret records gathered by earlier investigations.", source: "arrb" },
      { date: "18 March 2025", text: "The National Archives begins a new release of records previously withheld as classified, with more than 2,000 files on the first day.", source: "jfk2025" },
      { date: "30 January 2026", text: "A further 11,022 pages are added in 140 files.", source: "jfk2025" },
    ],
    records: [
      govinfo("Report of the President's Commission on the Assassination of President John F. Kennedy", "National Archives, 1964", "GPO-WARRENCOMMISSIONREPORT"),
      cia("House Select Committee on Assassinations: JFK and MLK Investigations, Volume I", "07166993"),
      cia("Comments on Book V of the Senate Select Committee's Final Report: The Investigation of the Assassination of President Kennedy", "00564229"),
      govinfo("President John F. Kennedy Assassination Records Collection Act of 1992: Senate committee report", "US Congress, 1992", "SERIALSET-14096_00_00-037-0328-0000"),
      { title: "JFK Assassination Records Collection", holder: "National Archives", url: "https://www.archives.gov/research/jfk" },
    ],
    indexQuery: "Kennedy assassination",
    articles: [
      { slug: "jfk-assassination-records-revelations-mt7gohc0", title: "Unveiling the JFK Assassination Records: What We Know and What's Still Hidden" },
      { slug: "operation-northwoods-false-flag-plan-mp5mb5ax", title: "Operation Northwoods: The Rejected False Flag Plan of the JFK Era" },
    ],
    related: ["bay-of-pigs", "cointelpro", "mkultra"],
    faq: [
      { question: "Did the US government conclude that JFK was killed by a conspiracy?", answer: "One inquiry did. The House committee said in 1979 that a conspiracy was probable. The Warren Commission had found no evidence of one, and the acoustic evidence behind the House finding was later rejected by a National Academy of Sciences committee." },
      { question: "Have all the JFK files been released?", answer: "The National Archives says the vast majority of its collection of more than six million pages is open, online or in person. It was still adding files online in January 2026." },
      { question: "Where can I read the JFK files?", answer: "On the National Archives website, or in person at the National Archives at College Park, Maryland." },
    ],
  },
  {
    slug: "iran-contra",
    name: "Iran-Contra affair",
    title: "Iran-Contra affair: timeline, convictions and records",
    description: "How secret arms sales to Iran came to fund rebels in Nicaragua, who was convicted, who was pardoned, and the official reports you can read.",
    period: "1984–1994",
    agency: "White House, CIA, Department of Defense",
    summary: [
      "Two secret operations of the Reagan administration met in the mid-1980s. One sold weapons to Iran, despite an embargo, to win the release of American hostages. The other supported the Contra rebels in Nicaragua after Congress had cut off the money.",
      "Part of the profit from the first was used to pay for the second. An Independent Counsel spent years on the case; most of those charged were convicted, and some of the best known later had their convictions overturned or were pardoned.",
    ],
    established: [
      { text: "Independent Counsel Lawrence Walsh concluded that both operations, separately, violated United States policy and law.", source: "walsh" },
      { text: "Fourteen people were charged with crimes. Eleven were convicted; two of those convictions were overturned on appeal.", source: "walshCases" },
      { text: "On Christmas Eve 1992 President George H. W. Bush pardoned Caspar Weinberger and others for their conduct in the affair.", source: "pardon" },
      { text: "Senior officials deliberately deceived Congress and the public about what they knew, according to the Independent Counsel.", source: "walsh" },
    ],
    notEstablished: [
      { text: "That President Reagan knew of the diversion of money. The Independent Counsel could not prove it and found no credible evidence that he broke any criminal statute, but held that he set the stage for the illegal acts of others.", source: "walsh" },
      { text: "What CIA Director William Casey would have said. He fell fatally ill before the Independent Counsel was appointed and never gave his account.", source: "walsh" },
    ],
    timeline: [
      { date: "October 1984", text: "The Boland Amendment cuts off funds for the Contras. Support continues in secret.", source: "walsh" },
      { date: "1985", text: "Weapons shipments to Iran begin, in an effort to free American hostages in the Middle East.", source: "walsh" },
      { date: "5 October 1986", text: "Nicaraguan soldiers shoot down a cargo plane carrying supplies to the Contras. The survivor, Eugene Hasenfus, says he was employed by the CIA.", source: "walsh" },
      { date: "25 November 1986", text: "Attorney General Edwin Meese announces that money from the Iran arms sales had been diverted to the Contras.", source: "walsh" },
      { date: "19 December 1986", text: "Lawrence Walsh is appointed Independent Counsel.", source: "walsh" },
      { date: "May 1989", text: "Oliver North is convicted on three counts. The conviction is reversed in July 1990, because of testimony he had given to Congress under immunity.", source: "walsh" },
      { date: "24 December 1992", text: "President George H. W. Bush pardons former Defense Secretary Caspar Weinberger, twelve days before his trial, and five others.", source: "walshBush" },
    ],
    records: [
      govinfo("Congressional Committees Investigating the Iran-Contra Affair: Testimonial Chronology", "US Congress, 1987", "SERIALSET-13774_00_00-002-0216-0000"),
      govinfo("Congressional Committees Investigating the Iran-Contra Affair, Appendix B, Volume 7: Depositions", "US Congress, 1987", "SERIALSET-13748_00_00-002-0216-0000"),
      { title: "Iran-Contra Final Report, in the Congressional Record of 25 January 1994", holder: "US Congress, 1994", url: "https://www.govinfo.gov/app/details/CREC-1994-01-25" },
      { title: "Proclamation 6518: Grant of Executive Clemency", holder: "White House, 1992", url: "https://www.presidency.ucsb.edu/documents/proclamation-6518-grant-executive-clemency" },
    ],
    indexQuery: "Iran-Contra",
    articles: [{ slug: "report-of-the-congressional-committees-investigating-the-iran-contra-aff-9bc4d49f4eeb", title: "Iran-Contra Depositions: What the Record Can Tell Us" }],
    related: ["bay-of-pigs", "phoenix-program", "cointelpro"],
    faq: [
      { question: "What was the Iran-Contra affair in simple terms?", answer: "US officials secretly sold weapons to Iran and used part of the profit to fund Contra rebels in Nicaragua, whom Congress had refused to keep funding." },
      { question: "Who was convicted in Iran-Contra?", answer: "Eleven people were convicted, including Oliver North and John Poindexter, whose convictions were overturned on appeal. Robert McFarlane, Elliott Abrams and Alan Fiers pleaded guilty and were later pardoned." },
      { question: "Did Reagan know about the diversion?", answer: "The Independent Counsel could not prove that he authorized it or was aware of it." },
    ],
  },
  {
    slug: "phoenix-program",
    name: "Phoenix Program",
    title: "Phoenix Program: CIA records and what they show",
    description: "The Vietnam War program against the Viet Cong's hidden network: what it was, the figure of more than 80,000, the assassination dispute and the declassified records.",
    period: "1967–1972",
    agency: "CIA, MACV, South Vietnam",
    summary: [
      "Phoenix was a US and South Vietnamese effort to identify and break up the Viet Cong's civilian underground, known as the infrastructure. The program itself was meant to make agencies share intelligence. The arrests and killings were carried out by police, military units and the CIA-backed Provincial Reconnaissance Units.",
      "It is still argued over. Opponents called it an assassination program; defenders called it a great success. A 2009 RAND study rejected both descriptions.",
    ],
    established: [
      { text: "The CIA counted more than 80,000 Viet Cong cadres captured, killed or persuaded to defect between 1968 and 1972. That figure covers all operations against the infrastructure, not Phoenix alone.", source: "rand" },
      { text: "Most of those “neutralized” were low-ranking, not the senior figures Phoenix had been designed to reach.", source: "rand" },
      { text: "Abuses did occur, and secrecy around the reconnaissance units deepened fears that the US was engaged in illegal activity.", source: "rand" },
    ],
    notEstablished: [
      { text: "That assassination was the policy. RAND concluded that it never was, though opponents of the war portrayed the program that way.", source: "rand" },
      { text: "That the totals are reliable. The same study warns that such figures are open to question.", source: "rand" },
      { text: "That it worked. A CIA historian judged that pacification in Vietnam as a whole, Phoenix included, was unsuccessful.", source: "vietnamHistories" },
    ],
    timeline: [
      { date: "June 1967", text: "Robert Komer wins approval for a CIA plan called Intelligence Coordination and Exploitation, or ICEX, later known as Phoenix.", source: "rand" },
      { date: "1968", text: "South Vietnam creates its counterpart, Phung Hoang, by decree.", source: "rand" },
      { date: "1970", text: "Coordinating committees are in place at national, regional and provincial level.", source: "rand" },
      { date: "1972", text: "End of the five-year period covered by the CIA's count. Phoenix itself had cost about $4 million, not including support for the units that carried out operations.", source: "rand" },
      { date: "2009", text: "RAND publishes its reassessment of the program.", source: "rand" },
    ],
    records: [
      cia("Assessment of the Phoenix Program", "0005347532"),
      cia("The Phoenix and Provincial Reconnaissance Unit Programs", "cia-rdp72-00337r000300060031-6", true),
      cia("The Geneva Conventions and the Phoenix Program", "cia-rdp80r01720r001100060018-1", true),
      cia("Briefings of Congress on the Phoenix Program", "cia-rdp77m00144r000500080023-7", true),
      cia("Saigon Station Assessment: Viet Cong Reaction to the Accelerated Pacification Program and the Phoenix Program", "05015421"),
    ],
    indexQuery: "Phoenix Program",
    articles: [{ slug: "church-committee-cia-spying-americans-mpwmuv45", title: "The Church Committee Revelations" }],
    related: ["cointelpro", "bay-of-pigs", "project-artichoke"],
    faq: [
      { question: "Was the Phoenix Program an assassination program?", answer: "RAND's 2009 study concluded that it was not, and that assassination was never Phoenix policy, while acknowledging that abuses occurred. Critics at the time disagreed." },
      { question: "How many people were killed under Phoenix?", answer: "The often quoted figure of more than 80,000 includes people captured and people who defected, as well as those killed, and covers all operations against the Viet Cong infrastructure from 1968 to 1972." },
    ],
  },
  {
    slug: "operation-paperclip",
    name: "Operation Paperclip",
    title: "Operation Paperclip: records, names and timeline",
    description: "How the US brought more than 1,500 German and other foreign scientists to America after the war, what it knew about their past, and the declassified records.",
    period: "1945–1990s",
    agency: "Joint Intelligence Objectives Agency",
    summary: [
      "After the Second World War the United States recruited German and Austrian scientists and engineers, first under the code name Overcast and then Paperclip. Many had belonged to Nazi organizations.",
      "President Truman's rule was that active supporters of the Nazi Party should be kept out. The cases of Wernher von Braun and Arthur Rudolph show how far the practice went from it.",
    ],
    established: [
      { text: "The National Archives holds personnel files on over 1,500 German and other foreign scientists, technicians and engineers brought to the US under Paperclip and similar programs.", source: "paperclipArchives" },
      { text: "Wernher von Braun joined the Nazi Party in 1937 and became a junior SS officer in 1940. NASA states that he was well aware of the terrible conditions at the Mittelwerk V-2 plant and was involved in decisions about the use of slave labor.", source: "vonBraun" },
      { text: "Immigration officials knew that Arthur Rudolph had been a Nazi Party member and had worked at Mittelwerk, a factory that used slave laborers.", source: "osi" },
    ],
    notEstablished: [
      { text: "That officials knew everything from the start. In Rudolph's case the Justice Department found no indication that immigration officials had information about his use of slave labor.", source: "osi" },
      { text: "That recruits were widely prosecuted. Rudolph was the only Paperclip scientist pursued by the Justice Department's Nazi-hunting office.", source: "osi" },
    ],
    timeline: [
      { date: "July 1945", text: "By this month the War Department is bringing selected German and Austrian scientists to the US for “short-term exploitation”.", source: "osi" },
      { date: "December 1945", text: "Arthur Rudolph, former operations director at Mittelwerk, arrives in the United States.", source: "osi" },
      { date: "3 September 1946", text: "President Truman approves Paperclip. “Nominal participants” in the Nazi Party may be admitted, “active supporters” may not.", source: "iwg" },
      { date: "1950", text: "Von Braun's team moves to Redstone Arsenal in Alabama to design ballistic missiles for the Army.", source: "vonBraun" },
      { date: "October 1984", text: "Rudolph leaves for Germany and gives up his US citizenship under an agreement that avoids prosecution.", source: "osi" },
      { date: "2007", text: "The Interagency Working Group reports to Congress on the declassification of war crimes records.", source: "iwg" },
    ],
    records: [
      cia("Documents for Project Paperclip, including Joint Intelligence Objectives Agency reports", "00010786"),
      cia("Operation Paperclip", "cia-rdp88-01070r000100200004-9", true),
      cia("‘Paperclip’: Some Nazis' Ticket to U.S.", "cia-rdp90-01208r000100140087-3", true),
      { title: "Records of the Office of the Secretary of Defense: foreign scientist case files", holder: "National Archives", url: "https://www.archives.gov/iwg/declassified-records/rg-330-defense-secretary" },
    ],
    indexQuery: "Paperclip",
    articles: [{ slug: "operation-paperclip-us-recruitment-nazi-scientists-mpmijrlt", title: "Operation Paperclip: The US Government's Recruitment of Nazi Scientists" }],
    related: ["project-artichoke", "mkultra", "cia-ufo-files"],
    faq: [
      { question: "How many scientists came to America under Operation Paperclip?", answer: "The National Archives holds files on over 1,500 German and other foreign specialists brought to the United States under Paperclip and similar programs." },
      { question: "Was Wernher von Braun part of Operation Paperclip?", answer: "Yes. He came with an initial group of about 125 people who worked on rockets for the US Army at Fort Bliss, Texas. He later directed NASA's Marshall Space Flight Center." },
    ],
  },
  {
    slug: "cointelpro",
    name: "COINTELPRO",
    title: "COINTELPRO: FBI files, targets and timeline",
    description: "The FBI's secret campaign against domestic groups from 1956 to 1971: the five target programs, 2,370 approved actions, the letter to Martin Luther King, and the records.",
    period: "1956–1971",
    agency: "FBI",
    summary: [
      "COINTELPRO, short for counterintelligence program, was a series of secret FBI operations against groups inside the United States. The aim was not to gather evidence of crimes but to “disrupt” and “neutralize” the people targeted.",
      "It came to light because burglars broke into a small FBI office in Pennsylvania in 1971 and gave what they found to the press. The Senate's Church Committee documented the rest.",
    ],
    established: [
      { text: "The FBI approved 2,370 separate actions, from anonymous mailings to falsely labeling members of violent groups as informers.", source: "church3" },
      { text: "There were five programs, aimed at the Communist Party, the Socialist Workers Party, white hate groups, Black nationalist groups and the New Left.", source: "church3" },
      { text: "The Senate committee called it a vigilante operation aimed squarely at preventing the exercise of First Amendment rights of speech and association.", source: "church3" },
    ],
    notEstablished: [
      { text: "That the letter sent to Martin Luther King was written to make him kill himself. He and his associates read it that way; a senior FBI official conceded it could be read so, but said he recalled no such discussion.", source: "church3" },
      { text: "That every action had a serious effect. The committee described many of them as more silly than repellent, and others as abhorrent in a free society.", source: "church3" },
    ],
    timeline: [
      { date: "1956", text: "The first program begins, against the Communist Party USA.", source: "church3" },
      { date: "1961", text: "The Socialist Workers Party program begins.", source: "church3" },
      { date: "1964", text: "The program against white hate groups begins. In November the FBI mails Martin Luther King a tape made by hidden microphone, with an anonymous letter.", source: "church3" },
      { date: "August 1967", text: "A program is opened against “Black Nationalist–Hate Groups”. Its targets include King and his organization.", source: "kingInstitute" },
      { date: "4 December 1969", text: "Black Panther leaders Fred Hampton and Mark Clark are killed in a raid on Hampton's apartment. William O'Neal, employed by the FBI, had infiltrated the party.", source: "hampton" },
      { date: "8 March 1971", text: "The FBI office in Media, Pennsylvania, is broken into. Some of the stolen papers carry the word COINTELPRO.", source: "church3" },
      { date: "27 April 1971", text: "The FBI ends the programs “for security reasons”.", source: "church3" },
      { date: "23 April 1976", text: "The Church Committee publishes its study of COINTELPRO in Book III of its final report.", source: "church3" },
    ],
    records: [
      { title: "FBI Vault: COINTELPRO", holder: "FBI", url: "https://vault.fbi.gov/cointel-pro" },
      cia("Instructions on the COINTELPRO Notification Program", "cia-rdp77m00144r000800070056-9", true),
      cia("Levi Calls COINTELPRO ‘Foolish’", "cia-rdp90-01208r000100250013-2", true),
      govinfo("COINTELPRO Full Disclosure Act", "US Congress, 2026", "BILLS-119hr7220ih"),
    ],
    indexQuery: "COINTELPRO",
    articles: [
      { slug: "unveiling-cointelpro-fbi-secret-surveillance-mp6vsmf0", title: "Unveiling COINTELPRO: The FBI's Secret Surveillance Program" },
      { slug: "church-committee-cia-spying-americans-mpwmuv45", title: "The Church Committee Revelations" },
    ],
    related: ["mkultra", "jfk-assassination-records", "phoenix-program"],
    faq: [
      { question: "What does COINTELPRO stand for?", answer: "It is the FBI's acronym for “counterintelligence program”. The Senate committee said “covert action” would be a more accurate term for what was done." },
      { question: "How was COINTELPRO discovered?", answer: "Documents taken in the break-in at the FBI office in Media, Pennsylvania, on 8 March 1971 carried the word. Reporter Carl Stern then sued for the related records." },
      { question: "When did COINTELPRO end?", answer: "The FBI officially ended the programs on 27 April 1971. The Senate committee noted that its instructions still allowed similar action in exceptional cases." },
    ],
  },
  {
    slug: "prism",
    name: "PRISM",
    title: "PRISM: NSA program, Snowden slides and timeline",
    description: "What the NSA's PRISM program collects, what the leaked Snowden slides show, where the “direct access” claim stands, and the status of Section 702 after the 2026 lapse.",
    period: "2007–present",
    agency: "NSA, with the FBI and CIA",
    summary: [
      "PRISM is the name the public knows for one way the US government collects emails, chats and files: it sends an account identifier, such as an email address, to an American internet company, and the company must hand over the messages to and from that account. Its legal basis is Section 702 of the Foreign Intelligence Surveillance Act.",
      "The program became public in June 2013 through documents leaked by Edward Snowden. That it exists is not in dispute. What has been argued over is how the companies' data is reached, how many Americans' messages are swept in, and whether searching those messages should need a warrant.",
    ],
    established: [
      { text: "Under PRISM the government sends a “selector”, such as an email address, to a US provider, which is compelled to give it the communications sent to or from that selector. Telephone calls are not part of it.", source: "pclob2014" },
      { text: "The leaked NSA slides name nine providers: Microsoft, Yahoo, Google, Facebook, PalTalk, YouTube, Skype, AOL and Apple. They put the program's cost at about $20 million a year.", source: "prismSlides" },
      { text: "As of mid-2011, 91 percent of the internet communications the NSA acquired each year under Section 702 came through PRISM.", source: "pclob2014" },
      { text: "The law only allows non-US persons abroad to be targeted, but Americans who communicate with them are collected too. The oversight board called the scope of this “unknown and potentially large”.", source: "pclob2014" },
      { text: "An estimated 89,138 people were targeted under Section 702 in 2013.", source: "pclob2014" },
      { text: "By 2022 the figure for the year was about 246,073.", source: "pclob2023" },
    ],
    notEstablished: [
      { text: "That the NSA taps directly into the companies' servers, as first reported. The Director of National Intelligence answered that the government does not unilaterally obtain information from provider servers, and that the provider knows of each order.", source: "dni702" },
      { text: "That PRISM collects everyone's messages in bulk. The oversight board found that it works by targeting specific accounts, and that key words cannot be used as selectors.", source: "pclob2014" },
      { text: "Which companies take part. The names come from the leaked slides; the board noted in 2014 that the government had not declassified which providers had received orders.", source: "pclob2014" },
    ],
    timeline: [
      { date: "August 2007", text: "Congress passes the Protect America Act, a temporary law and the forerunner of Section 702.", source: "pclob2026" },
      { date: "11 September 2007", text: "PRISM collection begins with Microsoft, according to the leaked slides. Yahoo follows in March 2008 and Google in January 2009.", source: "prismSlides" },
      { date: "10 July 2008", text: "The FISA Amendments Act becomes law and creates Section 702.", source: "faa2008" },
      { date: "3 October 2011", text: "The surveillance court finds part of the NSA's other Section 702 method, “upstream” collection from the internet backbone, deficient on statutory and constitutional grounds.", source: "fisc2011" },
      { date: "October 2012", text: "Apple is added, the last of the nine providers on the slide.", source: "prismSlides" },
      { date: "6 June 2013", text: "The Washington Post and The Guardian report on PRISM.", source: "crsLeaks" },
      { date: "8 June 2013", text: "The Director of National Intelligence confirms the name, calling PRISM an internal government computer system and not an undisclosed collection or data mining program.", source: "dni702" },
      { date: "14 June 2013", text: "A criminal complaint charges Snowden with theft of government property and two offenses under the Espionage Act. It is unsealed a week later.", source: "snowdenCharges" },
      { date: "2 July 2014", text: "The Privacy and Civil Liberties Oversight Board concludes that PRISM is clearly authorized by the statute, but that some parts of the wider Section 702 program come close to the line of constitutional reasonableness.", source: "pclob2014" },
      { date: "2017", text: "The NSA suspends “abouts” collection, the upstream practice of taking messages that only mention a target.", source: "pclob2023" },
      { date: "2023–2025", text: "FBI searches of Section 702 data for US persons fall from 57,094 to 7,413 a year.", source: "pclob2026" },
      { date: "30 April 2026", text: "Congress extends the law for a few weeks, to 12 June 2026.", source: "fisaJune2026" },
      { date: "June 2026", text: "The authority expires. Certifications the court had already approved stay in force, so collection under them can continue.", source: "fisaDec2026" },
      { date: "December 2026", text: "Congress passes an extension to 17 June 2027 without a warrant requirement. It takes effect only after conditions are met, among them the release of a surveillance court opinion.", source: "fisaDec2026" },
    ],
    records: [
      { title: "PRISM/US-984XN Overview, April 2013", holder: "NSA, leaked", url: DOSSIER_SOURCES.prismSlides.url },
      { title: "Facts on the Collection of Intelligence Pursuant to Section 702", holder: "Director of National Intelligence", url: DOSSIER_SOURCES.dni702.url },
      { title: "Memorandum Opinion, 3 October 2011", holder: "Foreign Intelligence Surveillance Court", url: DOSSIER_SOURCES.fisc2011.url },
      { title: "The Snowden Affair: 2013 document collection", holder: "National Security Archive", url: "https://nsarchive2.gwu.edu/NSAEBB/NSAEBB436/" },
      govinfo("FISA Amendments Act of 2008", "US Congress", "PLAW-110publ261"),
      govinfo("Reforming Intelligence and Securing America Act (2024)", "US Congress", "PLAW-118publ49"),
    ],
    indexQuery: "Foreign Intelligence Surveillance",
    articles: [
      { slug: "echelon-global-surveillance-network-mt88385k", title: "Echelon: The Global Surveillance Network Governments Don't Talk About" },
      { slug: "church-committee-cia-spying-americans-mpwmuv45", title: "The Church Committee Revelations" },
    ],
    related: ["cointelpro", "iran-contra", "mkultra"],
    faq: [
      { question: "Is PRISM still running?", answer: "The collection method is. The government now calls it “downstream” collection. The law behind it lapsed in June 2026, but existing court certifications stayed in force, and in December 2026 Congress passed a conditional extension to 17 June 2027." },
      { question: "Does PRISM read Americans' emails?", answer: "Americans cannot be targeted under Section 702. Their messages are collected when they communicate with a foreign target, and agencies can search that data under court-approved rules. Whether such searches should need a warrant is the main dispute in Congress." },
      { question: "Did the NSA have direct access to Google and Facebook servers?", answer: "That was the first reporting in June 2013. The government denied it, and the oversight board later described a process in which the FBI sends account identifiers to a company, which then hands over the communications." },
    ],
  },
];

export function findDossier(slug: string) {
  return DOSSIERS.find((dossier) => dossier.slug === slug);
}

/** Dossiers that list this article, for the link back from the article page. */
export function dossiersForArticle(slug: string) {
  return DOSSIERS.filter(({ articles }) => articles.some((article) => article.slug === slug)).map(({ slug, name }) => ({ slug, name }));
}

/** The sources a dossier cites, once each, in order of first use. */
export function dossierSources(dossier: Dossier): (DossierSource & { id: SourceId })[] {
  const ids = [...dossier.established, ...dossier.notEstablished, ...dossier.timeline].map(({ source }) => source);
  return [...new Set(ids)].map((id) => ({ id, ...DOSSIER_SOURCES[id] }));
}
