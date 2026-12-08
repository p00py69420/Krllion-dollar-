/**
 * Read a bank statement in the browser: .csv or .xlsx → rows of text cells.
 * No library: .xlsx is a zip of XML files, unpacked with the browser's DecompressionStream and DOMParser.
 * The file never leaves the admin's browser; only the mapped rows (date, amount, description, ID) are sent.
 */

const MAX_UNZIPPED = 40 * 1024 * 1024;

export async function readStatement(file: File): Promise<string[][]> {
  const buf = await file.arrayBuffer();
  const head = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
  const isZip = head[0] === 0x50 && head[1] === 0x4b;
  if (isZip) return readXlsx(buf);
  if (/\.xls$/i.test(file.name)) throw new Error('Old .xls files are not supported: open it in Excel and save as .xlsx or .csv.');
  return parseCsv(decode(buf));
}

function decode(buf: ArrayBuffer): string {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^﻿/, ''); }
  catch { return new TextDecoder('windows-1251').decode(buf); }
}

/** RFC 4180 CSV with the delimiter guessed from the first lines (comma, semicolon or tab). */
export function parseCsv(text: string): string[][] {
  const sample = text.split(/\r?\n/).slice(0, 10).join('\n');
  const delim = [',', ';', '\t'].map(d => ({ d, n: sample.split(d).length })).sort((a, b) => b.n - a.n)[0].d;
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(c => c.trim())).filter(r => r.some(Boolean));
}

/* ---------- xlsx ---------- */

async function unzip(buf: ArrayBuffer, wanted: (name: string) => boolean): Promise<Map<string, string>> {
  const v = new DataView(buf);
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Not a valid .xlsx file.');
  const entries = v.getUint16(eocd + 10, true);
  let p = v.getUint32(eocd + 16, true);
  const out = new Map<string, string>();
  let total = 0;
  for (let n = 0; n < entries; n++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('Damaged .xlsx file.');
    const method = v.getUint16(p + 10, true), comp = v.getUint32(p + 20, true), size = v.getUint32(p + 24, true);
    const nameLen = v.getUint16(p + 28, true), extra = v.getUint16(p + 30, true), comment = v.getUint16(p + 32, true);
    const local = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(buf, p + 46, nameLen));
    p += 46 + nameLen + extra + comment;
    if (!wanted(name)) continue;
    total += size;
    if (total > MAX_UNZIPPED) throw new Error('File is too large.');
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    const data = new Uint8Array(buf, start, comp);
    let bytes: ArrayBuffer;
    if (method === 0) bytes = data.slice().buffer;
    else if (method === 8) bytes = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    else throw new Error('Unsupported .xlsx compression.');
    out.set(name, new TextDecoder().decode(bytes));
  }
  return out;
}

const colIndex = (ref: string) => {
  const letters = ref.replace(/\d+$/, '');
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

/** Excel stores dates as days since 1899-12-30; a fraction is the time of day. */
const excelDate = (n: number) => new Date(Math.round((n - 25569) * 86400_000)).toISOString().slice(0, n % 1 ? 16 : 10).replace('T', ' ');

async function readXlsx(buf: ArrayBuffer): Promise<string[][]> {
  const files = await unzip(buf, n => n === 'xl/sharedStrings.xml' || n === 'xl/styles.xml' || /^xl\/worksheets\/sheet\d+\.xml$/.test(n));
  const xml = (s: string | undefined) => (s ? new DOMParser().parseFromString(s, 'application/xml') : null);
  const shared = [...(xml(files.get('xl/sharedStrings.xml'))?.getElementsByTagName('si') ?? [])]
    .map(si => [...si.getElementsByTagName('t')].map(t => t.textContent ?? '').join(''));
  // Which cell styles are dates, so date cells read as 2026-12-08 instead of 46364.
  const styles = xml(files.get('xl/styles.xml'));
  const dateFmt = new Set([14, 15, 16, 17, 22, 45, 46, 47]);
  for (const f of [...(styles?.getElementsByTagName('numFmt') ?? [])]) if (/[dy]/i.test(f.getAttribute('formatCode') ?? '')) dateFmt.add(Number(f.getAttribute('numFmtId')));
  const xfs = [...(styles?.getElementsByTagName('cellXfs')[0]?.getElementsByTagName('xf') ?? [])].map(x => dateFmt.has(Number(x.getAttribute('numFmtId'))));
  const sheetName = [...files.keys()].filter(n => n.startsWith('xl/worksheets/')).sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]))[0];
  const sheet = xml(files.get(sheetName));
  if (!sheet) throw new Error('No worksheet found.');
  const rows: string[][] = [];
  for (const r of [...sheet.getElementsByTagName('row')]) {
    const row: string[] = [];
    for (const c of [...r.getElementsByTagName('c')]) {
      const i = colIndex(c.getAttribute('r') ?? 'A');
      const type = c.getAttribute('t');
      const raw = c.getElementsByTagName('v')[0]?.textContent ?? '';
      let val: string;
      if (type === 's') val = shared[Number(raw)] ?? '';
      else if (type === 'inlineStr') val = [...c.getElementsByTagName('t')].map(t => t.textContent ?? '').join('');
      else if (!type || type === 'n') val = raw && xfs[Number(c.getAttribute('s') ?? -1)] ? excelDate(Number(raw)) : raw;
      else val = raw;
      row[i] = val.trim();
    }
    rows.push(Array.from(row, x => x ?? ''));
  }
  return rows.filter(r => r.some(Boolean));
}
