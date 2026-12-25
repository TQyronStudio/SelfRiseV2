import { draftOf, dropDraft, keepDraft } from '../entryDraft';

afterEach(() => {
  dropDraft(null);
  dropDraft('a');
  dropDraft('b');
});

describe('words written but not saved', () => {
  it('wait for the next time, exactly as typed and of its kind', () => {
    keepDraft(null, 'self-praise', 'A calm morning ');
    expect(draftOf(null)).toEqual({ type: 'self-praise', text: 'A calm morning ' });
  });

  it('a new entry and an edited one never mix, nor two edited ones', () => {
    keepDraft(null, 'gratitude', 'new');
    keepDraft('a', 'gratitude', 'edited');
    expect(draftOf(null)?.text).toBe('new');
    expect(draftOf('a')?.text).toBe('edited');
    expect(draftOf('b')).toBeNull();
    dropDraft('b');
    expect(draftOf('a')?.text).toBe('edited');
  });

  it('go once they are saved or thrown away', () => {
    keepDraft(null, 'gratitude', 'new');
    dropDraft(null);
    expect(draftOf(null)).toBeNull();
  });

  it('an emptied field keeps nothing, and clears what waited', () => {
    keepDraft(null, 'gratitude', 'new');
    keepDraft(null, 'gratitude', '  \n');
    expect(draftOf(null)).toBeNull();
  });
});
