import { describe, expect, it } from 'vitest';
import { exportLibrary, extractVariables, fillTemplate, importLibrary, parseStored, parseTags, searchPrompts, type SavedPrompt } from '../prompt-library';

const p = (over: Partial<SavedPrompt>): SavedPrompt => ({ id: 'x', title: 't', body: 'b', tags: [], updatedAt: 0, ...over });

describe('prompt library', () => {
  it('finds variables once, in order, with accents and spacing', () => {
    expect(extractVariables('Review {{language}} code for {{ goal }}. Use {{language}} idioms. {{ número }}')).toEqual(['language', 'goal', 'número']);
    expect(extractVariables('no vars {single} {{}}')).toEqual([]);
  });

  it('fills variables and leaves empty ones visible', () => {
    expect(fillTemplate('Hi {{name}}, {{ name }}! {{missing}}', { name: 'Ana', missing: '' })).toBe('Hi Ana, Ana! {{missing}}');
  });

  it('parses tags', () => {
    expect(parseTags(' QA, review ,qa,, Tests')).toEqual(['qa', 'review', 'tests']);
  });

  it('searches by text and tag, newest first', () => {
    const list = [
      p({ id: 'a', title: 'Code review', tags: ['dev'], updatedAt: 1 }),
      p({ id: 'b', title: 'Bug report', body: 'steps to reproduce', tags: ['qa'], updatedAt: 3 }),
      p({ id: 'c', title: 'Test plan', tags: ['qa'], updatedAt: 2 }),
    ];
    expect(searchPrompts(list, '', '').map((x) => x.id)).toEqual(['b', 'c', 'a']);
    expect(searchPrompts(list, '', 'qa').map((x) => x.id)).toEqual(['b', 'c']);
    expect(searchPrompts(list, 'REPRODUCE', '').map((x) => x.id)).toEqual(['b']);
  });

  it('round-trips an export and accepts plain arrays, giving fresh ids', () => {
    const list = [p({ id: 'keep?', title: 'A', body: 'Hello {{x}}', tags: ['qa'], updatedAt: 5 })];
    const back = importLibrary(exportLibrary(list));
    expect(back).toHaveLength(1);
    expect(back[0]).toMatchObject({ title: 'A', body: 'Hello {{x}}', tags: ['qa'], updatedAt: 5 });
    expect(back[0].id).not.toBe('keep?');

    const plain = importLibrary('[{"body":"one"},{"title":"Two","body":"two","tags":["X", 3]},{"title":"empty","body":"  "}]');
    expect(plain.map((x) => [x.title, x.tags])).toEqual([['Prompt 1', []], ['Two', ['x']]]);
    expect(() => importLibrary('{"nope":1}')).toThrow(/No prompts/);
  });

  it('validates stored data', () => {
    expect(parseStored(null)).toBeNull();
    expect(parseStored('garbage')).toBeNull();
    expect(parseStored('[{"id":"a","title":"t","body":"b","tags":[]},{"id":1}]')).toHaveLength(1);
  });
});
