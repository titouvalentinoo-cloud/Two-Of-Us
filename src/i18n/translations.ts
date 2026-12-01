import { Language } from '../types/game';

export const TRANSLATIONS: Record<
  Language,
  {
    dir: 'ltr' | 'rtl';
    title: string;
    subtitle: string;
    chapterBadge: string;
    createRoom: string;
    joinPartner: string;
    enterCodePlaceholder: string;
    soloPractice: string;
    soloSubtitle: string;
    settings: string;
    waitingForPartner: string;
    roomCodeLabel: string;
    copyCode: string;
    copied: string;
    p1Role: string;
    p2Role: string;
    p1Tag: string;
    p2Tag: string;
    partnerConnected: string;
    waitingJoin: string;
    readyBtn: string;
    readyDone: string;
    startChapter: string;
    leaveRoom: string;
    roomNotFound: string;
    roomFull: string;
    firebaseMissingTitle: string;
    firebaseMissingDesc: string;
    configureFirebase: string;
    jump: string;
    nail: string;
    smash: string;
    ping: string;
    swap: string;
    respawning: string;
    chapterComplete: string;
    chapterCompleteDesc: string;
    playAgain: string;
    backToLobby: string;
    settingsTitle: string;
    graphicsQuality: string;
    low: string;
    medium: string;
    high: string;
    fpsCap: string;
    languageLabel: string;
    soundFx: string;
    on: string;
    off: string;
    close: string;
    firebaseConfigLabel: string;
    firebasePasteHint: string;
    saveFirebase: string;
    clearFirebase: string;
    zones: {
      z1Title: string;
      z1Hint: string;
      z2Title: string;
      z2Hint: string;
      z3Title: string;
      z3Hint: string;
      z4Title: string;
      z4Hint: string;
      z5Title: string;
      z5Hint: string;
    };
    controlsHint: string;
  }
> = {
  en: {
    dir: 'ltr',
    title: 'TWO OF US',
    subtitle: 'Chapter 1: The Workshop Shed — Hammer & Nails',
    chapterBadge: '2-PLAYER ONLINE CO-OP • 2.5D PUZZLE PLATFORMER',
    createRoom: 'Create Co-op Room',
    joinPartner: 'Join Partner',
    enterCodePlaceholder: 'CODE (e.g. WXYZ)',
    soloPractice: 'Solo Practice (Tag-Team)',
    soloSubtitle: 'Test all 5 co-op puzzles alone by swapping P1 & P2',
    settings: 'Settings',
    waitingForPartner: 'Waiting for Partner...',
    roomCodeLabel: 'Share this 4-letter Room Code',
    copyCode: 'Copy Code',
    copied: 'Copied!',
    p1Role: 'Player 1 • Nail Launcher',
    p2Role: 'Player 2 • Hammer Head',
    p1Tag: 'P1 • Nails',
    p2Tag: 'P2 • Hammer',
    partnerConnected: 'Partner Connected!',
    waitingJoin: 'Waiting for Player 2 to join...',
    readyBtn: 'Ready!',
    readyDone: 'Ready ✓',
    startChapter: 'Start Chapter 1',
    leaveRoom: 'Leave Room',
    roomNotFound: 'Room not found. Check the 4-letter code.',
    roomFull: 'This room already has 2 players.',
    firebaseMissingTitle: 'Firebase Realtime DB Not Configured',
    firebaseMissingDesc:
      'Online 2-phone co-op requires a Firebase Realtime Database URL & API key. You can paste your Firebase config in Settings or test immediately with Solo Practice (Tag-Team).',
    configureFirebase: 'Configure Firebase',
    jump: 'JUMP',
    nail: 'NAIL',
    smash: 'SMASH',
    ping: 'PING',
    swap: 'SWAP',
    respawning: 'Respawning next to partner...',
    chapterComplete: 'CHAPTER 1 COMPLETE!',
    chapterCompleteDesc:
      'You and your partner conquered The Workshop Shed with Hammer & Nails!',
    playAgain: 'Replay Chapter 1',
    backToLobby: 'Back to Title',
    settingsTitle: 'Game Settings',
    graphicsQuality: 'Graphics Quality',
    low: 'Low (Battery / Budget GPU)',
    medium: 'Medium',
    high: 'High',
    fpsCap: 'FPS Cap',
    languageLabel: 'Language / اللغة',
    soundFx: 'Synthesized Audio',
    on: 'ON',
    off: 'OFF',
    close: 'Save & Close',
    firebaseConfigLabel: 'Firebase Web Config (JSON)',
    firebasePasteHint: 'Paste your Firebase config JSON object from Firebase Console:',
    saveFirebase: 'Save Firebase Config',
    clearFirebase: 'Reset',
    zones: {
      z1Title: 'Zone 1: Bridge the Gap',
      z1Hint: 'P1: Shoot 2 nails into the tall beam • P2: Jump across & smash the crate',
      z2Title: 'Zone 2: The Giant Gear',
      z2Hint: 'P1: Shoot a nail into the spinning gear to freeze it • P2: Ground-pound the switch',
      z3Title: 'Zone 3: Magnetic Grapple Chasm',
      z3Hint: 'P1: Shoot nails across the backboard • P2: Grapple nail-to-nail & activate pulley',
      z4Title: 'Zone 4: Catapult Launch',
      z4Hint: 'P1: Stand on catapult • P2: Ground-pound spring pad • P1: Drop the rope ramp',
      z5Title: 'Zone 5: The Golden Gear Gate',
      z5Hint: 'Stand on both pressure plates together & press POWER simultaneously!',
    },
    controlsHint: 'PC: A/D Move • Space Jump • E Power • F Ping • Tab Swap (Solo)',
  },
  ar: {
    dir: 'rtl',
    title: 'اثنان منّا',
    subtitle: 'الفصل ١: ورشة النجارة — المطرقة والمسامير',
    chapterBadge: 'تعاون أونلاين للاعبين • مغامرة ألغاز ٢.٥D',
    createRoom: 'إنشاء غرفة تعاونية',
    joinPartner: 'انضمام للشريك',
    enterCodePlaceholder: 'الكود (مثلاً WXYZ)',
    soloPractice: 'تدريب فردي (تبديل)',
    soloSubtitle: 'جرّب جميع الألغاز الخمسة بمفردك عبر التبديل بين اللاعبين',
    settings: 'الإعدادات',
    waitingForPartner: 'بانتظار انضمام الشريك...',
    roomCodeLabel: 'شارك كود الغرفة المكون من ٤ أحرف',
    copyCode: 'نسخ الكود',
    copied: 'تم النسخ!',
    p1Role: 'اللاعب ١ • قاذف المسامير',
    p2Role: 'اللاعب ٢ • صاحب المطرقة',
    p1Tag: 'ل١ • مسامير',
    p2Tag: 'ل٢ • مطرقة',
    partnerConnected: 'تم اتصال الشريك!',
    waitingJoin: 'بانتظار دخول اللاعب الثاني...',
    readyBtn: 'جاهز!',
    readyDone: 'جاهز ✓',
    startChapter: 'ابدأ الفصل ١',
    leaveRoom: 'مغادرة الغرفة',
    roomNotFound: 'الغرفة غير موجودة. تأكد من الكود.',
    roomFull: 'الغرفة ممتلئة بلاعبين بالفعل.',
    firebaseMissingTitle: 'قاعدة بيانات Firebase غير مضبوطة',
    firebaseMissingDesc:
      'اللعب التعاوني عبر هاتفين يتطلب إعدادات Firebase Realtime Database. يمكنك لصقها في الإعدادات أو تجربة وضع التدريب الفردي فوراً.',
    configureFirebase: 'إعداد Firebase',
    jump: 'قفز',
    nail: 'مسمار',
    smash: 'سحق',
    ping: 'تنبيه',
    swap: 'تبديل',
    respawning: 'جارٍ العودة بجانب شريكك...',
    chapterComplete: 'اكتمل الفصل الأول!',
    chapterCompleteDesc: 'تغلبتما معاً على ورشة النجارة بالمطرقة والمسامير!',
    playAgain: 'إعادة الفصل ١',
    backToLobby: 'العودة للرئيسية',
    settingsTitle: 'إعدادات اللعبة',
    graphicsQuality: 'جودة الرسومات',
    low: 'منخفضة (للهواتف الاقتصادية)',
    medium: 'متوسطة',
    high: 'عالية',
    fpsCap: 'حد الإطارات (FPS)',
    languageLabel: 'اللغة / Language',
    soundFx: 'المؤثرات الصوتية',
    on: 'مفعّل',
    off: 'معطّل',
    close: 'حفظ وإغلاق',
    firebaseConfigLabel: 'إعدادات Firebase (JSON)',
    firebasePasteHint: 'الصق كود JSON الخاص بـ Firebase هنا:',
    saveFirebase: 'حفظ الإعدادات',
    clearFirebase: 'مسح',
    zones: {
      z1Title: 'المنطقة ١: جسر الفجوة',
      z1Hint: 'ل١: أطلق مسمارين في العمود الخشبي • ل٢: اقفز واسحق الصندوق',
      z2Title: 'المنطقة ٢: الترس العملاق',
      z2Hint: 'ل١: أطلق مسماراً على الترس لتجميده • ل٢: اضغط الزر بالمطرقة لإنزال الجسر',
      z3Title: 'المنطقة ٣: هاوية الخطاف المغناطيسي',
      z3Hint: 'ل١: أطلق مسامير عبر اللوح • ل٢: تأرجح بالمطرقة وفعّل رافعة البكرة',
      z4Title: 'المنطقة ٤: منصة القذف',
      z4Hint: 'ل١: قف على المنجنيق • ل٢: اسحق زنبرك الإطلاق • ل١: أنزل جسر الحبل',
      z5Title: 'المنطقة ٥: بوابة الترس الذهبي',
      z5Hint: 'قفا على لوحتي الضغط معاً واستخدما القوة في نفس اللحظة!',
    },
    controlsHint: 'كمبيوتر: A/D حركة • Space قفز • E قوة • F تنبيه • Tab تبديل',
  },
};
