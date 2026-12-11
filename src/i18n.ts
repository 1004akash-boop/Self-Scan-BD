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
    cooldownButton: (seconds: number) => string;
    resetAll: string;
    extractingHint: string;
    stagePreparing: string;
    stageModelLoading: (percent: number) => string;
    stageOcr: string;
    stageOcrProgress: (percent: number) => string;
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
    resetAll: string;
    processAnother: string;
    documentPreview: string;
    zoomIn: string;
    zoomOut: string;
    resetZoom: string;
    copyField: string;
    copiedField: string;
    emptyFieldPlaceholder: string;
    manualEditHint: string;
    rawOcrTitle: string;
    rawOcrSubtitle: string;
    copyRawOcr: string;
    copiedRawOcr: string;
    showRawOcr: string;
    hideRawOcr: string;
    rawOcrEmpty: string;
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
    resetAllSuccess: string;
    extractSuccess: (filled: number) => string;
    extractSuccessCached: (filled: number) => string;
    noFieldsFound: string;
    fileTooLarge: string;
    unsupportedFile: string;
    pdfLoadError: string;
    copyFailed: string;
    genericError: string;
    errors: {
      INVALID_FORMAT: string;
      IMAGE_TOO_LARGE: string;
      UNCLEAR_DOCUMENT: string;
      AUTH_FAILURE: string;
      RATE_LIMIT: string;
      RATE_LIMIT_MINUTE: (seconds: number) => string;
      RATE_LIMIT_DAILY: string;
      NETWORK_ERROR: string;
      TIMEOUT: string;
      SERVER_ERROR: string;
    };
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
        '100% browser-based OCR: images never leave your device or touch any external server.',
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
      extractingButton: 'Processing Locally...',
      cooldownButton: (seconds) => `Wait ${seconds}s before retry`,
      resetAll: 'Reset All',
      extractingHint: 'Recognizing Bangla and English text inside your browser...',
      stagePreparing: 'Enhancing cropped image contrast...',
      stageModelLoading: (percent) => `Loading Bengali & English OCR engine (${percent}%)...`,
      stageOcr: 'Recognizing Bangla & English text on device...',
      stageOcrProgress: (percent) => `Recognizing Bangla & English text (${percent}%)...`,
      stageValidating: 'Parsing fields & checking confidence...',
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
        'Fields marked Verify had lower OCR confidence, unusual formatting, or Bangla-to-English NID transliteration. Please check against your physical document.',
      copyAll: 'Copy All',
      copiedAll: 'Copied All',
      downloadTxt: 'Download TXT',
      clearAll: 'Clear All',
      resetAll: 'Reset All',
      processAnother: 'Process Another Document',
      documentPreview: 'Processed Document Preview',
      zoomIn: 'Zoom In',
      zoomOut: 'Zoom Out',
      resetZoom: 'Reset',
      copyField: 'Copy',
      copiedField: 'Copied',
      emptyFieldPlaceholder: 'Not detected — type manually if needed',
      manualEditHint: 'Unrecognized fields remain blank without guessing. All fields are editable.',
      rawOcrTitle: 'Recognized OCR Text',
      rawOcrSubtitle: 'Full text read from the document so you can copy any missed details manually.',
      copyRawOcr: 'Copy Text',
      copiedRawOcr: 'Copied',
      showRawOcr: 'Show OCR Text',
      hideRawOcr: 'Hide OCR Text',
      rawOcrEmpty: 'No readable text was recognized from this image. Try rotating upright or increasing contrast.',
    },
    fieldLabels: {
      fullNameBn: 'Full Name (Bangla)',
      fullNameEn: 'Full Name (English)',
      fatherNameBn: "Father's Name (Bangla)",
      fatherNameEn: "Father's Name (English)",
      motherNameBn: "Mother's Name (Bangla)",
      motherNameEn: "Mother's Name (English)",
      dateOfBirth: 'Date of Birth',
      nidNumber: 'NID Number',
      birthCertificateNumber: 'Birth Certificate Number',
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
      title: 'On-Device Privacy Protection',
      subtitle:
        'All OCR recognition runs locally inside your browser with zero external transmission.',
      guarantees: [
        {
          title: '100% Browser-Based OCR',
          detail: 'Tesseract.js recognizes Bangla and English text directly on your device without sending images to any API.',
        },
        {
          title: 'No Database or Storage',
          detail: 'No localStorage, sessionStorage, IndexedDB, or server database is ever used for personal documents.',
        },
        {
          title: 'Immediate Memory Cleanup',
          detail: 'Temporary canvas buffers release right after OCR finishes, and Reset All clears all preview and result data.',
        },
        {
          title: 'Zero Data Transmission',
          detail: 'Extracted names, ID numbers, and addresses remain strictly inside your active browser tab.',
        },
      ],
    },
    footer: {
      copyright: 'Porichoy Scan · Local Browser NID & Birth Registration OCR Utility',
      note: 'Always verify extracted official numbers against your physical document.',
    },
    notifications: {
      copiedField: (label) => `Copied "${label}" to clipboard.`,
      copiedAll: 'Copied all filled information to clipboard.',
      downloadedTxt: 'Downloaded extracted information as TXT.',
      clearedAll: 'Cleared all extracted fields.',
      resetAllSuccess: 'Reset complete — uploaded image, preview, and extracted data cleared.',
      extractSuccess: (filled) => `Extraction complete — ${filled} fields recognized.`,
      extractSuccessCached: (filled) =>
        `Loaded instant result for unchanged document (${filled} fields).`,
      noFieldsFound:
        'No readable document fields were detected. Try cropping closer or increasing contrast.',
      fileTooLarge: 'File size exceeds 12 MB. Please choose a smaller image or PDF.',
      unsupportedFile: 'Unsupported file type. Please upload JPG, JPEG, PNG, or PDF.',
      pdfLoadError: 'Could not read this PDF file. Please verify it is not password-protected.',
      copyFailed: 'Clipboard access was blocked. Please select and copy the text manually.',
      genericError: 'Could not process this document inside the browser. Please try again.',
      errors: {
        INVALID_FORMAT:
          'Invalid image format or corrupted file. Please upload a valid JPG, JPEG, PNG, or PDF.',
        IMAGE_TOO_LARGE:
          'Image size exceeds the 12 MB processing limit. Please upload or crop a smaller file.',
        UNCLEAR_DOCUMENT:
          'The document appears unclear or unreadable. Try cropping closer, rotating upright, or increasing contrast.',
        AUTH_FAILURE:
          'Browser OCR engine could not initialize. Please reload the page and try again.',
        RATE_LIMIT:
          'OCR engine is busy. Please wait a moment and try again.',
        RATE_LIMIT_MINUTE: (seconds) =>
          `OCR engine is busy. Please wait ${seconds} seconds before retrying.`,
        RATE_LIMIT_DAILY:
          'OCR engine reached its temporary queue limit. Please try again in a moment.',
        NETWORK_ERROR:
          'Could not load local OCR language assets. Please check your connection and try again.',
        TIMEOUT:
          'Local document OCR timed out. Try cropping closer to the document text.',
        SERVER_ERROR:
          'Browser OCR engine encountered an error. Please reset and try again.',
      },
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
        '১০০% ব্রাউজার-ভিত্তিক ওসিআর: আপনার ছবি কখনোই ডিভাইসের বাইরে বা কোনো সার্ভারে পাঠানো হয় না।',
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
      extractingButton: 'ব্রাউজারে পড়া হচ্ছে...',
      cooldownButton: (seconds) => `পুনরায় চেষ্টার জন্য ${seconds} সেকেন্ড অপেক্ষা করুন`,
      resetAll: 'সব রিসেট করুন',
      extractingHint: 'আপনার ডিভাইসেই বাংলা ও ইংরেজি তথ্য পড়া হচ্ছে...',
      stagePreparing: 'ক্রপ করা ছবির মান উন্নত করা হচ্ছে...',
      stageModelLoading: (percent) => `বাংলা ও ইংরেজি ওসিআর ইঞ্জিন চালু হচ্ছে (${percent}%)...`,
      stageOcr: 'ডিভাইসেই বাংলা ও ইংরেজি লেখা পড়া হচ্ছে...',
      stageOcrProgress: (percent) => `বাংলা ও ইংরেজি লেখা পড়া হচ্ছে (${percent}%)...`,
      stageValidating: 'তথ্য যাচাই ও মিলিয়ে দেখা হচ্ছে...',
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
        'হলুদ চিহ্নিত ঘরগুলোতে লেখা অস্পষ্ট, ভিন্ন ফরম্যাট অথবা বাংলা থেকে ইংরেজি রূপান্তর হয়েছে — মূল নথির সাথে মিলিয়ে নিন।',
      copyAll: 'সব কপি করুন',
      copiedAll: 'সব কপি হয়েছে',
      downloadTxt: 'TXT ডাউনলোড',
      clearAll: 'সব মুছুন',
      resetAll: 'সব রিসেট করুন',
      processAnother: 'অন্য নথি স্ক্যান করুন',
      documentPreview: 'প্রক্রিয়াকৃত নথির প্রিভিউ',
      zoomIn: 'বড় করুন',
      zoomOut: 'ছোট করুন',
      resetZoom: 'স্বাভাবিক',
      copyField: 'কপি',
      copiedField: 'কপি হয়েছে',
      emptyFieldPlaceholder: 'পাওয়া যায়নি — প্রয়োজনে হাতে লিখুন',
      manualEditHint: 'যে তথ্য পড়া যায়নি তা অনুমান না করে খালি রাখা হয়েছে। সব ঘর সম্পাদনাযোগ্য।',
      rawOcrTitle: 'শনাক্তকৃত ওসিআর টেক্সট',
      rawOcrSubtitle: 'কোনো তথ্য স্বয়ংক্রিয়ভাবে না বসলে এখান থেকে দেখে বা কপি করে ঘরে বসান।',
      copyRawOcr: 'টেক্সট কপি',
      copiedRawOcr: 'কপি হয়েছে',
      showRawOcr: 'ওসিআর টেক্সট দেখুন',
      hideRawOcr: 'ওসিআর টেক্সট লুকান',
      rawOcrEmpty: 'এই ছবি থেকে কোনো স্পষ্ট লেখা পড়া যায়নি। ছবিটি সোজা করে বা কনট্রাস্ট বাড়িয়ে চেষ্টা করুন।',
    },
    fieldLabels: {
      fullNameBn: 'পূর্ণ নাম (বাংলা)',
      fullNameEn: 'পূর্ণ নাম (ইংরেজি)',
      fatherNameBn: 'পিতার নাম (বাংলা)',
      fatherNameEn: 'পিতার নাম (ইংরেজি)',
      motherNameBn: 'মাতার নাম (বাংলা)',
      motherNameEn: 'মাতার নাম (ইংরেজি)',
      dateOfBirth: 'জন্ম তারিখ',
      nidNumber: 'এনআইডি নম্বর',
      birthCertificateNumber: 'জন্ম নিবন্ধন নম্বর',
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
      title: 'সম্পূর্ণ ডিভাইস-ভিত্তিক গোপনীয়তা সুরক্ষা',
      subtitle: 'কোনো সার্ভার বা তৃতীয় পক্ষের এপিআই ছাড়াই সরাসরি আপনার ব্রাউজারে ওসিআর সম্পন্ন হয়।',
      guarantees: [
        {
          title: '১০০% ব্রাউজার-ভিত্তিক ওসিআর',
          detail: 'Tesseract.js সরাসরি আপনার ডিভাইসেই বাংলা ও ইংরেজি তথ্য পড়ে; কোনো ছবি বাইরে পাঠানো হয় না।',
        },
        {
          title: 'কোনো ডাটাবেস বা স্টোরেজ নয়',
          detail: 'ব্যক্তিগত তথ্য বা ছবি localStorage, sessionStorage বা কোনো ডাটাবেসে সংরক্ষণ করা হয় না।',
        },
        {
          title: 'তাৎক্ষণিক মেমোরি পরিষ্কার',
          detail: 'ওসিআর শেষেই অস্থায়ী ক্যানভাস ডেটা মুছে ফেলা হয় এবং Reset All সব তথ্য পরিষ্কার করে।',
        },
        {
          title: 'শূন্য সার্ভার ট্রান্সমিশন',
          detail: 'আপনার নাম, এনআইডি বা জন্ম নিবন্ধন তথ্য কেবল আপনার সক্রিয় ব্রাউজার ট্যাবেই সীমাবদ্ধ থাকে।',
        },
      ],
    },
    footer: {
      copyright: 'Porichoy Scan · ব্রাউজার-ভিত্তিক বাংলাদেশি এনআইডি ও জন্ম নিবন্ধন ওসিআর',
      note: 'সরকারি কাজে ব্যবহারের আগে সংগৃহীত তথ্য মূল নথির সাথে মিলিয়ে নিন।',
    },
    notifications: {
      copiedField: (label) => `"${label}" ক্লিপবোর্ডে কপি করা হয়েছে।`,
      copiedAll: 'সকল তথ্য ক্লিপবোর্ডে কপি করা হয়েছে।',
      downloadedTxt: 'সংগৃহীত তথ্য TXT ফাইল হিসেবে ডাউনলোড হয়েছে।',
      clearedAll: 'সকল ঘর খালি করা হয়েছে।',
      resetAllSuccess: 'সব রিসেট সম্পন্ন — ছবি, প্রিভিউ এবং সংগৃহীত সব তথ্য মুছে ফেলা হয়েছে।',
      extractSuccess: (filled) => `তথ্য সংগ্রহ সম্পন্ন — ${filled}টি তথ্য পাওয়া গেছে।`,
      extractSuccessCached: (filled) =>
        `পূর্ববর্তী স্ক্যান থেকে তাৎক্ষণিক ফলাফল দেখানো হয়েছে (${filled}টি তথ্য)।`,
      noFieldsFound:
        'নথি থেকে স্পষ্ট তথ্য পড়া যায়নি। অনুগ্রহ করে ছবিটি আরও কাছে থেকে ক্রপ বা কনট্রাস্ট বাড়িয়ে চেষ্টা করুন।',
      fileTooLarge: 'ফাইলের আকার ১২ মেগাবাইটের বেশি। অনুগ্রহ করে ছোট ফাইল নির্বাচন করুন।',
      unsupportedFile: 'অসমর্থিত ফাইল। অনুগ্রহ করে JPG, JPEG, PNG বা PDF ফাইল আপলোড করুন।',
      pdfLoadError: 'পিডিএফ ফাইলটি পড়া যায়নি। ফাইলটি পাসওয়ার্ড সুরক্ষিত কি না যাচাই করুন।',
      copyFailed: 'ক্লিপবোর্ডে কপি করা যায়নি। অনুগ্রহ করে লেখাটি সিলেক্ট করে কপি করুন।',
      genericError: 'ব্রাউজারে নথিটি প্রক্রিয়া করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
      errors: {
        INVALID_FORMAT:
          'ফাইলের ধরন সঠিক নয় বা ছবিটি ত্রুটিপূর্ণ। অনুগ্রহ করে সঠিক JPG, JPEG, PNG বা PDF আপলোড করুন।',
        IMAGE_TOO_LARGE:
          'ছবির আকার ১২ মেগাবাইট সীমার বেশি। অনুগ্রহ করে ছোট ফাইল দিন বা ছবি ক্রপ করুন।',
        UNCLEAR_DOCUMENT:
          'নথিটি অস্পষ্ট বা পড়া যাচ্ছে না। আরও কাছে থেকে ক্রপ করুন, সোজা করুন অথবা কনট্রাস্ট বাড়িয়ে চেষ্টা করুন।',
        AUTH_FAILURE:
          'ব্রাউজার ওসিআর ইঞ্জিন চালু করা যায়নি। অনুগ্রহ করে পেজ রিলোড করে আবার চেষ্টা করুন।',
        RATE_LIMIT:
          'ওসিআর ইঞ্জিন বর্তমানে ব্যস্ত। কিছুক্ষণ পর আবার চেষ্টা করুন।',
        RATE_LIMIT_MINUTE: (seconds) =>
          `ওসিআর ইঞ্জিন ব্যস্ত আছে। পুনরায় চেষ্টা করতে ${seconds} সেকেন্ড অপেক্ষা করুন।`,
        RATE_LIMIT_DAILY:
          'অস্থায়ী ওসিআর কিউ পূর্ণ হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
        NETWORK_ERROR:
          'ওসিআর ভাষার ফাইল লোড করা যায়নি। অনুগ্রহ করে সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।',
        TIMEOUT:
          'ব্রাউজার ওসিআরে বেশি সময় লাগছে। নথির অংশটি কাছ থেকে ক্রপ করে চেষ্টা করুন।',
        SERVER_ERROR:
          'ব্রাউজার ওসিআর প্রক্রিয়াকরণে ত্রুটি ঘটেছে। রিসেট করে আবার চেষ্টা করুন।',
      },
    },
  },
};
