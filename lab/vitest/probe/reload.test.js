import { expect, test } from 'vitest';
test('reload of the test frame itself', async () => { location.reload(); await new Promise(r => setTimeout(r, 2000)); expect(1).toBe(1); });
