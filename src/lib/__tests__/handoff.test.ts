// @vitest-environment happy-dom
/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { sendTargets, takeHandoff, writeHandoff } from '../handoff';
import { TOOLS } from '../../tools/registry';

describe('handoff', () => {
  it('is read once, and only by the tool it was sent to', () => {
    expect(writeHandoff('json-schema', { data: '{"a":1}' })).toBe(true);
    expect(takeHandoff('json-formatter')).toBeNull();
    expect(takeHandoff('json-schema')).toEqual({ data: '{"a":1}' });
    expect(takeHandoff('json-schema')).toBeNull();
  });

  it('ignores garbage in storage', () => {
    sessionStorage.setItem('devkit-handoff', 'not json');
    expect(takeHandoff('json-schema')).toBeNull();
  });

  it('lists every tool that accepts an available output, with its extra values', () => {
    const targets = sendTargets(TOOLS, { json: '{"a":1}', csv: '' }, 'json-formatter');
    const ids = targets.map((t) => t.tool.id);
    expect(ids).toEqual(expect.arrayContaining(['json-schema', 'json-to-types', 'json-diff', 'xml-json', 'csv-json-converter', 'yaml-json-converter']));
    expect(ids).not.toContain('json-formatter');
    expect(ids).not.toContain('csv-analyzer');
    expect(targets.find((t) => t.tool.id === 'xml-json')?.values).toEqual({ direction: 'json2xml', input: '{"a":1}' });
    expect(sendTargets(TOOLS, {}, 'x')).toEqual([]);
  });

  it('only points at keys the target tool really has', () => {
    // Every accepted key must be a useToolState / useLocalInput key in the target component source.
    const files = import.meta.glob('../../tools/**/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    const all = Object.values(files).join('\n');
    for (const tool of TOOLS) {
      for (const a of tool.accepts ?? []) {
        expect(all, `${tool.id}.${a.key}`).toMatch(new RegExp(`use(?:ToolState|LocalInput)(?:<[^>]*>)?\\('${a.key}'`));
      }
    }
  });
});
