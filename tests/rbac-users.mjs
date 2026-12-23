import { test } from "node:test";
import assert from "node:assert/strict";
import { searchUsers, validId } from "../src/lib/rbac-users.ts";

test("search projects only matching user identifiers and names", () => {
  const users = [{ id: 1, name: "João", username: "joao", createdAt: "private" }];
  assert.deepEqual(searchUsers(users, " JOÃO "), [{ id: 1, name: "João", username: "joao" }]);
  assert.deepEqual(searchUsers(users, " "), []);
  assert.equal(searchUsers(users, "JOAO").length, 1);
  assert.equal(searchUsers(Array(25).fill(users[0]), "joao").length, 20);
});

test("rejects invalid role and user ids", () => {
  assert.ok(validId(1));
  for (const id of [0,-1,1.2,"1","../roles",null]) assert.equal(validId(id),false);
});
