import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { drawKopSurat, KOP_SURAT } from './pdfGenerator';

test('drawKopSurat renders RS PRIMA HUSADA SENGKANG without straight lines or logo images', () => {
  const texts: string[] = [];
  let lineCalls = 0;
  let imageCalls = 0;

  const mockDoc = {
    internal: {
      pageSize: {
        getWidth: () => 210,
      },
    },
    setFont: () => {},
    setFontSize: () => {},
    setTextColor: () => {},
    setDrawColor: () => {},
    setLineWidth: () => {},
    text: (val: string) => {
      texts.push(val);
    },
    line: () => {
      lineCalls += 1;
    },
    addImage: () => {
      imageCalls += 1;
    },
  } as any;

  drawKopSurat(mockDoc, 'LAPORAN TEST', 'Subjudul Test');

  assert.equal(KOP_SURAT.rsud, 'RS PRIMA HUSADA SENGKANG');
  assert.ok(texts.includes('RS PRIMA HUSADA SENGKANG'));
  assert.ok(texts.includes('LAPORAN TEST'));
  assert.ok(texts.includes('Subjudul Test'));
  assert.equal(lineCalls, 0);
  assert.equal(imageCalls, 0);
});

test('pdfGenerator omits all NIP strings from PDF printouts', () => {
  const source = fs.readFileSync(path.join(process.cwd(), 'src/utils/pdfGenerator.ts'), 'utf8');
  assert.equal(/NIP\.|NIP:|19941017|19780512|19860510/i.test(source), false);
});

