import {test} from 'node:test';
import assert from 'node:assert/strict';
import { validRole, mutationMessage } from '../src/lib/rbac-validation.ts';
test('rejects invalid metadata',()=>{
  assert.ok(validRole('admin_1','Admin'));
  for(const slug of ['*','ADMIN','a:b','a'.repeat(65)]) assert.equal(validRole(slug,'Admin'),false);
  assert.equal(validRole('admin',' '),false);
});
test('explains conflicts without exposing backend errors',()=>{
  assert.match(mutationMessage(409,'ROLE_IN_USE',7),/7/);
  assert.match(mutationMessage(409,'LAST_ADMIN_PROTECTED'),/administrador/);
  assert.match(mutationMessage(403),/negado/);
});
