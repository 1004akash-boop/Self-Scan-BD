import type { Page } from 'tesseract.js';
import {
  DEFAULT_CONFIDENCE_MAP,
  EMPTY_EXTRACTED_DATA,
  type ConfidenceLevel,
  type DocumentCategory,
  type ExtractedDocumentData,
  type ExtractionResponsePayload,
  type FieldConfidenceMap,
} from '../types';
import { transliterateBengaliNameToEnglish } from './bengaliTransliteration';

export interface OcrLineInput {
  text: string;
  confidence: number;
}

type LabelKind =
  | 'fullNameBnOrEn'
  | 'fullNameEn'
  | 'fatherBnOrEn'
  | 'fatherEn'
  | 'motherBnOrEn'
  | 'motherEn'
  | 'dob'
  | 'nid'
  | 'birthId'
  | 'gender'
  | 'bloodGroup'
  | 'address'
  | 'otherDateOrMeta';

const BENGALI_MONTHS: Record<string, string> = {
  'জানুয়ারি': 'Jan',
  'জানুয়ারি': 'Jan',
  'ফেব্রুয়ারি': 'Feb',
  'ফেব্রুয়ারি': 'Feb',
  'মার্চ': 'Mar',
  'এপ্রিল': 'Apr',
  'মে': 'May',
  'জুন': 'Jun',
  'জুলাই': 'Jul',
  'আগস্ট': 'Aug',
  'সেপ্টেম্বর': 'Sep',
  'অক্টোবর': 'Oct',
  'নভেম্বর': 'Nov',
  'ডিসেম্বর': 'Dec',
};

function bengaliToAsciiDigits(input: string): string {
  return input.replace(/[\u09E6-\u09EF]/g, (ch) => String(ch.charCodeAt(0) - 0x09e6));
}

function mapLineConfidence(rawConf?: number): ConfidenceLevel {
  if (typeof rawConf !== 'number' || Number.isNaN(rawConf)) return 'medium';
  if (rawConf >= 74) return 'high';
  if (rawConf >= 50) return 'medium';
  return 'low';
}

function cleanExtractedText(val: string): string {
  return val
    .replace(/^[\s:：ঃ;=\-–—.|•]+/, '')
    .replace(/[\s|]+$/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function hasBangla(str: string): boolean {
  return /[\u0980-\u09FF]/.test(str);
}

function hasLatin(str: string): boolean {
  return /[A-Za-z]/.test(str);
}

function isNoiseLine(text: string): boolean {
  return /^[\s\-_=+|.•*~:：ঃ;,'"<>()[\]/\\]+$/.test(text);
}

interface LabelRule {
  kind: LabelKind;
  // Matches label phrase itself (not consuming the value)
  pattern: string;
  // Single-word labels require line-start, colon, or clear spacing so they don't match inside names
  strictBoundary?: boolean;
}

const LABEL_RULES: LabelRule[] = [
  // Metadata / non-DOB dates & register book numbers (checked first so they aren't confused with Birth No. or DOB)
  {
    kind: 'otherDateOrMeta',
    pattern:
      "(?:নিবন্ধন\\s*বহি\\s*নং|নিবন্ধনের\\s*তারিখ|সনদ\\s*প্রদানের\\s*তারিখ|প্রদানের\\s*তারিখ|প্রদানকারী|Issue\\s*Date|Date\\s*of\\s*Issue|Registration\\s*Date|Date\\s*of\\s*Registration|Register\\s*No\\.?|Book\\s*No\\.?)",
  },
  // Birth Certificate Number
  {
    kind: 'birthId',
    pattern:
      "(?:Birth\\s*Registration\\s*Number|Birth\\s*Certificate\\s*Number|Birth\\s*Reg\\.?\\s*No\\.?|BRN|জন্ম\\s*নিবন্ধন\\s*নম্বর|জন্ম\\s*নিবন্ধন\\s*নং|নিবন্ধন\\s*নম্বর|নিবন্ধন\\s*নং)",
  },
  // NID Number
  {
    kind: 'nid',
    pattern:
      "(?:জাতীয়\\s*পরিচয়পত্র\\s*(?:নম্বর|নং)|জাতীয়\\s*পরিচয়পত্র\\s*(?:নম্বর|নং)|পরিচয়\\s*পত্র\\s*(?:নম্বর|নং)|পরিচয়পত্র\\s*(?:নম্বর|নং)|National\\s*ID\\s*(?:No\\.?|Number)?|NID\\s*Number|NID\\s*N[o0]\\.?|ID\\s*N[O0]\\.?|[Il]D\\s*NO\\.?)",
  },
  // Multi-word parent & applicant name phrases MUST run before single-word নাম / Name
  {
    kind: 'fatherBnOrEn',
    pattern: "(?:পিতার\\s*নাম)",
  },
  {
    kind: 'fatherEn',
    pattern: "(?:Father(?:['’]?s)?\\s*Name)",
  },
  {
    kind: 'motherBnOrEn',
    pattern: "(?:মাতার\\s*নাম)",
  },
  {
    kind: 'motherEn',
    pattern: "(?:Mother(?:['’]?s)?\\s*Name)",
  },
  {
    kind: 'fullNameBnOrEn',
    pattern: "(?:নিবন্ধিত\\s*ব্যক্তির\\s*নাম)",
  },
  {
    kind: 'fullNameEn',
    pattern:
      "(?:Registered\\s*Person(?:['’]s)?\\s*Name|Name\\s*of\\s*(?:Child|Person)|Child(?:['’]s)?\\s*Name|Full\\s*Name)",
  },
  // Date of Birth & Blood Group & Multi-word Address
  {
    kind: 'dob',
    pattern: "(?:Date\\s*[o0]f\\s*Birth|[OD]ate\\s*of\\s*Birth|Birth\\s*Date|DOB|জন্ম\\s*তারিখ|জন্মতারিখ)",
  },
  {
    kind: 'bloodGroup',
    pattern: "(?:Blood\\s*Group|রক্তের\\s*গ্রুপ)",
  },
  {
    kind: 'address',
    pattern:
      "(?:Permanent\\s*Address|Present\\s*Address|Place\\s*of\\s*Birth|বর্তমান\\s*ঠিকানা|স্থায়ী\\s*ঠিকানা|স্থায়ী\\s*ঠিকানা|জন্মস্থান)",
  },
  // Single-word labels (checked only after all multi-word phrases)
  {
    kind: 'fullNameBnOrEn',
    pattern: "(?:নাম|নম)",
    strictBoundary: true,
  },
  {
    kind: 'fullNameEn',
    pattern: "(?:Name|Nane|Narne)",
    strictBoundary: true,
  },
  {
    kind: 'fatherBnOrEn',
    pattern: "(?:পিতা|পতি|পতা)",
    strictBoundary: true,
  },
  {
    kind: 'fatherEn',
    pattern: "(?:Father)",
    strictBoundary: true,
  },
  {
    kind: 'motherBnOrEn',
    pattern: "(?:মাতা|মতা)",
    strictBoundary: true,
  },
  {
    kind: 'motherEn',
    pattern: "(?:Mother)",
    strictBoundary: true,
  },
  {
    kind: 'gender',
    pattern: "(?:Gender|Sex|লিঙ্গ)",
    strictBoundary: true,
  },
  {
    kind: 'address',
    pattern: "(?:Address|ঠিকানা)",
    strictBoundary: true,
  },
];

interface LabelMatchSpan {
  kind: LabelKind;
  start: number;
  end: number;
}

function findLabelSpansInLine(line: string): LabelMatchSpan[] {
  const spans: LabelMatchSpan[] = [];

  for (const rule of LABEL_RULES) {
    // Allow optional separator [:：ঃ;=-] immediately after label
    const re = new RegExp(`(${rule.pattern})(?:\\s*[:：ঃ;=\\-–—.]+|\\s+(?=[\\u0980-\\u09FFA-Za-z0-9])|$)`, 'gi');
    let m: RegExpExecArray | null;
    while ((m = re.exec(line)) !== null) {
      const start = m.index;
      const end = m.index + m[0].length;
      const labelText = m[1];
      const before = line.slice(0, start);
      const afterLabel = line.slice(start + labelText.length);

      // Ensure label is not embedded inside the middle of a word
      if (start > 0 && /[A-Za-z0-9\u0980-\u09FF]/.test(line[start - 1])) {
        continue;
      }

      if (rule.strictBoundary) {
        const atCleanStart = /^[\s|•.\-–—*©\d()]*$/.test(before);
        const hasColonRightAfter = /^\s*[:：ঃ;=]/.test(afterLabel);
        const precededByGapOrBangla = /\s{2,}$/.test(before) || /[\u0980-\u09FF]\s+$/.test(before);
        if (!atCleanStart && !hasColonRightAfter && !precededByGapOrBangla) {
          continue;
        }
      }

      // Skip overlaps with longer higher-priority matches
      const overlaps = spans.some((s) => !(end <= s.start || start >= s.end));
      if (!overlaps) {
        spans.push({ kind: rule.kind, start, end });
      }
    }
  }

  spans.sort((a, b) => a.start - b.start);
  return spans;
}

/**
 * Used to pair horizontally split label-only cells with adjacent value cells.
 */
export function isLabelOnlyText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  const spans = findLabelSpansInLine(trimmed);
  if (spans.length !== 1) return false;
  const after = cleanExtractedText(trimmed.slice(spans[0].end));
  return after.length === 0;
}

interface PositionedLine {
  text: string;
  confidence: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  yc: number;
  height: number;
}

/**
 * Reconstructs natural top-to-bottom, left-to-right reading order using Tesseract bounding boxes.
 * When Tesseract splits a row across blocks (e.g. a label cell and its adjacent value cell),
 * pairing horizontally aligned cells prevents orphaned empty labels.
 */
export function extractLinesFromPage(page: Page): OcrLineInput[] {
  const positioned: PositionedLine[] = [];
  const defaultConf = typeof page.confidence === 'number' ? page.confidence : 60;

  if (Array.isArray(page.blocks)) {
    for (const block of page.blocks) {
      for (const para of block.paragraphs ?? []) {
        for (const line of para.lines ?? []) {
          const text = (line.text || '').replace(/\s+/g, ' ').trim();
          if (!text) continue;
          const bbox = line.bbox;
          if (bbox && typeof bbox.y0 === 'number' && typeof bbox.y1 === 'number') {
            const height = Math.max(8, bbox.y1 - bbox.y0);
            positioned.push({
              text,
              confidence: typeof line.confidence === 'number' ? line.confidence : defaultConf,
              x0: bbox.x0,
              y0: bbox.y0,
              x1: bbox.x1,
              y1: bbox.y1,
              yc: (bbox.y0 + bbox.y1) / 2,
              height,
            });
          }
        }
      }
    }
  }

  if (positioned.length > 0) {
    positioned.sort((a, b) => a.yc - b.yc || a.x0 - b.x0);

    const rows: PositionedLine[][] = [];
    for (const seg of positioned) {
      const lastRow = rows[rows.length - 1];
      if (lastRow) {
        const rowAvgYc = lastRow.reduce((s, item) => s + item.yc, 0) / lastRow.length;
        const rowAvgH = lastRow.reduce((s, item) => s + item.height, 0) / lastRow.length;
        if (Math.abs(seg.yc - rowAvgYc) <= Math.max(10, rowAvgH * 0.6)) {
          lastRow.push(seg);
          continue;
        }
      }
      rows.push([seg]);
    }

    const lines: OcrLineInput[] = [];
    for (const row of rows) {
      row.sort((a, b) => a.x0 - b.x0);
      for (let i = 0; i < row.length; i++) {
        const current = row[i];
        const next = row[i + 1];
        if (next && isLabelOnlyText(current.text) && !isLabelOnlyText(next.text)) {
          lines.push({
            text: `${current.text} ${next.text}`.trim(),
            confidence: Math.min(current.confidence, next.confidence),
          });
          i++;
        } else {
          lines.push({
            text: current.text,
            confidence: current.confidence,
          });
        }
      }
    }
    return lines;
  }

  const fallbackLines: OcrLineInput[] = [];
  if (page.text) {
    for (const raw of page.text.split(/\r?\n/)) {
      const text = raw.replace(/\s+/g, ' ').trim();
      if (text) {
        fallbackLines.push({ text, confidence: defaultConf });
      }
    }
  }
  return fallbackLines;
}

function isKnownLabelLine(line: string): boolean {
  const spans = findLabelSpansInLine(line.trim());
  return spans.length > 0 && spans[0].start <= 4;
}

function extractDateFromText(text: string): string {
  let normalized = bengaliToAsciiDigits(text);
  for (const [bnMonth, enMonth] of Object.entries(BENGALI_MONTHS)) {
    if (normalized.includes(bnMonth)) {
      normalized = normalized.replace(bnMonth, enMonth);
    }
  }

  const monthNamed = normalized.match(
    /\b(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s,.\-]+(?:19|20)\d{2})\b/i
  );
  if (monthNamed) {
    return monthNamed[1].replace(/[,\s]+/g, ' ').trim();
  }

  const numeric = normalized.match(
    /\b(\d{1,2}[\/\-.\s]\d{1,2}[\/\-.\s](?:19|20)\d{2}|(?:19|20)\d{2}[\/\-]\d{1,2}[\/\-]\d{1,2})\b/
  );
  if (numeric) return numeric[1].trim();

  return cleanExtractedText(text);
}

function extractIdDigits(text: string, expectedKind: 'nid' | 'birth_registration'): string {
  const ascii = bengaliToAsciiDigits(text);
  const compact = ascii.replace(/(\d)[\s-]+(?=\d)/g, '$1');

  if (expectedKind === 'birth_registration') {
    const bdrisMatch = compact.match(/\b(\d{17})\b/);
    if (bdrisMatch) return bdrisMatch[1];
  } else {
    const nidMatch = compact.match(/\b(\d{17}|\d{13}|\d{10})\b/);
    if (nidMatch) return nidMatch[1];
  }

  const anyDigits = compact.match(/\d{4,}/);
  return anyDigits ? anyDigits[0] : '';
}

function normalizeGenderValue(raw: string): string {
  const trimmed = cleanExtractedText(raw);
  if (!trimmed) return '';
  const m = trimmed.match(/\b(Female|Male|Other)\b/i);
  if (m) {
    const lower = m[1].toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }
  const bn = trimmed.match(/(পুরুষ|মহিলা|নারী|তৃতীয়\s*লিঙ্গ|অন্যান্য)/);
  if (bn) return bn[1];
  return '';
}

interface ParsedFieldMatch {
  value: string;
  confidence: number;
}

/**
 * Parses Tesseract OCR lines into structured Bangladeshi NID / Birth Registration fields
 * using simple, reliable rule-based matching and always preserves rawText as a fallback.
 */
export function parseOcrLinesToDocument(
  rawLines: OcrLineInput[],
  documentCategory: DocumentCategory,
  rawTextOverride?: string
): ExtractionResponsePayload {
  const lines = rawLines
    .map((l) => ({
      text: l.text.replace(/\s+/g, ' ').trim(),
      confidence: l.confidence,
    }))
    .filter((l) => l.text.length > 0);

  const rawText = (rawTextOverride ?? lines.map((l) => l.text).join('\n')).trim();

  const data: ExtractedDocumentData = { ...EMPTY_EXTRACTED_DATA };
  const confScores: Partial<Record<keyof ExtractedDocumentData, number>> = {};
  const transliteratedFields = new Set<keyof ExtractedDocumentData>();

  const setField = (
    key: keyof ExtractedDocumentData,
    match: ParsedFieldMatch,
    overwrite = false
  ) => {
    if (!match.value) return;
    if (!data[key] || overwrite) {
      data[key] = match.value;
      confScores[key] = match.confidence;
    }
  };

  const getNextValueLine = (lineIndex: number): { text: string; confidence: number; consumedIndex: number } | null => {
    for (let offset = 1; offset <= 2; offset++) {
      const candidate = lines[lineIndex + offset];
      if (!candidate) return null;
      if (isNoiseLine(candidate.text)) continue;
      if (isKnownLabelLine(candidate.text)) return null;
      return {
        text: candidate.text,
        confidence: candidate.confidence,
        consumedIndex: lineIndex + offset,
      };
    }
    return null;
  };

  const addressParts: string[] = [];
  const addressConfs: number[] = [];
  const nonDobLineIndices = new Set<number>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const spans = findLabelSpansInLine(line.text);

    // Inline fallback blood group / gender even if embedded mid-line without matching spans
    if (!data.bloodGroup) {
      const bgInline = line.text.match(
        /(?:Blood\s*Group|রক্তের\s*গ্রুপ)\s*[:：ঃ\-]?\s*((?:AB|A|B|O)\s*[+-])/i
      );
      if (bgInline) {
        setField('bloodGroup', {
          value: bgInline[1].replace(/\s+/g, '').toUpperCase(),
          confidence: line.confidence,
        });
      }
    }

    if (spans.length === 0) {
      // Detect NID back-side address lines even if the "ঠিকানা:" prefix line was cut off or garbled
      if (
        addressParts.length === 0 &&
        /^(?:বাসা\/হোল্ডিং|গ্রাম\/রাস্তা|মৌজা\/মহল্লা|ডাকঘর|উপজেলা|থানা|জেলা)\s*[:：ঃ\-]?/i.test(
          line.text
        )
      ) {
        const parts = [cleanExtractedText(line.text)];
        while (
          i + 1 < lines.length &&
          !isKnownLabelLine(lines[i + 1].text) &&
          parts.length < 4 &&
          !/^(?:Blood\s*Group|রক্তের\s*গ্রুপ|Issue\s*Date|প্রদানের\s*তারিখ)/i.test(lines[i + 1].text)
        ) {
          const cont = cleanExtractedText(lines[i + 1].text);
          if (!cont || /^\d{10,17}$/.test(bengaliToAsciiDigits(cont))) break;
          parts.push(cont);
          i++;
        }
        addressParts.push(parts.join(', '));
        addressConfs.push(line.confidence);
      }
      continue;
    }

    for (let sIdx = 0; sIdx < spans.length; sIdx++) {
      const span = spans[sIdx];
      const nextSpan = spans[sIdx + 1];
      const rawSlice = line.text.slice(span.end, nextSpan ? nextSpan.start : line.text.length);
      let val = cleanExtractedText(rawSlice);
      let valConf = line.confidence;
      let consumedNextIndex: number | null = null;

      // Only look ahead to the next line for the final label span on this line
      if (!val && !nextSpan) {
        const nextVal = getNextValueLine(i);
        if (nextVal) {
          val = cleanExtractedText(nextVal.text);
          valConf = Math.min(line.confidence, nextVal.confidence);
          consumedNextIndex = nextVal.consumedIndex;
        }
      }

      if (span.kind === 'otherDateOrMeta') {
        nonDobLineIndices.add(i);
        if (consumedNextIndex !== null) nonDobLineIndices.add(consumedNextIndex);
        continue;
      }

      if (!val) continue;

      switch (span.kind) {
        case 'fullNameBnOrEn':
          if (hasBangla(val)) {
            setField('fullNameBn', { value: val, confidence: valConf });
          } else if (hasLatin(val)) {
            setField('fullNameEn', { value: val, confidence: valConf });
          }
          break;

        case 'fullNameEn':
          if (hasLatin(val)) {
            setField('fullNameEn', { value: val, confidence: valConf });
          } else if (hasBangla(val)) {
            setField('fullNameBn', { value: val, confidence: valConf });
          }
          break;

        case 'fatherBnOrEn':
          if (hasBangla(val)) {
            setField('fatherNameBn', { value: val, confidence: valConf });
          } else if (hasLatin(val)) {
            setField('fatherNameEn', { value: val, confidence: valConf });
          }
          break;

        case 'fatherEn':
          if (hasLatin(val)) {
            setField('fatherNameEn', { value: val, confidence: valConf });
          } else if (hasBangla(val)) {
            setField('fatherNameBn', { value: val, confidence: valConf });
          }
          break;

        case 'motherBnOrEn':
          if (hasBangla(val)) {
            setField('motherNameBn', { value: val, confidence: valConf });
          } else if (hasLatin(val)) {
            setField('motherNameEn', { value: val, confidence: valConf });
          }
          break;

        case 'motherEn':
          if (hasLatin(val)) {
            setField('motherNameEn', { value: val, confidence: valConf });
          } else if (hasBangla(val)) {
            setField('motherNameBn', { value: val, confidence: valConf });
          }
          break;

        case 'dob': {
          const parsedDob = extractDateFromText(val);
          if (parsedDob) {
            setField('dateOfBirth', { value: parsedDob, confidence: valConf });
          }
          break;
        }

        case 'nid': {
          const parsedNid = extractIdDigits(val, 'nid');
          if (parsedNid) {
            setField('nidNumber', { value: parsedNid, confidence: valConf });
          }
          break;
        }

        case 'birthId': {
          const parsedBdris = extractIdDigits(val, 'birth_registration');
          if (parsedBdris) {
            setField('birthCertificateNumber', { value: parsedBdris, confidence: valConf });
          }
          break;
        }

        case 'gender': {
          const g = normalizeGenderValue(val);
          if (g) {
            setField('gender', { value: g, confidence: valConf }, hasLatin(g));
          }
          break;
        }

        case 'bloodGroup': {
          const bg = val.match(/\b((?:AB|A|B|O)\s*[+-])/i);
          if (bg) {
            setField('bloodGroup', {
              value: bg[1].replace(/\s+/g, '').toUpperCase(),
              confidence: valConf,
            });
          }
          break;
        }

        case 'address': {
          const parts = [val];
          // If address was the last label on the line, collect up to 2 continuation address lines
          if (!nextSpan) {
            let cursor = consumedNextIndex ?? i;
            while (
              cursor + 1 < lines.length &&
              !isKnownLabelLine(lines[cursor + 1].text) &&
              !/^(?:Government|National\s*ID|Birth\s*Registration|Blood\s*Group|রক্তের\s*গ্রুপ|Sex\s*:|Issue\s*Date|প্রদানের\s*তারিখ)/i.test(
                lines[cursor + 1].text
              ) &&
              parts.length < 3
            ) {
              const cont = cleanExtractedText(lines[cursor + 1].text);
              if (!cont || isNoiseLine(cont) || /^\d{10,17}$/.test(bengaliToAsciiDigits(cont))) {
                break;
              }
              parts.push(cont);
              cursor++;
            }
            if (cursor > i) i = cursor;
          }
          const combined = parts.filter(Boolean).join(', ');
          if (combined) {
            addressParts.push(combined);
            addressConfs.push(valConf);
          }
          break;
        }
      }

      if (consumedNextIndex !== null && consumedNextIndex > i) {
        i = consumedNextIndex;
      }
    }
  }

  if (addressParts.length > 0) {
    data.address = addressParts.join(', ');
    confScores.address =
      addressConfs.reduce((sum, v) => sum + v, 0) / addressConfs.length;
  }

  const fullText = lines.map((l) => l.text).join('\n');
  const isBirthDocDetected =
    /Birth\s*(?:Registration|Certificate)|জন্ম\s*(?:ও\s*মৃত্যু\s*)?নিবন্ধন|জন্ম\s*নিবন্ধন|BDRIS/i.test(
      fullText
    );
  const isNidDocDetected =
    /National\s*ID|Smart\s*(?:National\s*)?ID|জাতীয়\s*পরিচয়পত্র|জাতীয়\s*পরিচয়পত্র/i.test(
      fullText
    );

  const effectiveCategory: DocumentCategory = isBirthDocDetected
    ? 'birth_registration'
    : isNidDocDetected
      ? 'nid'
      : documentCategory;

  // Unlabeled number fallback routed by detected/selected document type
  if (effectiveCategory === 'birth_registration' && !data.birthCertificateNumber) {
    const fallbackBdris = extractIdDigits(fullText, 'birth_registration');
    if (fallbackBdris && fallbackBdris.length === 17) {
      setField('birthCertificateNumber', { value: fallbackBdris, confidence: 65 });
    }
  } else if (effectiveCategory === 'nid' && !data.nidNumber) {
    const fallbackNid = extractIdDigits(fullText, 'nid');
    if (
      fallbackNid &&
      (fallbackNid.length === 10 || fallbackNid.length === 13 || fallbackNid.length === 17)
    ) {
      setField('nidNumber', { value: fallbackNid, confidence: 65 });
    }
  }

  // Fallback Date of Birth (excluding issue/registration date lines)
  if (!data.dateOfBirth) {
    const dobCandidateText = lines
      .filter((_, idx) => !nonDobLineIndices.has(idx))
      .map((l) => l.text)
      .join('\n');
    const fallbackDob = extractDateFromText(dobCandidateText);
    if (
      /(19|20)\d{2}/.test(bengaliToAsciiDigits(fallbackDob)) &&
      fallbackDob.length >= 8 &&
      fallbackDob.length <= 24
    ) {
      setField('dateOfBirth', { value: fallbackDob, confidence: 65 });
    }
  }

  // Fallback Gender when unambiguous word appears on document
  if (!data.gender) {
    const gMatch = fullText.match(/\b(Female|Male)\b/i) || fullText.match(/(পুরুষ|মহিলা)/);
    if (gMatch) {
      const normalized = normalizeGenderValue(gMatch[1]);
      if (normalized) {
        setField('gender', { value: normalized, confidence: 65 });
      }
    }
  }

  // Document type heading
  if (isBirthDocDetected) {
    setField('documentType', {
      value: 'Birth Registration Certificate',
      confidence: 90,
    });
  } else if (/Smart\s*(?:National\s*)?ID/i.test(fullText)) {
    setField('documentType', {
      value: 'Smart National ID Card',
      confidence: 90,
    });
  } else if (isNidDocDetected) {
    setField('documentType', {
      value: 'National ID Card',
      confidence: 90,
    });
  } else if (lines.length > 0) {
    setField('documentType', {
      value:
        effectiveCategory === 'nid'
          ? 'National ID Card'
          : 'Birth Registration Certificate',
      confidence: 70,
    });
  }

  // Bengali-to-English name transliteration for NID cards when English name is absent
  if (effectiveCategory === 'nid') {
    const pairs: Array<[keyof ExtractedDocumentData, keyof ExtractedDocumentData]> = [
      ['fullNameBn', 'fullNameEn'],
      ['fatherNameBn', 'fatherNameEn'],
      ['motherNameBn', 'motherNameEn'],
    ];
    for (const [bnKey, enKey] of pairs) {
      if (data[bnKey] && !data[enKey]) {
        const transliterated = transliterateBengaliNameToEnglish(data[bnKey]);
        if (transliterated) {
          data[enKey] = transliterated;
          confScores[enKey] = 50;
          transliteratedFields.add(enKey);
        }
      }
    }
  }

  const confidence: FieldConfidenceMap = { ...DEFAULT_CONFIDENCE_MAP };
  const keys = Object.keys(EMPTY_EXTRACTED_DATA) as Array<keyof ExtractedDocumentData>;

  for (const key of keys) {
    confidence[key] = data[key] ? mapLineConfidence(confScores[key]) : 'high';
  }

  // Format sanity checks (never alter printed digits/text)
  if (data.nidNumber) {
    const digitsOnly = bengaliToAsciiDigits(data.nidNumber).replace(/[\s-]/g, '');
    const validNidLen =
      digitsOnly.length === 10 || digitsOnly.length === 13 || digitsOnly.length === 17;
    if (!/^\d+$/.test(digitsOnly) || !validNidLen) {
      confidence.nidNumber = 'low';
    }
  }

  if (data.birthCertificateNumber) {
    const digitsOnly = bengaliToAsciiDigits(data.birthCertificateNumber).replace(/[\s-]/g, '');
    if (!/^\d{17}$/.test(digitsOnly)) {
      confidence.birthCertificateNumber = 'low';
    }
  }

  if (data.dateOfBirth) {
    const hasYear = /(19|20)\d{2}/.test(bengaliToAsciiDigits(data.dateOfBirth));
    if (!hasYear || data.dateOfBirth.length < 6) {
      confidence.dateOfBirth = 'low';
    }
  }

  const bnKeys: Array<keyof ExtractedDocumentData> = [
    'fullNameBn',
    'fatherNameBn',
    'motherNameBn',
  ];
  for (const key of bnKeys) {
    if (data[key] && !hasBangla(data[key])) {
      confidence[key] = 'low';
    }
  }

  const enKeys: Array<keyof ExtractedDocumentData> = [
    'fullNameEn',
    'fatherNameEn',
    'motherNameEn',
  ];
  for (const key of enKeys) {
    if (data[key] && !hasLatin(data[key])) {
      confidence[key] = 'low';
    }
  }

  if (data.bloodGroup && !/^(A|B|AB|O)[+-]$/i.test(data.bloodGroup)) {
    confidence.bloodGroup = 'low';
  }

  const verificationRequired: Array<keyof ExtractedDocumentData> = [];
  for (const key of keys) {
    if (!data[key]) continue;
    if (
      confidence[key] === 'low' ||
      transliteratedFields.has(key) ||
      (confidence[key] === 'medium' &&
        (key === 'nidNumber' || key === 'birthCertificateNumber' || key === 'dateOfBirth'))
    ) {
      verificationRequired.push(key);
    }
  }

  return { data, confidence, verificationRequired, rawText };
}
