/**
 * Bangladeshi Bengali-to-English name transliteration helper for NID cards.
 * Combines common Bangladeshi name/title mappings with Bengali phonetic rules
 * so Bangla-only name fields (e.g. Father/Mother on laminated NIDs) get clean uppercase English drafts.
 */

const COMMON_NAME_TOKENS: Record<string, string> = {
  'মোঃ': 'MD',
  'মো:': 'MD',
  'মো.': 'MD',
  'মোহাম্মদ': 'MOHAMMAD',
  'মুহাম্মদ': 'MUHAMMAD',
  'মোছাঃ': 'MOST',
  'মোসাঃ': 'MOST',
  'মোছা:': 'MOST',
  'মোসা:': 'MOST',
  'মোসাম্মৎ': 'MOSAMMAT',
  'মোসাম্মত': 'MOSAMMAT',
  'শেখ': 'SHEIKH',
  'সৈয়দ': 'SYED',
  'সৈয়দ': 'SYED',
  'কাজী': 'KAZI',
  'মীর': 'MIR',
  'খান': 'KHAN',
  'চৌধুরী': 'CHOWDHURY',
  'সরকার': 'SARKER',
  'মিয়া': 'MIA',
  'মিয়া': 'MIA',
  'হক': 'HAQUE',
  'হোসেন': 'HOSSAIN',
  'হোসাইন': 'HOSSAIN',
  'ইসলাম': 'ISLAM',
  'রহমান': 'RAHMAN',
  'আহমেদ': 'AHMED',
  'আহমদ': 'AHMAD',
  'উদ্দিন': 'UDDIN',
  'উদ্দীন': 'UDDIN',
  'করিম': 'KARIM',
  'রহিম': 'RAHIM',
  'আব্দুল': 'ABDUL',
  'আবদুল': 'ABDUL',
  'আব্দুল্লাহ': 'ABDULLAH',
  'আলী': 'ALI',
  'আলম': 'ALAM',
  'হাসান': 'HASAN',
  'কবির': 'KABIR',
  'জামাল': 'JAMAL',
  'কামাল': 'KAMAL',
  'রফিক': 'RAFIQ',
  'রফিকুল': 'RAFIQUL',
  'শফিক': 'SHAFIQ',
  'শফিকুল': 'SHAFIQUL',
  'নজরুল': 'NAZRUL',
  'শহীদুল': 'SHAHIDUL',
  'সাইফুল': 'SAIFUL',
  'মাহমুদ': 'MAHMUD',
  'মাহবুব': 'MAHBUB',
  'তারেক': 'TAREK',
  'তানভীর': 'TANVIR',
  'রাশেদুল': 'RASHEDUL',
  'জাহাঙ্গীর': 'JAHANGIR',
  'মোস্তফা': 'MOSTAFA',
  'মজিবুর': 'MUJIBUR',
  'হাবিবুর': 'HABIBUR',
  'আবু': 'ABU',
  'নূর': 'NUR',
  'নুর': 'NUR',
  'বেগম': 'BEGUM',
  'খাতুন': 'KHATUN',
  'আক্তার': 'AKTER',
  'আখতার': 'AKHTAR',
  'সুলতানা': 'SULTANA',
  'পারভীন': 'PARVIN',
  'পারভিন': 'PARVIN',
  'জাহান': 'JAHAN',
  'নাহার': 'NAHAR',
  'ইয়াসমিন': 'YASMIN',
  'ইয়াসমিন': 'YASMIN',
  'ফাতেমা': 'FATEMA',
  'আয়েশা': 'AYESHA',
  'আয়েশা': 'AYESHA',
  'আমেনা': 'AMENA',
  'সালমা': 'SALMA',
  'রহিমা': 'RAHIMA',
  'হালিমা': 'HALIMA',
  'হাসিনা': 'HASINA',
  'শিরিন': 'SHIRIN',
  'তাসনিম': 'TASNIM',
  'নুসরাত': 'NUSRAT',
  'ফারজানা': 'FARZANA',
  'সাবিনা': 'SABINA',
  'দাস': 'DAS',
  'দত্ত': 'DUTTA',
  'রায়': 'ROY',
  'রায়': 'ROY',
  'সেন': 'SEN',
  'পাল': 'PAL',
  'বিশ্বাস': 'BISWAS',
  'মণ্ডল': 'MONDAL',
  'মন্ডল': 'MONDAL',
  'বড়ুয়া': 'BARUA',
  'বড়ুয়া': 'BARUA',
  'চাকমা': 'CHAKMA',
  'মারমা': 'MARMA',
};

const CONSONANTS: Record<string, string> = {
  'ক': 'k',
  'খ': 'kh',
  'গ': 'g',
  'ঘ': 'gh',
  'ঙ': 'ng',
  'চ': 'ch',
  'ছ': 'chh',
  'জ': 'j',
  'ঝ': 'jh',
  'ঞ': 'n',
  'ট': 't',
  'ঠ': 'th',
  'ড': 'd',
  'ঢ': 'dh',
  'ণ': 'n',
  'ত': 't',
  'থ': 'th',
  'দ': 'd',
  'ধ': 'dh',
  'ন': 'n',
  'প': 'p',
  'ফ': 'f',
  'ব': 'b',
  'ভ': 'bh',
  'ম': 'm',
  'য': 'j',
  'র': 'r',
  'ল': 'l',
  'শ': 'sh',
  'ষ': 'sh',
  'স': 's',
  'হ': 'h',
  'ড়': 'r',
  'ড়': 'r',
  'ঢ়': 'rh',
  'ঢ়': 'rh',
  'য়': 'y',
  'য়': 'y',
  'ৎ': 't',
  'ং': 'ng',
  'ঃ': '',
  'ঁ': '',
};

const INDEPENDENT_VOWELS: Record<string, string> = {
  'অ': 'a',
  'আ': 'a',
  'ই': 'i',
  'ঈ': 'i',
  'উ': 'u',
  'ঊ': 'u',
  'ঋ': 'ri',
  'এ': 'e',
  'ঐ': 'oi',
  'ও': 'o',
  'ঔ': 'ou',
};

const VOWEL_SIGNS: Record<string, string> = {
  'া': 'a',
  'ি': 'i',
  'ী': 'i',
  'ু': 'u',
  'ূ': 'u',
  'ৃ': 'ri',
  'ে': 'e',
  'ৈ': 'oi',
  'ো': 'o',
  'ৌ': 'ou',
};

const HASANTA = '\u09CD';
const NUKTA = '\u09BC';

function transliterateWordPhonetic(word: string): string {
  const normalized = word.normalize('NFC');
  const direct = COMMON_NAME_TOKENS[normalized];
  if (direct) return direct;

  let out = '';
  const chars = Array.from(normalized);

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];

    if (ch === NUKTA || ch === '\u200C' || ch === '\u200D') {
      continue;
    }

    if (INDEPENDENT_VOWELS[ch]) {
      out += INDEPENDENT_VOWELS[ch];
      continue;
    }

    if (VOWEL_SIGNS[ch]) {
      out += VOWEL_SIGNS[ch];
      continue;
    }

    if (ch === HASANTA) {
      continue;
    }

    if (CONSONANTS[ch] !== undefined) {
      // Handle য-ফলা (ya-phala) after consonant
      if (ch === 'য' && i > 0 && chars[i - 1] === HASANTA) {
        if (!VOWEL_SIGNS[next || '']) {
          out += 'a';
        }
        continue;
      }

      // Handle ব-ফলা inside word (often silent or 'w')
      if (ch === 'ব' && i > 0 && chars[i - 1] === HASANTA) {
        if (i > 1 && chars[i - 2] !== 'ম') {
          continue;
        }
      }

      out += CONSONANTS[ch];

      // Inherent vowel 'a' when consonant is not followed by hasanta, explicit vowel sign, or end of word
      const isClusterJoin = next === HASANTA;
      const hasExplicitVowel = Boolean(next && VOWEL_SIGNS[next]);
      const isWordEnd = i === chars.length - 1;
      const nextIsSilent = next === 'ঃ' || next === 'ং';

      if (!isClusterJoin && !hasExplicitVowel && !isWordEnd && !nextIsSilent) {
        out += 'a';
      }
      continue;
    }

    // Keep Latin letters or dots/hyphens untouched
    if (/[A-Za-z.\-']/.test(ch)) {
      out += ch;
    }
  }

  return out
    .replace(/([a-z])\1{2,}/gi, '$1$1')
    .toUpperCase()
    .trim();
}

export function transliterateBengaliNameToEnglish(bengaliName: string): string {
  const cleaned = bengaliName.trim();
  if (!cleaned || !/[\u0980-\u09FF]/.test(cleaned)) {
    return '';
  }

  const tokens = cleaned
    .split(/\s+/)
    .map((tok) => tok.replace(/[,;()]/g, '').trim())
    .filter(Boolean);

  const transliterated = tokens
    .map((tok) => transliterateWordPhonetic(tok))
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  return transliterated;
}
