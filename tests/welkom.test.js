import { describe, it, expect } from 'vitest';
import { welkom } from '../src/welkom.js';

describe('welkomstscherm', () => {
  it('legt in Safari uit hoe je de app op het beginscherm zet', () => {
    const html = welkom({ versie: '13 dec.', opBeginscherm: false });
    expect(html).toContain('Zet op beginscherm');
    expect(html).toContain('Versie 13 dec.');
  });
  it('laat de uitleg weg als de app al op het beginscherm staat', () => {
    expect(welkom({ opBeginscherm: true })).not.toContain('deelknop');
  });
});
