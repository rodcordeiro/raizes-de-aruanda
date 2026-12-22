import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validPermission, filterPermissions} from '../src/lib/permission-catalog.ts';

test('permission follows the API slug contract', () => {
  for(const value of ['abc','a:*','a:B','é:b','a:','a:b:c','a:b'+'c'.repeat(98)]) assert.equal(validPermission(value),false);
  assert.ok(validPermission('foo-bar:abc_1'));
});
test('search retains resource groups and shows legacy slugs', () => {
  const items=[{id:1,slug:'foo:read'},{id:2,slug:'foo:*'},{id:3,slug:'bar:write'}];
  assert.deepEqual([...filterPermissions(items,' Foo ')],[['foo',items.slice(0,2)]]);
  assert.equal(filterPermissions(items,'not-found').size,0);
});
