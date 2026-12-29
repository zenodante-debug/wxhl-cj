import { expect, it } from 'vitest';
import { appendAction, facilityAction } from '../map/actions';
it('仅追加到正文，不重复，不发送', () => {
  const events: string[] = [];
  const field = {
    value: '草稿',
    ownerDocument: { defaultView: { Event } },
    dispatchEvent: (e: Event) => events.push(e.type),
  } as unknown as HTMLTextAreaElement;
  const text = facilityAction(11, 0)!;
  appendAction(field, text);
  appendAction(field, text);
  expect(field.value).toBe('草稿\n前往强化室进行技能升级');
  expect(events).toEqual(['input']);
  expect(facilityAction(17, 0)).toBeUndefined();
  expect(facilityAction(11, 1)).toBeUndefined();
});
