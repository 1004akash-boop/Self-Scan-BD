import type { ExtractedDocumentData, UiLanguage } from './types';

export interface TranslationCopy {
  brandName: string;
  nav: {
    scanner: string;
    workflow: string;
    fields: string;
    privacy: string;
    switchLanguage: string;
  };
  hero: {
    kicker: string;
    title: string;
    subtitle: string;
    nidButton: string;
    nidSubtitle: string;
    birthButton: string;
    birthSubtitle: string;
  };
  upload: {
    sectionTitle: string;
    selectedPrefix: string;
    nidLabel: string;
    birthLabel: string;
    dropTitle: string;
    dropHint: string;
    browseFiles: string;
    captureCamera: string;
    nativeCamera: string;
    supportedFormats: string;
    privacyNoticeInline: string;
  };
  editor: {
    previewTitle: string;
    replaceFile: string;
    pdfPage: string;
    of: string;
    cropPresets: {
      full: string;
      nidCard: string;
      certificate: string;
      reset: string;
    };
    rotateLeft: string;
    rotateRight: string;
    straighten: string;
    autoEnhance: string;
    bwFilter: string;
    brightness: string;
    contrast: string;
    resetAdjustments: string;
    extractButton: string;
    extractingButton: string;
    extractingHint: string;
    stagePreparing: string;
    stageOcr: string;
    stageValidating: string;
    cropHint: string;
  };
  camera: {
    title: string;
    nidGuide: string;
    birthGuide: string;
    capture: string;
    switchCamera: string;
    close: string;
    permissionError: string;
    useDeviceCamera: string;
  };
  results: {
    title: string;
    subtitle: string;
    extractedSummary: (filled: number, total: number) => string;
    verificationSummary: (count: number) => string;
    verifyBadge: string;
    confirmVerified: string;
    verificationNotice: string;
    copyAll: string;
    copiedAll: string;
    downloadTxt: string;
    clearAll: string;
    processAnother: string;
    documentPreview: string;
    zoomIn: string;
    zoomOut: string;
    resetZoom: string;
    copyField: string;
    copiedField: string;
    emptyFieldPlaceholder: string;
    manualEditHint: string;
  };
  fieldLabels: Record<keyof ExtractedDocumentData, string>;
  workflow: {
    title: string;
    subtitle: string;
    steps: Array<{ number: string; title: string; description: string }>;
  };
  supportedFieldsSection: {
    title: string;
    subtitle: string;
    items: Array<{ title: string; detail: string }>;
  };
  privacySection: {
    title: string;
    subtitle: string;
    guarantees: Array<{ title: string; detail: string }>;
  };
  footer: {
    copyright: string;
    note: string;
  };
  notifications: {
    copiedField: (label: string) => string;
    copiedAll: string;
    downloadedTxt: string;
    clearedAll: string;
    extractSuccess: (filled: number) => string;
    extractSuccessCached: (filled: number) => string;
    noFieldsFound: string;
    fileTooLarge: string;
    unsupportedFile: string;
    pdfLoadError: string;
    copyFailed: string;
    genericError: string;
  };
}

export const TRANSLATIONS: Record<UiLanguage, TranslationCopy> = {
  en: {
    brandName: 'Porichoy Scan',
    nav: {
      scanner: 'Scanner',
      workflow: 'How It Works',
      fields: 'Supported Fields',
      privacy: 'Privacy',
      switchLanguage: 'বাংলা',
    },
    hero: {
      kicker: 'Bangladeshi Identity Document OCR · Bangla & English',
      title: 'Extract NID and Birth Registration details with field-by-field accuracy.',
      subtitle:
        'Upload an image or PDF, or capture directly with your camera. Crop, straighten, and enhance legibility before extracting Bangla and English fields into ready-to-copy inputs.',
      nidButton: 'NID Scanner',
      nidSubtitle: 'Smart Card & Old Laminated NID',
      birthButton: 'Birth Registration Scanner',
      birthSubtitle: 'BDRIS Bangla & English Certificate',
    },
    upload: {
      sectionTitle: 'Upload or Capture Document',
      selectedPrefix: 'Selected Document',
      nidLabel: 'National Identity Card (NID)',
      birthLabel: 'Birth Registration Certificate',
      dropTitle: 'Drop your document image or PDF here',
      dropHint: 'Or choose a file from your device or capture a photo directly.',
      browseFiles: 'Choose File',
      captureCamera: 'Open Camera',
      nativeCamera: 'Device Camera',
      supportedFormats: 'JPG, JPEG, PNG, PDF · Max 12 MB',
      privacyNoticeInline:
        'Zero retention: documents are processed strictly in memory and cleared immediately after extraction.',
    },
    editor: {
      previewTitle: 'Document Preview & Image Preprocessing',
      replaceFile: 'Change File',
      pdfPage: 'Page',
      of: 'of',
      cropPresets: {
        full: 'Full Frame',
        nidCard: 'NID Ratio',
        certificate: 'Certificate',
        reset: 'Reset Crop',
      },
      rotateLeft: 'Rotate Left',
      rotateRight: 'Rotate Right',
      straighten: 'Tilt',
      autoEnhance: 'Auto-Enhance OCR',
      bwFilter: 'High-Contrast B&W',
      brightness: 'Brightness',
      contrast: 'Contrast',
      resetAdjustments: 'Reset Filters',
      extractButton: 'Extract Information',
      extractingButton: 'Processing Document...',
      extractingHint: 'Recognizing Bangla and English text fields securely...',
      stagePreparing: 'Optimizing cropped document area...',
      stageOcr: 'Recognizing Bangla & English fields...',
      stageValidating: 'Checking field confidence...',
      cropHint: 'Document area framed automatically. Drag corners to adjust.',
    },
    camera: {
      title: 'Capture Document Photo',
      nidGuide: 'Align the NID card inside the frame in bright, even light',
      birthGuide: 'Align the Birth Registration Certificate flat inside the frame',
      capture: 'Capture Photo',
      switchCamera: 'Switch Camera',
      close: 'Close',
      permissionError:
        'Live camera preview is unavailable or blocked. Use your device camera directly below.',
      useDeviceCamera: 'Take Photo with Device Camera',
    },
    results: {
      title: 'Extracted Document Information',
      subtitle: 'Review, edit any field manually, and copy individual values or export all.',
      extractedSummary: (filled, total) => `${filled} of ${total} fields recognized`,
      verificationSummary: (count) => `${count} need manual verification`,
      verifyBadge: 'Verify',
      confirmVerified: 'Mark Verified',
      verificationNotice:
        'Fields marked Verify had lower visual clarity or unusual formatting. Original text was preserved without guessing — please check against your document.',
      copyAll: 'Copy All',
      copiedAll: 'Copied All',
      downloadTxt: 'Download TXT',
      clearAll: 'Clear All',
      processAnother: 'Process Another Document',
      documentPreview: 'Processed Document Preview',
      zoomIn: 'Zoom In',
      zoomOut: 'Zoom Out',
      resetZoom: 'Reset',
      copyField: 'Copy',
      copiedField: 'Copied',
      emptyFieldPlaceholder: 'Not detected — type manually if needed',
      manualEditHint: 'Unrecognized fields remain blank without guessing. All fields are editable.',
    },
    fieldLabels: {
      fullNameBn: 'Full Name (Bangla)',
      fullNameEn: 'Full Name (English)',
      fatherNameBn: "Father's Name (Bangla)",
      fatherNameEn: "Father's Name (English)",
      motherNameBn: "Mother's Name (Bangla)",
      motherNameEn: "Mother's Name (English)",
      dateOfBirth: 'Date of Birth',
      idNumber: 'NID / Birth Registration Number',
      gender: 'Gender',
      address: 'Address',
      bloodGroup: 'Blood Group',
      documentType: 'Document Type',
    },
    workflow: {
      title: 'Built for Real-World Bangladeshi Documents',
      subtitle:
        'Designed for Smart Cards, older laminated NIDs, and BDRIS birth certificates photographed on phones or uploaded as PDFs.',
      steps: [
        {
          number: '01.',
          title: 'Select & Capture',
          description:
            'Choose NID or Birth Registration, upload JPG/PNG/PDF files, or snap a crisp photo with the guided camera.',
        },
        {
          number: '02.',
          title: 'Preprocess for Clarity',
          description:
            'Crop out background clutter, rotate sideways scans, straighten tilt, and boost contrast before OCR runs.',
        },
        {
          number: '03.',
          title: 'Edit & Copy Individual Fields',
          description:
            'Copy any single Bangla or English field with one tap, copy the full record, or download a clean UTF-8 text file.',
        },
      ],
    },
    supportedFieldsSection: {
      title: 'Structured Bilingual Field Recognition',
      subtitle:
        'Every visible field is separated cleanly. Anything missing or illegible stays empty for manual entry.',
      items: [
        { title: 'Names in Both Scripts', detail: 'Applicant, Father, and Mother names in Bangla & English' },
        { title: 'Identity & BDRIS Numbers', detail: '10, 13, or 17-digit NID and 17-digit Birth Registration numbers' },
        { title: 'Vital & Demographic Data', detail: 'Date of Birth, Gender, Blood Group, and Document Type' },
        { title: 'Multi-Line Bangla Address', detail: 'Present/Permanent address or Place of Birth extracted intact' },
      ],
    },
    privacySection: {
      title: 'Privacy-First Document Processing',
      subtitle:
        'Identity records demand strict confidentiality at every step of the pipeline.',
      guarantees: [
        {
          title: 'Zero Permanent Storage',
          detail: 'Uploaded images and PDFs are never saved to a database or disk storage.',
        },
        {
          title: 'Automatic Cleanup',
          detail: 'In-memory image buffers are cleared immediately once OCR extraction finishes.',
        },
        {
          title: 'No PII in URLs or Logs',
          detail: 'Extracted personal details stay strictly inside your active browser session.',
        },
        {
          title: 'Encrypted Transport',
          detail: 'Server-side processing uses HTTPS transport with strict no-cache response headers.',
        },
      ],
    },
    footer: {
      copyright: 'Porichoy Scan · Bangladeshi NID & Birth Registration OCR Utility',
      note: 'Always verify extracted official numbers against your physical document.',
    },
    notifications: {
      copiedField: (label) => `Copied "${label}" to clipboard.`,
      copiedAll: 'Copied all filled information to clipboard.',
      downloadedTxt: 'Downloaded extracted information as TXT.',
      clearedAll: 'Cleared all extracted fields.',
      extractSuccess: (filled) => `Extraction complete — ${filled} fields recognized.`,
      extractSuccessCached: (filled) =>
        `Loaded instant result for unchanged document (${filled} fields).`,
      noFieldsFound:
        'No readable document fields were detected. Try cropping closer or increasing contrast.',
      fileTooLarge: 'File size exceeds 12 MB. Please choose a smaller image or PDF.',
      unsupportedFile: 'Unsupported file type. Please upload JPG, JPEG, PNG, or PDF.',
      pdfLoadError: 'Could not read this PDF file. Please verify it is not password-protected.',
      copyFailed: 'Clipboard access was blocked. Please select and copy the text manually.',
      genericError: 'Unable to extract information from this document.',
    },
  },
  bn: {
    brandName: 'Porichoy Scan',
    nav: {
      scanner: 'স্ক্যানার',
      workflow: 'কার্যপদ্ধতি',
      fields: 'সংগ্রহযোগ্য তথ্য',
      privacy: 'গোপনীয়তা',
      switchLanguage: 'English',
    },
    hero: {
      kicker: 'বাংলাদেশি পরিচয়পত্র ও জন্ম নিবন্ধন ওসিআর · বাংলা ও ইংরেজি',
      title: 'এনআইডি ও জন্ম নিবন্ধন সনদের প্রতিটি তথ্য নির্ভুলভাবে সংগ্রহ করুন।',
      subtitle:
        'ছবি বা পিডিএফ আপলোড করুন অথবা মোবাইল ক্যামেরায় সরাসরি ছবি তুলুন। তথ্য সংগ্রহের আগে ছবি ক্রপ, রোটেট ও উজ্জ্বলতা সমন্বয় করে প্রতিটি তথ্য আলাদাভাবে কপি করুন।',
      nidButton: 'এনআইডি স্ক্যানার',
      nidSubtitle: 'স্মার্ট কার্ড ও পুরাতন লেমিনেটেড এনআইডি',
      birthButton: 'জন্ম নিবন্ধন স্ক্যানার',
      birthSubtitle: 'বাংলা ও ইংরেজি জন্ম নিবন্ধন সনদ',
    },
    upload: {
      sectionTitle: 'নথি আপলোড বা ছবি তুলুন',
      selectedPrefix: 'নির্বাচিত নথি',
      nidLabel: 'জাতীয় পরিচয়পত্র (এনআইডি)',
      birthLabel: 'জন্ম নিবন্ধন সনদ',
      dropTitle: 'নথির ছবি বা পিডিএফ এখানে ড্রপ করুন',
      dropHint: 'অথবা ডিভাইস থেকে ফাইল নির্বাচন করুন কিংবা ক্যামেরায় ছবি তুলুন।',
      browseFiles: 'ফাইল নির্বাচন করুন',
      captureCamera: 'ক্যামেরা চালু করুন',
      nativeCamera: 'ডিভাইস ক্যামেরা',
      supportedFormats: 'JPG, JPEG, PNG, PDF · সর্বোচ্চ ১২ মেগাবাইট',
      privacyNoticeInline:
        'তথ্য সংরক্ষণ করা হয় না: প্রক্রিয়াকরণের পর আপনার নথি ও তথ্য তাৎক্ষণিক মুছে ফেলা হয়।',
    },
    editor: {
      previewTitle: 'নথির প্রিভিউ ও ছবি সংশোধন',
      replaceFile: 'ফাইল পরিবর্তন',
      pdfPage: 'পৃষ্ঠা',
      of: 'এর',
      cropPresets: {
        full: 'সম্পূর্ণ ছবি',
        nidCard: 'এনআইডি মাপ',
        certificate: 'সনদ মাপ',
        reset: 'ক্রপ রিসেট',
      },
      rotateLeft: 'বামে ঘোরান',
      rotateRight: 'ডানে ঘোরান',
      straighten: 'সোজা করুন',
      autoEnhance: 'অটো-এনহ্যান্স',
      bwFilter: 'সাদা-কালো কনট্রাস্ট',
      brightness: 'উজ্জ্বলতা',
      contrast: 'কনট্রাস্ট',
      resetAdjustments: 'ফিল্টার রিসেট',
      extractButton: 'তথ্য সংগ্রহ করুন',
      extractingButton: 'তথ্য পড়া হচ্ছে...',
      extractingHint: 'বাংলা ও ইংরেজি তথ্য নিরাপদে বিশ্লেষণ করা হচ্ছে...',
      stagePreparing: 'ক্রপ করা অংশ প্রস্তুত করা হচ্ছে...',
      stageOcr: 'বাংলা ও ইংরেজি তথ্য পড়া হচ্ছে...',
      stageValidating: 'তথ্যের নির্ভুলতা যাচাই করা হচ্ছে...',
      cropHint: 'নথির অংশ স্বয়ংক্রিয়ভাবে নির্বাচিত হয়েছে। প্রয়োজনে কোণা টেনে পরিবর্তন করুন।',
    },
    camera: {
      title: 'নথির ছবি তুলুন',
      nidGuide: 'পর্যাপ্ত আলোতে ফ্রেমের ভেতর এনআইডি কার্ডটি সোজা রাখুন',
      birthGuide: 'ফ্রেমের ভেতর জন্ম নিবন্ধন সনদটি সমতলভাবে রাখুন',
      capture: 'ছবি তুলুন',
      switchCamera: 'ক্যামেরা বদলান',
      close: 'বন্ধ করুন',
      permissionError:
        'লাইভ ক্যামেরা প্রিভিউ চালু করা যায়নি। নিচের বাটনে ট্যাপ করে ডিভাইস ক্যামেরা ব্যবহার করুন।',
      useDeviceCamera: 'ডিভাইস ক্যামেরায় ছবি তুলুন',
    },
    results: {
      title: 'সংগৃহীত নথির তথ্য',
      subtitle: 'প্রতিটি তথ্য প্রয়োজনমতো সম্পাদনা করুন এবং আলাদাভাবে বা একত্রে কপি করুন।',
      extractedSummary: (filled, total) => `${total}টি ঘরের মধ্যে ${filled}টি তথ্য পাওয়া গেছে`,
      verificationSummary: (count) => `${count}টি তথ্য যাচাই প্রয়োজন`,
      verifyBadge: 'যাচাই করুন',
      confirmVerified: 'সঠিক নিশ্চিত করুন',
      verificationNotice:
        'হলুদ চিহ্নিত ঘরগুলোতে লেখা অস্পষ্ট বা ফরম্যাট ভিন্ন ছিল। কোনো তথ্য পরিবর্তন বা অনুমান করা হয়নি — মূল নথির সাথে মিলিয়ে নিন।',
      copyAll: 'সব কপি করুন',
      copiedAll: 'সব কপি হয়েছে',
      downloadTxt: 'TXT ডাউনলোড',
      clearAll: 'সব মুছুন',
      processAnother: 'অন্য নথি স্ক্যান করুন',
      documentPreview: 'প্রক্রিয়াকৃত নথির প্রিভিউ',
      zoomIn: 'বড় করুন',
      zoomOut: 'ছোট করুন',
      resetZoom: 'স্বাভাবিক',
      copyField: 'কপি',
      copiedField: 'কপি হয়েছে',
      emptyFieldPlaceholder: 'পাওয়া যায়নি — প্রয়োজনে হাতে লিখুন',
      manualEditHint: 'যে তথ্য পড়া যায়নি তা অনুমান না করে খালি রাখা হয়েছে। সব ঘর সম্পাদনাযোগ্য।',
    },
    fieldLabels: {
      fullNameBn: 'পূর্ণ নাম (বাংলা)',
      fullNameEn: 'পূর্ণ নাম (ইংরেজি)',
      fatherNameBn: 'পিতার নাম (বাংলা)',
      fatherNameEn: 'পিতার নাম (ইংরেজি)',
      motherNameBn: 'মাতার নাম (বাংলা)',
      motherNameEn: 'মাতার নাম (ইংরেজি)',
      dateOfBirth: 'জন্ম তারিখ',
      idNumber: 'এনআইডি / জন্ম নিবন্ধন নম্বর',
      gender: 'লিঙ্গ',
      address: 'ঠিকানা',
      bloodGroup: 'রক্তের গ্রুপ',
      documentType: 'নথির ধরন',
    },
    workflow: {
      title: 'বাংলাদেশি নথির উপযোগী আধুনিক সমাধান',
      subtitle:
        'স্মার্ট কার্ড, পুরাতন লেমিনেটেড এনআইডি এবং জন্ম নিবন্ধন সনদের ছবি বা পিডিএফ থেকে দ্রুত ও নির্ভুলভাবে তথ্য আলাদা করার জন্য নির্মিত।',
      steps: [
        {
          number: '০১.',
          title: 'নথি নির্বাচন ও আপলোড',
          description:
            'এনআইডি বা জন্ম নিবন্ধন নির্বাচন করে JPG, PNG, PDF আপলোড করুন অথবা সরাসরি ক্যামেরায় ছবি তুলুন।',
        },
        {
          number: '০২.',
          title: 'ছবি ক্রপ ও স্পষ্ট করুন',
          description:
            'অপ্রয়োজনীয় অংশ বাদ দিন, বাঁকা ছবি সোজা করুন এবং কনট্রাস্ট বাড়িয়ে ওসিআর নির্ভুলতা নিশ্চিত করুন।',
        },
        {
          number: '০৩.',
          title: 'সম্পাদনা ও এক ক্লিকে কপি',
          description:
            'প্রতিটি বাংলা ও ইংরেজি তথ্য আলাদা বাটনে কপি করুন অথবা সম্পূর্ণ তথ্য TXT ফাইল হিসেবে ডাউনলোড করুন।',
        },
      ],
    },
    supportedFieldsSection: {
      title: 'পৃথক বাংলা ও ইংরেজি তথ্য শনাক্তকরণ',
      subtitle:
        'দৃশ্যমান প্রতিটি তথ্য আলাদা ঘরে সাজানো হয়। অস্পষ্ট বা অনুপস্থিত তথ্য খালি রাখা হয়।',
      items: [
        { title: 'বাংলা ও ইংরেজি নাম', detail: 'আবেদনকারী, পিতা ও মাতার নাম উভয় ভাষায়' },
        { title: 'পরিচয়পত্র ও নিবন্ধন নম্বর', detail: '১০, ১৩ বা ১৭ সংখ্যার এনআইডি এবং ১৭ সংখ্যার জন্ম নিবন্ধন নম্বর' },
        { title: 'জন্ম তারিখ ও ব্যক্তিগত তথ্য', detail: 'জন্ম তারিখ, লিঙ্গ, রক্তের গ্রুপ ও নথির ধরন' },
        { title: 'বিস্তারিত বাংলা ঠিকানা', detail: 'স্থায়ী/বর্তমান ঠিকানা বা জন্মস্থান অক্ষত বাংলায়' },
      ],
    },
    privacySection: {
      title: 'গোপনীয়তা ও নিরাপত্তা সুরক্ষা',
      subtitle: 'আপনার ব্যক্তিগত পরিচয় সংক্রান্ত নথির নিরাপত্তা আমাদের সর্বোচ্চ অগ্রাধিকার।',
      guarantees: [
        {
          title: 'কোনো স্থায়ী সংরক্ষণ নয়',
          detail: 'আপলোড করা ছবি বা পিডিএফ কোনো সার্ভার বা ডাটাবেসে সংরক্ষণ করা হয় না।',
        },
        {
          title: 'তাৎক্ষণিক মুছে ফেলা',
          detail: 'তথ্য সংগ্রহ শেষ হওয়ার সাথে সাথেই অস্থায়ী ছবি মেমোরি থেকে মুছে ফেলা হয়।',
        },
        {
          title: 'লগ বা ইউআরএলে তথ্য নেই',
          detail: 'সংগৃহীত ব্যক্তিগত তথ্য কখনোই পাবলিক ইউআরএল বা সার্ভার লগে প্রকাশ করা হয় না।',
        },
        {
          title: 'নিরাপদ প্রক্রিয়াকরণ',
          detail: 'এনক্রিপ্টেড সংযোগ ও নো-ক্যাশ হেডারের মাধ্যমে সংবেদনশীল তথ্য সুরক্ষিত থাকে।',
        },
      ],
    },
    footer: {
      copyright: 'Porichoy Scan · বাংলাদেশি এনআইডি ও জন্ম নিবন্ধন তথ্য সংগ্রহকারী',
      note: 'সরকারি কাজে ব্যবহারের আগে সংগৃহীত তথ্য মূল নথির সাথে মিলিয়ে নিন।',
    },
    notifications: {
      copiedField: (label) => `"${label}" ক্লিপবোর্ডে কপি করা হয়েছে।`,
      copiedAll: 'সকল তথ্য ক্লিপবোর্ডে কপি করা হয়েছে।',
      downloadedTxt: 'সংগৃহীত তথ্য TXT ফাইল হিসেবে ডাউনলোড হয়েছে।',
      clearedAll: 'সকল ঘর খালি করা হয়েছে।',
      extractSuccess: (filled) => `তথ্য সংগ্রহ সম্পন্ন — ${filled}টি তথ্য পাওয়া গেছে।`,
      extractSuccessCached: (filled) =>
        `পূর্ববর্তী স্ক্যান থেকে তাৎক্ষণিক ফলাফল দেখানো হয়েছে (${filled}টি তথ্য)।`,
      noFieldsFound:
        'নথি থেকে স্পষ্ট তথ্য পড়া যায়নি। অনুগ্রহ করে ছবিটি আরও কাছে থেকে ক্রপ বা কনট্রাস্ট বাড়িয়ে চেষ্টা করুন।',
      fileTooLarge: 'ফাইলের আকার ১২ মেগাবাইটের বেশি। অনুগ্রহ করে ছোট ফাইল নির্বাচন করুন।',
      unsupportedFile: 'অসমর্থিত ফাইল। অনুগ্রহ করে JPG, JPEG, PNG বা PDF ফাইল আপলোড করুন।',
      pdfLoadError: 'পিডিএফ ফাইলটি পড়া যায়নি। ফাইলটি পাসওয়ার্ড সুরক্ষিত কি না যাচাই করুন।',
      copyFailed: 'ক্লিপবোর্ডে কপি করা যায়নি। অনুগ্রহ করে লেখাটি সিলেক্ট করে কপি করুন।',
      genericError: 'এই নথি থেকে তথ্য সংগ্রহ করা সম্ভব হয়নি।',
    },
  },
};
