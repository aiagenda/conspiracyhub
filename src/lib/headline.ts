const COMMON = new Set(
  ("about after again against amid among another because been before being between both could does doing down during each "
    + "even every first from further have having here into just last like made make many more most much must near never "
    + "news next only other over people reports report said same says should show shows since some still such than that "
    + "their them then there these they this those through today told under until very want wants week were what when "
    + "where which while will with without would year years your").split(" "),
);

/** The words that carry a headline's meaning, for telling whether two texts share a story. */
export function headlineWords(headline: string): string[] {
  const words = headline.toLowerCase().replace(/[’']s\b/g, "").match(/[\p{L}\p{N}]{4,}/gu) ?? [];
  return [...new Set(words)].filter((word) => !COMMON.has(word));
}

/** Two headlines on the same event, even when two outlets word them differently. */
export function sameEvent(a: string, b: string): boolean {
  const left = headlineWords(a);
  const right = new Set(headlineWords(b));
  const shared = left.filter((word) => right.has(word)).length;
  return shared >= 3 && shared / Math.min(left.length, right.size) >= 0.5;
}
