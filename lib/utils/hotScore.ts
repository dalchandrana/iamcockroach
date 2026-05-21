export function calculateHotScore(
  upvotes: number,
  downvotes: number,
  createdAt: Date | string
): number {
  const created = typeof createdAt === "string" ? new Date(createdAt) : createdAt;
  const hoursElapsed =
    (Date.now() - created.getTime()) / (1000 * 60 * 60);
  const netScore = upvotes - downvotes;
  return netScore / Math.pow(hoursElapsed + 2, 1.8);
}
