import type { Permission } from "./rbac";

/** Match the API format for new permissions, excluding legacy wildcards. */
export function validPermission(slug: string) {
  return slug.length <= 100 && /^[a-z][a-z0-9_-]*:[a-z][a-z0-9_-]*$/.test(slug);
}

/** Preserve the order of the API catalog while filtering by resource or action. */
export function filterPermissions(items: Permission[], query: string) {
  const term = query.trim().toLowerCase();
  const groups = new Map<string, Permission[]>();
  for (const item of items) {
    if (!item.slug.includes(term)) continue;
    const [resource] = item.slug.split(":");
    const group = groups.get(resource) ?? [];
    group.push(item);
    groups.set(resource, group);
  }
  return groups;
}
