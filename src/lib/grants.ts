import type { Permission } from "./rbac";

/** Expand only current explicit actions and retain unknown grants for review. */
export function expand(catalog: Permission[], grants: Permission[]) {
  const options = catalog.filter(p => /^[a-z][a-z0-9_-]*:[a-z][a-z0-9_-]*$/.test(p.slug));
  const ids = new Set<number>();
  const unresolved: string[] = [];
  const wildcards: string[] = [];
  for (const grant of grants) {
    const wildcard = grant.slug.endsWith(":*");
    if (wildcard) wildcards.push(grant.slug);
    const matches = options.filter(p => wildcard ? p.slug.startsWith(grant.slug.slice(0, -1)) : p.id === grant.id);
    if (!matches.length) unresolved.push(grant.slug);
    for (const item of matches) ids.add(item.id);
  }
  return { options, ids, unresolved, wildcards };
}

/** Compare two explicit selections without changing either snapshot. */
export function difference(options: Permission[], local: Set<number>, remote: Set<number>) {
  const only = (a: Set<number>, b: Set<number>) => options.filter(p => a.has(p.id) && !b.has(p.id)).map(p => p.slug);
  return { local: only(local, remote), remote: only(remote, local) };
}
