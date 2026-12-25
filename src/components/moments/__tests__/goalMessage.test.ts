import { v4 as uuid } from 'uuid';
import { GOAL_MESSAGES, goalMessageNumber } from '../goalMessage';
import en from '@/src/locales/en';

describe('the congratulation of a finished goal', () => {
  it('real ids (UUIDs, all 36 long) reach all five', () => {
    const seen = new Set(Array.from({ length: 300 }, () => goalMessageNumber(uuid())));
    expect([...seen].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('the same goal always gets the same one', () => {
    const id = uuid();
    expect(goalMessageNumber(id)).toBe(goalMessageNumber(id));
  });

  it('there is a text for each', () => {
    for (let n = 1; n <= GOAL_MESSAGES; n++) {
      expect((en as any).goals.completion[`message${n}`]).toBeTruthy();
    }
  });
});
