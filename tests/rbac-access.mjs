import test from "node:test";
import assert from "node:assert/strict";
import { rbacStatus, rbacLinks } from "../src/lib/rbac-access.ts";

test("401 without session or expired, 403 for missing grants", () => {
  assert.equal(rbacStatus(null), 401);
  assert.equal(rbacStatus({ expired: true }), 401);
  for (const permissions of [undefined, [], ["role:*"], ["audit:read"]]) {
    const session = { expired: false, permissions };
    assert.equal(rbacStatus(session), 403);
    assert.deepEqual(rbacLinks(session), []);
  }
  assert.equal(rbacStatus({ expired: false, permissionsAvailable: false, permissions: ["role:assign"] }), 403);
});

test("only role:assign grants navigation", () => {
  const session = { expired: false, permissions: ["role:assign"] };
  assert.equal(rbacStatus(session), 200);
  assert.deepEqual(rbacLinks(session).map(link => link.href), ["/admin/roles", "/admin/permissoes"]);
});
