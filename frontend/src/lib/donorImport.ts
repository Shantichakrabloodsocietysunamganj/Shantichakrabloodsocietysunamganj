import { normalizeBdPhone } from './phone';

// One physical line per record. Reject malformed quotes instead of shifting columns.
function fields(line: string) {
  const cells: string[] = [];
  const pattern = /\s*(?:"((?:[^"]|"")*)"\s*|([^",]*)),/y;
  const input = line + ',';
  while (pattern.lastIndex < input.length) {
    const match = pattern.exec(input);
    if (!match) return [];
    cells.push((match[1] ?? match[2]).replace(/""/g, '"').trim());
  }
  return cells;
}

type Row = { full_name: string; phone: string; blood_group: string; district: string; upazila: string; public_visible: false; is_available: false };

export function reviewDonors(text: string, en = false) {
  const rows: Row[] = [];
  const errors: string[] = [];
  const lines = text.split(/\r\n?|\n/);
  const header = fields(lines[0].toLowerCase());
  const indexes = [/^(full[ _]?name|name|নাম|পূর্ণ নাম)$/, /^(phone([ _]?number)?|ফোন|মোবাইল|ফোন নম্বর)$/, /^(blood[ _]?group|group|রক্তের গ্রুপ|গ্রুপ)$/, /^(district|জেলা)$/, /^(upazila|উপজেলা)$/].map(re => {
    const matches = header.map((h,i) => re.test(h) ? i : -1).filter(i => i >= 0);
    return matches.length > 1 ? -2 : matches[0] ?? -1;
  });
  if (indexes.includes(-2) || indexes.slice(0,3).includes(-1)) {
    errors.push(en ? 'Check headers: name, phone and group are required. Do not repeat columns.' : 'হেডার যাচাই করুন। নাম, ফোন ও গ্রুপ আবশ্যক। একই কলাম দুবার দেবেন না।');
    return {rows, errors};
  }
  const seen = new Map<string, number>();
  lines.forEach((line,i) => {
    if (!i || !line.trim()) return;
    const cells = fields(line);
    const [full_name, raw, group, district, upazila] = indexes.map(j => cells[j] ?? '');
    const phone = normalizeBdPhone(raw);
    const blood_group = group.toUpperCase();
    const fail = (msg:string) => errors.push(`${en ? 'Line' : 'লাইন'} ${i+1}: ${msg}`);
    if (cells.length !== header.length) return fail(en ? 'Check quotes and column count' : 'উদ্ধৃতি ও কলাম সংখ্যা যাচাই করুন');
    if (!full_name) return fail(en ? 'Missing name' : 'নাম নেই');
    if (!phone || !/^01[3-9]/.test(phone) || !/^\+?[০-৯0-9 ()-]+$/.test(raw)) return fail(en ? 'Invalid mobile number' : 'মোবাইল নম্বর সঠিক নয়');
    if (!/^(AB|A|B|O)[+-]$/.test(blood_group)) return fail(en ? 'Invalid blood group' : 'রক্তের গ্রুপ সঠিক নয়');
    const first = seen.get(phone);
    if (first) return fail(en ? `Same phone as line ${first}` : `${first} নম্বর লাইনের ফোন আবার এসেছে`);
    seen.set(phone, i+1);
    rows.push({full_name, phone, blood_group, district: district || 'সুনামগঞ্জ', upazila, public_visible:false, is_available:false});
  });
  if (!rows.length && !errors.length) errors.push(en ? 'No donor rows' : 'দাতার তথ্য নেই');
  return {rows, errors};
}
