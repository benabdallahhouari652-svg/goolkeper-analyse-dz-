import type { EventCategory, Lang, ShotOrigin } from './types';

export interface ActionDef {
  key: string;
  category: EventCategory;
  defaultRating: 'positive' | 'neutral' | 'negative';
  isSave?: boolean;
  isGoal?: boolean;
  isDistSuccess?: boolean;
  isDistFail?: boolean;
  label: Record<Lang, string>;
}

export const ACTIONS: ActionDef[] = [
  // Shot Stopping
  {
    key: 'save_easy',
    category: 'shot_stopping',
    defaultRating: 'positive',
    isSave: true,
    label: { ar: 'تصدي وإمساك', fr: 'Arrêt capté', en: 'Clean Catch' },
  },
  {
    key: 'save_hard',
    category: 'shot_stopping',
    defaultRating: 'positive',
    isSave: true,
    label: { ar: 'تصدي صعب / إبعاد', fr: 'Arrêt difficile / Déviation', en: 'Big Save / Parry' },
  },
  {
    key: 'save_1v1',
    category: 'shot_stopping',
    defaultRating: 'positive',
    isSave: true,
    label: { ar: 'تصدي انفراد 1v1', fr: 'Arrêt face-à-face 1v1', en: '1v1 Save' },
  },
  {
    key: 'save_rebound',
    category: 'shot_stopping',
    defaultRating: 'neutral',
    isSave: true,
    label: { ar: 'إبعاد مع ارتداد', fr: 'Parade avec rebond', en: 'Parry (Rebound)' },
  },
  {
    key: 'goal_unstoppable',
    category: 'shot_stopping',
    defaultRating: 'neutral',
    isGoal: true,
    label: { ar: 'هدف (غير قابل للصد)', fr: 'But (inarrêtable)', en: 'Goal (Unstoppable)' },
  },
  {
    key: 'goal_gk_error',
    category: 'shot_stopping',
    defaultRating: 'negative',
    isGoal: true,
    label: { ar: 'هدف (خطأ حارس)', fr: 'But (erreur gardien)', en: 'Goal (GK Error)' },
  },

  // Crosses & Aerial
  {
    key: 'cross_claim',
    category: 'crosses',
    defaultRating: 'positive',
    label: { ar: 'خروج وإمساك عرضية', fr: 'Sortie aérienne captée', en: 'High Claim' },
  },
  {
    key: 'cross_punch',
    category: 'crosses',
    defaultRating: 'neutral',
    label: { ar: 'إبعاد بالقبضة', fr: 'Boxe du ballon', en: 'Punch Clear' },
  },
  {
    key: 'cross_missed',
    category: 'crosses',
    defaultRating: 'negative',
    label: { ar: 'خروج خاطئ / فشل', fr: 'Sortie ratée', en: 'Missed Cross' },
  },
  {
    key: 'cross_hesitation',
    category: 'crosses',
    defaultRating: 'negative',
    label: { ar: 'تردد في الخروج', fr: 'Hésitation sur centre', en: 'Hesitation' },
  },

  // Distribution
  {
    key: 'dist_short_ok',
    category: 'distribution',
    defaultRating: 'positive',
    isDistSuccess: true,
    label: { ar: 'تمريرة قصيرة ناجحة', fr: 'Relance courte réussie', en: 'Short Pass OK' },
  },
  {
    key: 'dist_short_err',
    category: 'distribution',
    defaultRating: 'negative',
    isDistFail: true,
    label: { ar: 'تمريرة قصيرة خاطئة', fr: 'Relance courte ratée', en: 'Short Pass Err' },
  },
  {
    key: 'dist_long_ok',
    category: 'distribution',
    defaultRating: 'positive',
    isDistSuccess: true,
    label: { ar: 'كرة طويلة دقيقة', fr: 'Jeu long précis', en: 'Long Ball OK' },
  },
  {
    key: 'dist_long_err',
    category: 'distribution',
    defaultRating: 'negative',
    isDistFail: true,
    label: { ar: 'كرة طويلة خاطئة', fr: 'Jeu long raté', en: 'Long Ball Err' },
  },
  {
    key: 'dist_throw_ok',
    category: 'distribution',
    defaultRating: 'positive',
    isDistSuccess: true,
    label: { ar: 'رمية يد دقيقة', fr: 'Relance à la main OK', en: 'Throw OK' },
  },
  {
    key: 'dist_press_err',
    category: 'distribution',
    defaultRating: 'negative',
    isDistFail: true,
    label: { ar: 'فقدان كرة تحت الضغط', fr: 'Perte sous pressing', en: 'Lost Under Press' },
  },

  // Sweeping
  {
    key: 'sweep_ok',
    category: 'sweeping',
    defaultRating: 'positive',
    label: { ar: 'تغطية خلف الدفاع', fr: 'Sortie en libéro OK', en: 'Good Sweeping' },
  },
  {
    key: 'sweep_late',
    category: 'sweeping',
    defaultRating: 'negative',
    label: { ar: 'تأخر في الخروج', fr: 'Sortie tardive', en: 'Late Sweep' },
  },
  {
    key: 'sweep_foul',
    category: 'sweeping',
    defaultRating: 'negative',
    label: { ar: 'تدخل خاطئ / خطأ', fr: 'Faute en sortie', en: 'Sweep Foul' },
  },

  // Set Pieces & Penalties
  {
    key: 'sp_penalty_save',
    category: 'set_pieces',
    defaultRating: 'positive',
    isSave: true,
    label: { ar: 'تصدي ركلة جزاء', fr: 'Penalty arrêté', en: 'Penalty Saved' },
  },
  {
    key: 'sp_penalty_goal',
    category: 'set_pieces',
    defaultRating: 'neutral',
    isGoal: true,
    label: { ar: 'هدف ركلة جزاء', fr: 'Penalty encaissé', en: 'Penalty Conceded' },
  },
  {
    key: 'sp_corner_ok',
    category: 'set_pieces',
    defaultRating: 'positive',
    label: { ar: 'تنظيم وتأمين ركنية', fr: 'Corner bien géré', en: 'Corner Handled' },
  },
  {
    key: 'sp_wall_err',
    category: 'set_pieces',
    defaultRating: 'negative',
    label: { ar: 'خلل في الحائط / التمركز', fr: 'Mur / Placement raté', en: 'Wall / Position Err' },
  },
];

export const ACTION_MAP = Object.fromEntries(ACTIONS.map((a) => [a.key, a]));

export const CATEGORY_LABELS: Record<EventCategory, Record<Lang, string>> = {
  shot_stopping: { ar: 'التصديات', fr: 'Arrêts', en: 'Shot Stopping' },
  crosses: { ar: 'الكرات العرضية', fr: 'Centres & Aérien', en: 'Crosses & Aerial' },
  distribution: { ar: 'التوزيع والقدم', fr: 'Jeu au pied', en: 'Distribution' },
  sweeping: { ar: 'اللعب خلف الدفاع', fr: 'Jeu en libéro', en: 'Sweeping' },
  set_pieces: { ar: 'الكرات الثابتة', fr: 'Coups de pied arrêtés', en: 'Set Pieces' },
};

export const ORIGIN_LABELS: Record<ShotOrigin, Record<Lang, string>> = {
  six_yard: { ar: '6 ياردات', fr: '6 mètres', en: '6-Yard Box' },
  inside_box: { ar: 'داخل المنطقة', fr: 'Dans la surface', en: 'Inside Box' },
  outside_box: { ar: 'خارج المنطقة', fr: 'Hors surface', en: 'Outside Box' },
  penalty: { ar: 'ركلة جزاء', fr: 'Penalty', en: 'Penalty' },
};

export const UI = {
  appName: 'Goolkeper Analyse DZ',
  subtitle: {
    ar: 'تحليل احترافي لحراس المرمى',
    fr: 'Analyse Pro Gardiens de But',
    en: 'Pro Goalkeeper Analysis',
  },
  tabs: {
    live: { ar: 'الوسم المباشر', fr: 'Tagging Live', en: 'Live Tagging' },
    video: { ar: 'الفيديو والرسم', fr: 'Vidéo & Dessin', en: 'Video & Draw' },
    board: { ar: 'السبورة التكتيكية', fr: 'Tableau Tactique', en: 'Tactical Board' },
    lab: { ar: 'مختبر الحارس', fr: 'Labo Gardien', en: 'GK Lab' },
    reports: { ar: 'التقارير', fr: 'Rapports', en: 'Reports' },
  },
  live: {
    matchClock: { ar: 'ساعة المباراة', fr: 'Chrono match', en: 'Match Clock' },
    start: { ar: 'تشغيل', fr: 'Démarrer', en: 'Start' },
    pause: { ar: 'إيقاف', fr: 'Pause', en: 'Pause' },
    reset: { ar: 'تصفير', fr: 'Réinitialiser', en: 'Reset' },
    activeGk: { ar: 'الحارس النشط', fr: 'Gardien actif', en: 'Active GK' },
    addGk: { ar: 'إضافة حارس', fr: 'Ajouter gardien', en: 'Add GK' },
    rating: { ar: 'تقييم القرار', fr: 'Évaluation', en: 'Decision Rating' },
    positive: { ar: 'إيجابي', fr: 'Positif', en: 'Positive' },
    neutral: { ar: 'محايد', fr: 'Neutre', en: 'Neutral' },
    negative: { ar: 'سلبي', fr: 'Négatif', en: 'Negative' },
    goalMap: { ar: 'خريطة المرمى (اختر المنطقة)', fr: 'Cage (choisir la zone)', en: 'Goal Map (select zone)' },
    clearZone: { ar: 'مسح التحديد', fr: 'Effacer', en: 'Clear' },
    shotOrigin: { ar: 'مكان التسديدة', fr: 'Zone de tir', en: 'Shot Origin' },
    quickNote: { ar: 'ملاحظة سريعة (اختياري)...', fr: 'Note rapide (optionnel)...', en: 'Quick note (optional)...' },
    tapToTag: { ar: 'اضغط على أي إجراء لتسجيله فوراً', fr: 'Touchez une action pour tagger', en: 'Tap any action to tag live' },
    timeline: { ar: 'سجل الأحداث المباشر', fr: 'Chronologie des actions', en: 'Live Event Timeline' },
    noEvents: { ar: 'لا توجد أحداث مسجلة بعد', fr: 'Aucun événement enregistré', en: 'No events tagged yet' },
    allEvents: { ar: 'الكل', fr: 'Tout', en: 'All' },
    drawOnVideo: { ar: 'تحليل / رسم', fr: 'Analyser / Dessiner', en: 'Analyze / Draw' },
    taggedToast: { ar: 'تم تسجيل الحدث', fr: 'Action enregistrée', en: 'Event tagged' },
    gkName: { ar: 'اسم الحارس', fr: 'Nom du gardien', en: 'Goalkeeper Name' },
    gkNumber: { ar: 'الرقم', fr: 'Numéro', en: 'Number' },
    gkClub: { ar: 'النادي / الأكاديمية', fr: 'Club / Académie', en: 'Club / Academy' },
    save: { ar: 'حفظ', fr: 'Enregistrer', en: 'Save' },
    cancel: { ar: 'إلغاء', fr: 'Annuler', en: 'Cancel' },
  },
  video: {
    uploadVideo: { ar: 'تحميل فيديو المباراة', fr: 'Charger la vidéo', en: 'Load Match Video' },
    noVideoHint: {
      ar: 'يمكنك تحميل فيديو محلي (MP4/WebM) أو الرسم مباشرة على الملعب التدريبي الافتراضي.',
      fr: 'Chargez une vidéo locale (MP4/WebM) ou dessinez sur le terrain virtuel.',
      en: 'Load a local video (MP4/WebM) or draw directly on the virtual pitch frame.',
    },
    tools: {
      pen: { ar: 'قلم حر', fr: 'Crayon', en: 'Pen' },
      arrow: { ar: 'سهم', fr: 'Flèche', en: 'Arrow' },
      dashed: { ar: 'سهم منقطع', fr: 'Pointillés', en: 'Dashed' },
      circle: { ar: 'دائرة', fr: 'Cercle', en: 'Circle' },
      cone: { ar: 'مثلث التسديد', fr: 'Cône de tir', en: 'Shot Cone' },
      text: { ar: 'نص', fr: 'Texte', en: 'Text' },
    },
    coneHint: {
      ar: 'مثلث زاوية التسديد: اضغط 3 نقاط (الكرة → القائم الأول → القائم الثاني)',
      fr: 'Cône de tir : cliquez 3 points (Ballon → Poteau 1 → Poteau 2)',
      en: 'Shot Cone: click 3 points (Ball → Left Post → Right Post)',
    },
    textPrompt: { ar: 'أدخل الملاحظة النصية:', fr: 'Saisir le texte :', en: 'Enter annotation text:' },
    undo: { ar: 'تراجع', fr: 'Annuler', en: 'Undo' },
    redo: { ar: 'إعادة', fr: 'Rétablir', en: 'Redo' },
    clear: { ar: 'مسح', fr: 'Effacer', en: 'Clear' },
    saveToEvent: { ar: 'حفظ الرسم للوسم', fr: 'Lier au tag', en: 'Save to Tag' },
    exportPng: { ar: 'تصدير صورة PNG', fr: 'Exporter PNG', en: 'Export PNG' },
    tagNow: { ar: 'وسم هذه اللحظة', fr: 'Tagger cet instant', en: 'Tag Moment' },
    linkedEvents: { ar: 'لقطات المباراة المرتبطة', fr: 'Clips liés', en: 'Linked Event Clips' },
    hasDrawing: { ar: 'رسم', fr: 'Dessin', en: 'Drawing' },
    savedToast: { ar: 'تم حفظ الرسم على اللقطة', fr: 'Dessin enregistré sur le clip', en: 'Drawing saved to clip' },
    preRoll: { ar: 'قبل الحدث (ث)', fr: 'Avant (s)', en: 'Pre-roll (s)' },
    speed: { ar: 'السرعة', fr: 'Vitesse', en: 'Speed' },
    stepBack: { ar: '-5ث', fr: '-5s', en: '-5s' },
    stepFwd: { ar: '+5ث', fr: '+5s', en: '+5s' },
    switchVirtual: { ar: 'خلفية ملعب', fr: 'Fond terrain', en: 'Pitch BG' },
    moveTool: { ar: 'تحريك / تتبع', fr: 'Déplacer / Suivre', en: 'Move / Track' },
    trackTitle: { ar: 'تتبع اللاعب / الحارس', fr: 'Suivi joueur / GB', en: 'Player / GK Tracking' },
    trackHint: {
      ar: 'اختر أداة «تحريك / تتبع» واضغط على أي رسم لتحديد اللاعب، ثم اضغط «تتبع تلقائي» أو اسحب الرسم عند لحظة أخرى لإضافة نقطة تتبع.',
      fr: 'Sélectionnez « Déplacer / Suivre » puis cliquez un dessin. Lancez le suivi auto ou déplacez le dessin à un autre instant.',
      en: 'Pick "Move / Track", click any drawing, then run Auto-Track or drag it at another moment to add a keyframe.',
    },
    autoTrack: { ar: 'تتبع تلقائي', fr: 'Suivi auto', en: 'Auto-Track' },
    stopTrack: { ar: 'إيقاف التتبع', fr: 'Arrêter suivi', en: 'Stop Track' },
    trackingProgress: { ar: 'جاري التتبع...', fr: 'Suivi en cours...', en: 'Tracking...' },
    addKeyframe: { ar: 'تثبيت نقطة', fr: 'Ajouter clé', en: 'Add Keyframe' },
    removeKeyframe: { ar: 'حذف النقطة', fr: 'Suppr. clé', en: 'Del Keyframe' },
    clearTrack: { ar: 'مسح التتبع', fr: 'Effacer suivi', en: 'Clear Track' },
    keyframesCount: { ar: 'نقاط تتبع', fr: 'clés', en: 'keyframes' },
    trackDuration: { ar: 'مدة التتبع (ث)', fr: 'Durée (s)', en: 'Track (s)' },
    trackDoneToast: { ar: 'تم تتبع الحركة بنجاح', fr: 'Suivi terminé', en: 'Motion tracking complete' },
    selectShapeHint: {
      ar: 'اضغط على رسم فوق اللاعب أو الحارس لتفعيله للتتبع',
      fr: 'Cliquez sur un dessin pour activer le suivi',
      en: 'Click a drawing over the player/GK to track it',
    },
    needVideoTrack: {
      ar: 'قم بتحميل فيديو أولاً لتشغيل التتبع التلقائي',
      fr: 'Chargez une vidéo pour le suivi auto',
      en: 'Upload a video first to use Auto-Track',
    },
    deleteShape: { ar: 'حذف الرسم', fr: 'Supprimer', en: 'Delete' },
    trackSavedHint: {
      ar: 'تم تحديث نقطة التتبع عند',
      fr: 'Point de suivi mis à jour à',
      en: 'Keyframe updated at',
    },
  },
  clipper: {
    openBtn: { ar: 'تقطيع الفيديو', fr: 'Découper vidéo', en: 'Video Clipper' },
    title: { ar: 'تقطيع فيديو المباراة إلى مقاطع', fr: 'Découpage de la vidéo', en: 'Match Video Clipper' },
    needVideo: {
      ar: 'يرجى رفع فيديو المباراة أولاً لتقطيعه إلى مقاطع.',
      fr: 'Chargez une vidéo de match pour la découper.',
      en: 'Upload a match video first to cut clips.',
    },
    setIn: { ar: 'تحديد البداية [', fr: 'Début [', en: 'Set In [' },
    setOut: { ar: 'تحديد النهاية ]', fr: 'Fin ]', en: 'Set Out ]' },
    inLabel: { ar: 'البداية', fr: 'Début', en: 'In' },
    outLabel: { ar: 'النهاية', fr: 'Fin', en: 'Out' },
    clipTitlePlaceholder: { ar: 'اسم المقطع (مثال: تصدي انفراد د23)', fr: 'Titre du clip (ex: Arrêt 23\')', en: 'Clip title (e.g. 1v1 Save 23\')' },
    addClip: { ar: 'إضافة المقطع', fr: 'Ajouter clip', en: 'Add Clip' },
    invalidRange: { ar: 'يجب أن تكون النهاية أكبر من البداية', fr: 'La fin doit être après le début', en: 'End time must be after start time' },
    importFromEvents: { ar: 'توليد مقاطع من الوسوم', fr: 'Créer depuis les tags', en: 'Create from Tags' },
    clipsList: { ar: 'المقاطع المحفوظة', fr: 'Clips enregistrés', en: 'Saved Clips' },
    noClips: { ar: 'لم تقم بإضافة أي مقاطع بعد. حدد البداية والنهاية ثم اضغط «إضافة المقطع».', fr: 'Aucun clip ajouté.', en: 'No clips yet. Set In & Out points and click Add Clip.' },
    preview: { ar: 'تشغيل', fr: 'Lire', en: 'Play' },
    exportOne: { ar: 'تصدير WebM', fr: 'Exporter WebM', en: 'Export WebM' },
    exportAll: { ar: 'دمج وتصدير الكل', fr: 'Fusionner & Exporter', en: 'Merge & Export All' },
    exportJson: { ar: 'قائمة التوقيتات JSON', fr: 'Timestamps JSON', en: 'Timestamps JSON' },
    clearClips: { ar: 'مسح القائمة', fr: 'Tout effacer', en: 'Clear All' },
    cancel: { ar: 'إلغاء', fr: 'Annuler', en: 'Cancel' },
    exporting: { ar: 'جاري التصدير...', fr: 'Export...', en: 'Exporting...' },
    exportedToast: { ar: 'تم تنزيل المقطع بنجاح!', fr: 'Clip téléchargé !', en: 'Clip downloaded!' },
    importedToast: { ar: 'تم توليد المقاطع من الوسوم', fr: 'Clips créés depuis les tags', en: 'Clips generated from tags' },
    defaultClipName: { ar: 'مقطع', fr: 'Clip', en: 'Clip' },
  },
  board: {
    templates: {
      penalty_box: { ar: 'منطقة الجزاء', fr: 'Surface de réparation', en: 'Penalty Box' },
      half_pitch: { ar: 'نصف ملعب', fr: 'Demi-terrain', en: 'Half Pitch' },
      full_pitch: { ar: 'ملعب كامل', fr: 'Terrain complet', en: 'Full Pitch' },
      goal_front: { ar: 'المرمى الأمامي', fr: 'Face à la cage', en: 'Front Goal' },
    },
    tokens: {
      gk: { ar: 'حارس', fr: 'GB', en: 'GK' },
      def: { ar: 'مدافع', fr: 'DEF', en: 'DEF' },
      att: { ar: 'مهاجم', fr: 'ATT', en: 'ATT' },
      ball: { ar: 'كرة', fr: 'Ballon', en: 'Ball' },
      cone: { ar: 'قمع', fr: 'Cône', en: 'Cone' },
      mannequin: { ar: 'دمية', fr: 'Mannequin', en: 'Dummy' },
    },
    modeMove: { ar: 'تحريك العناصر', fr: 'Déplacer', en: 'Move' },
    modeDraw: { ar: 'رسم الأسهم', fr: 'Dessiner', en: 'Draw' },
    saveDrill: { ar: 'حفظ التمرين', fr: 'Sauvegarder', en: 'Save Drill' },
    drillNamePrompt: { ar: 'اسم التمرين أو الرسم التكتيكي:', fr: 'Nom de l\'exercice :', en: 'Drill / sketch name:' },
    savedDrills: { ar: 'مكتبة التمارين المحفوظة', fr: 'Exercices enregistrés', en: 'Saved Drills' },
    noDrills: { ar: 'لا توجد تمارين محفوظة بعد', fr: 'Aucun exercice enregistré', en: 'No saved drills yet' },
    clearDrawings: { ar: 'مسح الخطوط', fr: 'Effacer tracés', en: 'Clear Lines' },
    resetBoard: { ar: 'إعادة ضبط', fr: 'Réinitialiser', en: 'Reset Board' },
  },
  reports: {
    title: { ar: 'تقرير أداء حارس المرمى', fr: 'Rapport de performance GB', en: 'Goalkeeper Performance Report' },
    matchDetails: { ar: 'بيانات المباراة', fr: 'Détails du match', en: 'Match Details' },
    matchTitle: { ar: 'عنوان المباراة', fr: 'Titre du match', en: 'Match Title' },
    opponent: { ar: 'الخصم', fr: 'Adversaire', en: 'Opponent' },
    competition: { ar: 'المسابقة', fr: 'Compétition', en: 'Competition' },
    date: { ar: 'التاريخ', fr: 'Date', en: 'Date' },
    coachNotes: { ar: 'ملاحظات مدرب الحراس', fr: 'Notes de l\'entraîneur GB', en: 'GK Coach Notes' },
    totalActions: { ar: 'إجمالي التدخلات', fr: 'Total actions', en: 'Total Actions' },
    saves: { ar: 'التصديات', fr: 'Arrêts', en: 'Saves' },
    goalsConceded: { ar: 'الأهداف المستقبلة', fr: 'Buts encaissés', en: 'Goals Conceded' },
    savePct: { ar: 'نسبة التصديات', fr: 'Taux d\'arrêts', en: 'Save %' },
    distPct: { ar: 'دقة التوزيع', fr: 'Précision relance', en: 'Distribution %' },
    positivePct: { ar: 'قرارات إيجابية', fr: 'Actions positives', en: 'Positive Rate' },
    heatmapTitle: { ar: 'خريطة التسديدات على المرمى', fr: 'Carte des tirs cadrés', en: 'Goal Mouth Heatmap' },
    heatmapLegend: { ar: 'تصدي (أخضر) / هدف (أحمر)', fr: 'Arrêt (vert) / But (rouge)', en: 'Save (green) / Goal (red)' },
    byCategory: { ar: 'التوزيع حسب الفئة', fr: 'Répartition par catégorie', en: 'Breakdown by Category' },
    exportCsv: { ar: 'تصدير CSV', fr: 'Exporter CSV', en: 'Export CSV' },
    exportJson: { ar: 'نسخ احتياطي JSON', fr: 'Sauvegarde JSON', en: 'Backup JSON' },
    importJson: { ar: 'استيراد JSON', fr: 'Importer JSON', en: 'Import JSON' },
    printPdf: { ar: 'طباعة / PDF', fr: 'Imprimer / PDF', en: 'Print / PDF' },
    demoData: { ar: 'تحميل بيانات تجريبية', fr: 'Charger démo', en: 'Load Demo' },
    clearAll: { ar: 'مسح الكل', fr: 'Tout effacer', en: 'Clear All' },
    viewCurrent: { ar: 'تقرير المباراة الحالية', fr: 'Rapport actuel', en: 'Current Match' },
    viewCompare: { ar: 'مقارنة الحراس والمباريات', fr: 'Comparaison GB & Matchs', en: 'GK & Match Comparison' },
    saveToArchive: { ar: 'حفظ المباراة في الأرشيف', fr: 'Archiver le match', en: 'Save to Archive' },
    archivedToast: { ar: 'تم حفظ المباراة في الأرشيف', fr: 'Match archivé', en: 'Match archived' },
    gkComparison: { ar: 'مقارنة أداء حراس المرمى (المباراة الحالية + الأرشيف)', fr: 'Comparaison des gardiens (actuel + archive)', en: 'Goalkeeper Comparison (Current + Archive)' },
    matchArchive: { ar: 'أرشيف المباريات ومقارنة التطور', fr: 'Archive & évolution des matchs', en: 'Match Archive & Trend' },
    loadMatch: { ar: 'فتح', fr: 'Charger', en: 'Load' },
    includeArchive: { ar: 'تضمين الأرشيف', fr: 'Inclure l\'archive', en: 'Include Archive' },
    noArchive: { ar: 'لا توجد مباريات محفوظة في الأرشيف بعد', fr: 'Aucun match archivé', en: 'No archived matches yet' },
  },
  highlights: {
    title: { ar: 'مقاطع الهايلايت (Reel)', fr: 'Compilation Highlights', en: 'Highlight Reel' },
    openBtn: { ar: 'تجميع / تصدير فيديو', fr: 'Compiler / Exporter', en: 'Highlight Reel' },
    playReel: { ar: 'تشغيل القائمة تلقائياً', fr: 'Lire la playlist', en: 'Auto-Play Reel' },
    stopReel: { ar: 'إيقاف التشغيل', fr: 'Arrêter', en: 'Stop Reel' },
    exportWebm: { ar: 'تصدير فيديو WebM', fr: 'Exporter vidéo WebM', en: 'Export WebM Video' },
    recording: { ar: 'جاري تسجيل الفيديو...', fr: 'Enregistrement...', en: 'Recording reel...' },
    filterAll: { ar: 'الكل', fr: 'Tout', en: 'All' },
    filterSaves: { ar: 'التصديات', fr: 'Arrêts', en: 'Saves' },
    filterGoals: { ar: 'الأهداف', fr: 'Buts', en: 'Goals' },
    filterDrawings: { ar: 'مع رسومات', fr: 'Avec dessins', en: 'With Drawings' },
    selectedCount: { ar: 'مقاطع محددة', fr: 'clips sélectionnés', en: 'clips selected' },
    postRoll: { ar: 'بعد الحدث (ث)', fr: 'Après (s)', en: 'Post-roll (s)' },
    needVideo: {
      ar: 'لتصدير فيديو WebM، يرجى تحميل فيديو المباراة أولاً. (يمكنك تجربة التشغيل التلقائي أيضاً).',
      fr: 'Chargez une vidéo de match pour exporter en WebM.',
      en: 'Load a match video to export a real WebM highlight reel.',
    },
    exportDone: { ar: 'تم تنزيل فيديو الهايلايت بنجاح!', fr: 'Vidéo exportée avec succès !', en: 'Highlight video downloaded!' },
    nowPlaying: { ar: 'يعرض الآن', fr: 'Lecture en cours', en: 'Now Playing' },
    exportPlaylistJson: { ar: 'تصدير قائمة التوقيتات', fr: 'Exporter timestamps', en: 'Export Timestamps' },
  },
  owner: {
    buttonLabel: { ar: 'عن التطبيق', fr: 'À propos', en: 'About' },
    heading: { ar: 'صاحب المشروع', fr: 'Fondateur du projet', en: 'Project Owner' },
    name: {
      ar: 'بن عبد الله الهواري',
      fr: 'Benabdallah Lahouari',
      en: 'Benabdallah Lahouari',
    },
    nameAlt: {
      ar: 'Benabdallah Lahouari',
      fr: 'بن عبد الله الهواري',
      en: 'بن عبد الله الهواري',
    },
    role: {
      ar: 'المربي الرياضي ومدرب حراس المرمى ومحلل الأداء',
      fr: 'Éducateur sportif, Entraîneur des gardiens & Analyste de performance',
      en: 'Sports Educator, Goalkeeper Coach & Performance Analyst',
    },
    bio: {
      ar: 'منصة متخصصة لدعم مدربي حراس المرمى ومحللي الأداء في التحليل المباشر، الرسم التكتيكي، متابعة تطور الحراس، وإعداد التقارير الاحترافية.',
      fr: 'Plateforme dédiée aux entraîneurs de gardiens et analystes pour le tagging live, le dessin tactique, le suivi et les rapports professionnels.',
      en: 'Dedicated platform for goalkeeper coaches and analysts for live tagging, telestration, player tracking, and professional reporting.',
    },
    footerCredit: {
      ar: 'صاحب المشروع',
      fr: 'Projet par',
      en: 'Project by',
    },
    preparedBy: {
      ar: 'إعداد وتحليل',
      fr: 'Préparé et analysé par',
      en: 'Prepared & analyzed by',
    },
    whatsappLabel: {
      ar: 'تواصل عبر واتساب',
      fr: 'Contacter via WhatsApp',
      en: 'Contact on WhatsApp',
    },
    whatsappDisplay: '+213 662 75 20 87',
    whatsappUrl: 'https://wa.me/213662752087',
    close: { ar: 'إغلاق', fr: 'Fermer', en: 'Close' },
    version: 'v2.0.0',
  },
  lab: {
    penalties: { ar: 'بنك ركلات الجزاء', fr: 'Banque Penalties', en: 'Penalty Bank' },
    distribution: { ar: 'خريطة التوزيع', fr: 'Carte de relance', en: 'Distribution Map' },
    training: { ar: 'مخطط الحصص التدريبية', fr: 'Planification séances', en: 'Training Planner' },
  },
  sync: {
    kickoffSync: { ar: 'مزامنة صفارة البداية', fr: 'Sync coup d\'envoi', en: 'Kick-off Sync' },
    offsetLabel: { ar: 'فارق الفيديو (ث)', fr: 'Décalage (s)', en: 'Offset (s)' },
    shortcutsHint: {
      ar: 'اختصارات: Space تشغيل/إيقاف • ←/→ تقديم/تأخير • 1–6 وسم سريع',
      fr: 'Raccourcis : Espace Lecture/Pause • ←/→ Avancer/Reculer • 1–6 Tag rapide',
      en: 'Shortcuts: Space Play/Pause • ←/→ Step • 1–6 Quick Tag',
    },
    syncedToast: { ar: 'تمت مزامنة الفيديو مع صفارة البداية', fr: 'Vidéo synchronisée', en: 'Video synced to kick-off' },
  },
} as const;

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
