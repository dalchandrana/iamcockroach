/** Escape PostgREST filter metacharacters in ilike patterns. */
export function escapePostgrestIlike(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/%/g, "\\%")
    .replace(/_/g, "\\_")
    .replace(/,/g, "")
    .replace(/\(/g, "")
    .replace(/\)/g, "");
}

export function postSearchOrFilter(query: string): string {
  const q = escapePostgrestIlike(query.trim());
  return `title.ilike.%${q}%,body.ilike.%${q}%`;
}

export function burrowSearchOrFilter(query: string): string {
  const q = escapePostgrestIlike(query.trim());
  return `name.ilike.%${q}%,display_name.ilike.%${q}%,description.ilike.%${q}%`;
}
