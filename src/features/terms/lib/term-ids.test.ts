import { describe, expect, it } from 'vite-plus/test';

import { termIdsIn } from './term-ids';

describe(termIdsIn, () => {
  it('reads every marked term once', () => {
    const html =
      '<p>Les <span data-term-id="t1">glacis</span> et le <span data-term-id="t2">sfumato</span>, encore des <span data-term-id="t1">glacis</span>.</p>';

    expect(termIdsIn(html)).toStrictEqual(['t1', 't2']);
  });

  it('reads a mark inside or around other formatting', () => {
    const html =
      '<p><strong><span data-term-id="t1">glacis</span></strong> <span class="x" data-term-id="t2"><em>sfumato</em></span></p>';

    expect(termIdsIn(html)).toStrictEqual(['t1', 't2']);
  });

  it('finds nothing without marks', () => {
    expect(termIdsIn('<p>Un <strong>polyptyque</strong>.</p>')).toStrictEqual([]);
    expect(termIdsIn(null)).toStrictEqual([]);
  });

  it('skips malformed attributes', () => {
    const html =
      '<p><span data-term-id="">a</span><span data-term-id>b</span><span data-term-id=t3>c</span><span data-term-idx="t4">d</span><div data-term-id="t5">e</div></p>';

    expect(termIdsIn(html)).toStrictEqual([]);
  });
});
