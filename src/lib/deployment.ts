/**
 * Which of the three environments this code is running in (docs/environments.md).
 *
 *   live     the `production` branch, www.the-theorist.com
 *   staging  every other Vercel deployment: `main` and the pull request previews
 *   local    `npm run dev` on a developer's machine
 *
 * Anything unrecognised counts as live. A missing variable must never put a staging banner
 * or a noindex tag on the real site.
 */
export type DeploymentStage = "live" | "staging" | "local";

export function deploymentStage(
  env: { VERCEL_ENV?: string; NODE_ENV?: string } = process.env,
): DeploymentStage {
  if (env.VERCEL_ENV === "preview") return "staging";
  if (env.VERCEL_ENV !== "production" && env.NODE_ENV === "development") return "local";
  return "live";
}
