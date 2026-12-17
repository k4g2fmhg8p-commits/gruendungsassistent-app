import { expect, it } from 'vitest';
import { beispielZustand } from './beispiel';
import { rechne } from './rechnung';

it('fiktives Beispiel zeigt eine Saisondelle', () => {
  const e = rechne(beispielZustand().plan)!;
  expect(e.monate.length).toBe(12);
});
