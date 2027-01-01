const WALL_TITLE = /just a moment|access denied|verify you are human|robot check|attention required|security verification/i;
const WALL_TEXT = /performing security verification|verif(?:y|ying) (?:that )?you are (?:not a bot|not a robot|human)|enable javascript and cookies to continue|checking your browser before|target url returned error [45]\d\d/i;
/** A wall is short. A long article may quote these words. */
const WALL_MAX_CHARS = 1500;

/** True when a site answered with its bot check or refusal instead of the page. */
export function isBlockedPage(title: string, text = ""): boolean {
  return text.length < WALL_MAX_CHARS && (WALL_TITLE.test(title) || WALL_TEXT.test(text));
}
