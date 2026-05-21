/** URL path for a burrow (e.g. /c/TheHive) */
export function burrowPath(name: string, subpath?: string): string {
  const base = `/c/${encodeURIComponent(name)}`;
  return subpath ? `${base}/${subpath.replace(/^\//, "")}` : base;
}

/** Display label (e.g. c/TheHive) */
export function burrowLabel(name: string): string {
  return `c/${name}`;
}
