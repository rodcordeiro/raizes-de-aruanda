export type UserOption = { id: number; name: string; username: string };
export type Authorization = { roles: string[]; permissions: string[] };

/** Limit the amount of user data returned to the browser. */
export function searchUsers(users: UserOption[], query: string) {
  const term = query.trim().toLowerCase();
  if (!term) return [];
  return users.filter(user => [user.name, user.username].some(value => value.toLowerCase().includes(term)))
    .slice(0, 20).map(({ id, name, username }) => ({ id, name, username }));
}

export function validId(id: number) {
  return Number.isSafeInteger(id) && id > 0;
}
