import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import type {
  ConfidenceLevel,
  DocumentCategory,
  ExtractedDocumentData,
  ExtractionResponsePayload,
  FieldConfidenceMap,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const MAX_BASE64_BYTES = 12 * 1024 * 1024; // 12 MB decoded limit

// Singleton Gemini client cached across requests
let cachedApiKey = '';
let cachedClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

const SYSTEM_INSTRUCTION = `You are a fast, high-precision OCR parser for Bangladeshi National Identity Cards (NID: Smart Card, Old Laminated NID) and Bangladeshi Birth Registration Certificates (জন্ম নিবন্ধন সনদ / BDRIS).

STRICT RULES:
- Extract ONLY text visibly printed on the document. NEVER guess, invent, infer, or translate missing fields between Bangla and English.
- Preserve exact Bengali Unicode characters, matras/kars (া, ি, ী, ু, ূ, ৃ, ে, ৈ, ো, ৌ), and juktakkhor (যুক্তাক্ষর).
- Preserve exact English capitalization and printed ID digits. Do NOT auto-correct or alter uncertain characters or digits.
- For idNumber: return only the NID (10, 13, or 17 digits) or Birth Registration number (17 digits) without prefix labels like "ID NO:".
- For address: extract Present/Permanent Address or Place of Birth (জন্মস্থান / ঠিকানা); join multi-line addresses with ", ".
- If a field is absent or completely unreadable, return "".
- Set per-field confidence:
  - "high": text is crisp, unambiguous, and fully legible (or clearly absent when "").
  - "medium": slightly blurred, shadowed, or low contrast, though readable.
  - "low": partially obscured, faint, smudged, or uncertain characters/digits.`;

function buildPrompt(documentCategory: DocumentCategory): string {
  return documentCategory === 'nid'
    ? 'Document type hint: Bangladeshi National Identity Card (NID). Extract all visible fields and per-field OCR confidence.'
    : 'Document type hint: Bangladeshi Birth Registration Certificate (BDRIS). Extract all visible fields and per-field OCR confidence.';
}

const CONFIDENCE_SCHEMA_PROP = {
  type: Type.STRING,
  enum: ['high', 'medium', 'low'],
};

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    data: {
      type: Type.OBJECT,
      properties: {
        fullNameBn: { type: Type.STRING },
        fullNameEn: { type: Type.STRING },
        fatherNameBn: { type: Type.STRING },
        fatherNameEn: { type: Type.STRING },
        motherNameBn: { type: Type.STRING },
        motherNameEn: { type: Type.STRING },
        dateOfBirth: { type: Type.STRING },
        idNumber: { type: Type.STRING },
        gender: { type: Type.STRING },
        address: { type: Type.STRING },
        bloodGroup: { type: Type.STRING },
        documentType: { type: Type.STRING },
      },
      required: [
        'fullNameBn',
        'fullNameEn',
        'fatherNameBn',
        'fatherNameEn',
        'motherNameBn',
        'motherNameEn',
        'dateOfBirth',
        'idNumber',
        'gender',
        'address',
        'bloodGroup',
        'documentType',
      ],
    },
    confidence: {
      type: Type.OBJECT,
      properties: {
        fullNameBn: CONFIDENCE_SCHEMA_PROP,
        fullNameEn: CONFIDENCE_SCHEMA_PROP,
        fatherNameBn: CONFIDENCE_SCHEMA_PROP,
        fatherNameEn: CONFIDENCE_SCHEMA_PROP,
        motherNameBn: CONFIDENCE_SCHEMA_PROP,
        motherNameEn: CONFIDENCE_SCHEMA_PROP,
        dateOfBirth: CONFIDENCE_SCHEMA_PROP,
        idNumber: CONFIDENCE_SCHEMA_PROP,
        gender: CONFIDENCE_SCHEMA_PROP,
        address: CONFIDENCE_SCHEMA_PROP,
        bloodGroup: CONFIDENCE_SCHEMA_PROP,
        documentType: CONFIDENCE_SCHEMA_PROP,
      },
      required: [
        'fullNameBn',
        'fullNameEn',
        'fatherNameBn',
        'fatherNameEn',
        'motherNameBn',
        'motherNameEn',
        'dateOfBirth',
        'idNumber',
        'gender',
        'address',
        'bloodGroup',
        'documentType',
      ],
    },
  },
  required: ['data', 'confidence'],
};

const FIELD_KEYS: Array<keyof ExtractedDocumentData> = [
  'fullNameBn',
  'fullNameEn',
  'fatherNameBn',
  'fatherNameEn',
  'motherNameBn',
  'motherNameEn',
  'dateOfBirth',
  'idNumber',
  'gender',
  'address',
  'bloodGroup',
  'documentType',
];

const IMPORTANT_FIELDS: ReadonlySet<keyof ExtractedDocumentData> = new Set([
  'fullNameBn',
  'fullNameEn',
  'fatherNameBn',
  'fatherNameEn',
  'motherNameBn',
  'motherNameEn',
  'dateOfBirth',
  'idNumber',
  'address',
]);

function cleanValue(val: unknown): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  const lower = trimmed.toLowerCase();
  if (
    lower === 'null' ||
    lower === 'n/a' ||
    lower === 'not available' ||
    lower === 'not visible'
  ) {
    return '';
  }
  return trimmed;
}

function normalizeConfidence(val: unknown): ConfidenceLevel {
  if (val === 'high' || val === 'medium' || val === 'low') {
    return val;
  }
  return 'medium';
}

function normalizeBengaliDigitsToAsciiCount(input: string): string {
  return input
    .replace(/[\u09E6-\u09EF]/g, (ch) => String(ch.charCodeAt(0) - 0x09e6))
    .replace(/[\s-]/g, '');
}

/**
 * Deterministic verification without mutating or auto-correcting any extracted text.
 * Downgrades confidence to 'low' when an important field fails format/script sanity checks.
 */
function buildVerifiedPayload(
  raw: unknown,
  documentCategory: DocumentCategory
): ExtractionResponsePayload {
  const root = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawData = (root.data && typeof root.data === 'object'
    ? root.data
    : root) as Record<string, unknown>;
  const rawConf = (root.confidence && typeof root.confidence === 'object'
    ? root.confidence
    : {}) as Record<string, unknown>;

  const data = {} as ExtractedDocumentData;
  const confidence = {} as FieldConfidenceMap;

  for (const key of FIELD_KEYS) {
    data[key] = cleanValue(rawData[key]);
    confidence[key] = normalizeConfidence(rawConf[key]);
  }

  // Deterministic non-mutating sanity checks on populated important fields
  if (data.idNumber) {
    const digitsOnly = normalizeBengaliDigitsToAsciiCount(data.idNumber);
    const isAllDigits = /^\d+$/.test(digitsOnly);
    const validNidLen =
      digitsOnly.length === 10 || digitsOnly.length === 13 || digitsOnly.length === 17;
    const validBdrisLen = digitsOnly.length === 17;

    if (!isAllDigits || (documentCategory === 'nid' ? !validNidLen : !validBdrisLen)) {
      confidence.idNumber = 'low';
    }
  }

  if (data.dateOfBirth) {
    const normalizedDob = normalizeBengaliDigitsToAsciiCount(data.dateOfBirth);
    const hasYear = /(19|20)\d{2}/.test(normalizedDob);
    if (!hasYear || data.dateOfBirth.length < 6) {
      confidence.dateOfBirth = 'low';
    }
  }

  const bnFields: Array<keyof ExtractedDocumentData> = [
    'fullNameBn',
    'fatherNameBn',
    'motherNameBn',
  ];
  for (const key of bnFields) {
    if (data[key] && !/[\u0980-\u09FF]/.test(data[key])) {
      confidence[key] = 'low';
    }
  }

  const enFields: Array<keyof ExtractedDocumentData> = [
    'fullNameEn',
    'fatherNameEn',
    'motherNameEn',
  ];
  for (const key of enFields) {
    if (data[key] && !/[A-Za-z]/.test(data[key])) {
      confidence[key] = 'low';
    }
  }

  if (data.bloodGroup && !/^(A|B|AB|O)[+-]$/i.test(data.bloodGroup)) {
    confidence.bloodGroup = 'low';
  }

  const verificationRequired: Array<keyof ExtractedDocumentData> = [];
  for (const key of FIELD_KEYS) {
    const hasValue = data[key].length > 0;
    if (!hasValue) continue;

    if (
      confidence[key] === 'low' ||
      (confidence[key] === 'medium' && IMPORTANT_FIELDS.has(key) && (key === 'idNumber' || key === 'dateOfBirth'))
    ) {
      verificationRequired.push(key);
    }
  }

  return { data, confidence, verificationRequired };
}

function getHttpStatusFromError(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const e = err as Record<string, unknown>;
  if (typeof e.status === 'number') return e.status;
  if (typeof e.statusCode === 'number') return e.statusCode;
  if (typeof e.message === 'string') {
    if (e.message.includes('RESOURCE_EXHAUSTED') || e.message.includes('429')) return 429;
    if (e.message.includes('PERMISSION_DENIED') || e.message.includes('403')) return 403;
    if (e.message.includes('API_KEY_INVALID')) return 400;
  }
  return undefined;
}

function parseModelJson(rawText: string): unknown {
  const trimmed = rawText.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(unfenced || '{}');
}

async function generateWithRetry(
  ai: GoogleGenAI,
  base64Data: string,
  mimeType: string,
  documentType: DocumentCategory
): Promise<ExtractionResponsePayload> {
  const maxAttempts = 3;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            },
            {
              text: buildPrompt(documentType),
            },
          ],
        },
        config: {
          abortSignal: AbortSignal.timeout(28000),
          systemInstruction: SYSTEM_INSTRUCTION,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      });

      const parsed = parseModelJson(response.text ?? '{}');
      return buildVerifiedPayload(parsed, documentType);
    } catch (err) {
      lastError = err;
      const status = getHttpStatusFromError(err);
      const isTimeout =
        err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
      const isParseErr = err instanceof SyntaxError;
      const isRetryable =
        isTimeout || isParseErr || status === undefined || status === 429 || status === 503 || status === 500;
      if (!isRetryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
    }
  }

  throw lastError;
}

/**
 * O(1) validation for base64 payload integrity without scanning millions of characters synchronously.
 */
function isPlausibleBase64(payload: string): boolean {
  if (payload.length < 32) return false;
  const head = payload.slice(0, 128);
  const tail = payload.slice(-128);
  return /^[A-Za-z0-9+/\s]+$/.test(head) && /^[A-Za-z0-9+/=\s]+$/.test(tail);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);

  app.use(express.json({ limit: '16mb' }));

  // Privacy & no-cache headers for all API endpoints
  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/extract', async (req: Request, res: Response) => {
    let base64Payload = '';
    try {
      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid request payload.' });
        return;
      }

      const documentType = body.documentType;
      const mimeType = body.mimeType;
      const rawImageData = body.imageData;

      if (documentType !== 'nid' && documentType !== 'birth_registration') {
        res.status(400).json({ error: 'Invalid document type selected.' });
        return;
      }

      if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({ error: 'Unsupported file format. Upload JPG, PNG, WEBP, or PDF.' });
        return;
      }

      if (typeof rawImageData !== 'string' || rawImageData.length < 32) {
        res.status(400).json({ error: 'No valid document image provided.' });
        return;
      }

      const commaIndex = rawImageData.indexOf(',');
      base64Payload =
        rawImageData.startsWith('data:') && commaIndex !== -1
          ? rawImageData.slice(commaIndex + 1).trim()
          : rawImageData.trim();

      if (!isPlausibleBase64(base64Payload)) {
        res.status(400).json({ error: 'Malformed document payload.' });
        return;
      }

      const estimatedBytes = Math.floor((base64Payload.length * 3) / 4);
      if (estimatedBytes > MAX_BASE64_BYTES) {
        res.status(413).json({ error: 'Document file exceeds the 12 MB processing limit.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'OCR service is not configured. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const result = await generateWithRetry(ai, base64Payload, mimeType, documentType);
      res.status(200).json(result);
    } catch (err) {
      const status = getHttpStatusFromError(err);
      if (status === 400 || status === 403) {
        res.status(status).json({
          error:
            'Document processing failed due to API key permissions or invalid document data. Please check Settings > Secrets.',
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error: 'OCR service rate limit reached. Please wait a moment and try again.',
        });
        return;
      }
      res.status(500).json({
        error: 'Unable to process the document right now. Please try a clearer image.',
      });
    } finally {
      // Explicitly clear in-memory reference; never persist or log document data
      base64Payload = '';
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Porichoy Scan server listening on port ${PORT}`);
  });
}

startServer();
