export function profilePath(username: string): string {
  return `/u/${encodeURIComponent(username)}`;
}

export function profileLabel(username: string): string {
  return `u/${username}`;
}
