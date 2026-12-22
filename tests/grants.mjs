import { test } from "node:test";
import assert from "node:assert/strict";
import { expand, difference } from "../src/lib/grants.ts";
const catalog = ["a:read","a:write","a:*","b:read","c:*"].map((slug,i)=>({slug,id:i+1}));
test("expansion is explicit, distinct and scoped",()=>{
  const state = expand(catalog,[catalog[0],catalog[2]]);
  assert.deepEqual(state.options.map(p=>p.id),[1,2,4]);
  assert.deepEqual([...state.ids],[1,2]);
  assert.deepEqual(state.unresolved,[]);
  assert.deepEqual(expand(catalog,[catalog[4]]).unresolved,["c:*"]);
});
test("difference preserves the local choices on conflict",()=>{
  const local = new Set([1,2]);
  const delta = difference(catalog,local,new Set([2,4]));
  assert.deepEqual(delta,{local:["a:read"],remote:["b:read"]});
  assert.deepEqual([...local],[1,2]);
});
