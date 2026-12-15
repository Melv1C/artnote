import { describe, expect, it } from 'vite-plus/test';
import { foldText } from './fold-text';

describe('foldText', () => {
  it('drops case, accents and the apostrophe’s style and spells out ligatures', () => {
    expect(foldText('Œuvre d’Ève, Cæsar')).toBe("oeuvre d'eve, caesar");
  });
});
