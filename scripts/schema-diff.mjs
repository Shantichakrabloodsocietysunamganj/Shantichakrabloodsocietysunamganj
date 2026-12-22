#!/usr/bin/env node
// Offline, metadata-only comparison. No DB client, network call or DDL output.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(k => [k,canonical(value[k])]));
  return value;
}
function index(inventory) {
  if (inventory?.format_version !== 1 || inventory.scope !== 'public-metadata' || !Array.isArray(inventory.objects)) {
    throw new Error('Expected a version-1 public-metadata inventory JSON value');
  }
  const result = new Map();
  for (const object of inventory.objects) {
    if (!object || typeof object.kind !== 'string' || !object.kind || typeof object.key !== 'string' || !object.key || !object.signature || typeof object.signature !== 'object' || Array.isArray(object.signature)) {
      throw new Error('Malformed inventory object');
    }
    const key = JSON.stringify([object.kind,object.key]);
    if (result.has(key)) throw new Error(`Duplicate inventory identity: ${key}`);
    result.set(key,object);
  }
  return result;
}
export function compareInventories(expected, target) {
  const source = index(expected), actual = index(target);
  const report = { format_version:1, scope:'public-metadata', missing_in_target:[], unexpected_in_target:[], changed:[] };
  for (const [key,entry] of source) {
    const other = actual.get(key);
    const identity = { kind:entry.kind, key:entry.key };
    if (!other) report.missing_in_target.push(identity);
    else if (JSON.stringify(canonical(entry.signature)) !== JSON.stringify(canonical(other.signature))) {
      const fields = [...new Set([...Object.keys(entry.signature),...Object.keys(other.signature)])].sort()
        .filter(field => JSON.stringify(canonical(entry.signature[field])) !== JSON.stringify(canonical(other.signature[field])));
      report.changed.push({ ...identity, fields });
    }
  }
  for (const [key,entry] of actual) if (!source.has(key)) report.unexpected_in_target.push({ kind:entry.kind,key:entry.key });
  for (const list of [report.missing_in_target,report.unexpected_in_target,report.changed]) {
    list.sort((a,b) => a.kind.localeCompare(b.kind,'en') || a.key.localeCompare(b.key,'en'));
  }
  report.equal = !report.missing_in_target.length && !report.unexpected_in_target.length && !report.changed.length;
  return report;
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    if (process.argv.length !== 4) throw new Error('Usage: node scripts/schema-diff.mjs expected.json target.json');
    const [expected,target] = await Promise.all(process.argv.slice(2).map(async file => JSON.parse(await readFile(file,'utf8'))));
    const report = compareInventories(expected,target);
    console.log(JSON.stringify(report,null,2));
    process.exitCode = report.equal ? 0 : 1;
  } catch (error) { console.error(error.message); process.exitCode = 2; }
}
