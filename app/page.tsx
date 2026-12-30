'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

interface LangToken {
  lang: string;
  text: string;
  dir: CanvasDirection;
  font: string;
}

interface TokenAtlas {
  texture: THREE.CanvasTexture;
  rects: [number, number, number, number][];
  aspects: number[];
}

interface ParticleStore {
  closedPos: number[];
  openPos: number[];
  closedTan: number[];
  openTan: number[];
  closedBit: number[];
  openBit: number[];
  closedNorm: number[];
  openNorm: number[];
  pivot: number[];
  scatterPos: number[];
  heartPos: number[];
  uvRect: number[];
  color: number[];
  size: number[];
  aspect: number[];
  curv: number[];
  meta: number[];
  extras: number[];
}

interface PushEntryOpts {
  tokIdx: number;
  closedPos: THREE.Vector3;
  openPos: THREE.Vector3;
  closedTan: THREE.Vector3;
  openTan: THREE.Vector3;
  closedBit: THREE.Vector3;
  openBit: THREE.Vector3;
  closedNorm: THREE.Vector3;
  openNorm: THREE.Vector3;
  pivot: THREE.Vector3;
  scatterPos: THREE.Vector3;
  color: THREE.Color;
  size: number;
  curv: number;
  openDelay: number;
  ao: number;
  kind: number;
  phase: number;
  layerT: number;
  sparkSeed: number;
  windWeight: number;
  burstSpeed: number;
}

interface InstancedPass {
  mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  mat: THREE.ShaderMaterial;
  count: number;
}

/* =====================================================================
   EDITABLE CONFIG — Customize names, messages, music, and colors here
   ===================================================================== */
const CONFIG = {
  partnerName: 'My Dearest',
  yourName: 'Yours Always',
  proposalText: 'Every petal holds a word for you. Will you be mine, forever?',
  finalMessage: 'You just made my whole universe bloom.',
  musicUrl: '', // Optional: URL to an .mp3/.ogg/.m4a file. Leave "" for built-in ambient harp pad.
  colors: {
    backgroundTop: '#14040c',
    backgroundBottom: '#030103',
    petalWine: '#380310', // Deep velvet shadow inside folds
    petalRuby: '#bd0e36', // Classic Cartier red body
    petalBright: '#e8265c', // Sunlit upper petal curve
    petalLip: '#f285a8', // Soft warm rose-pink curled rim
    stemDark: '#123821',
    stemLight: '#54be74',
    sepal: '#2d7c46',
    thorn: '#873139',
    heartGlow: '#d9164c',
    stardust: '#dca6ba',
    accent: '#f06292',
  },
};

/* =====================================================================
   117 DISTINCT LANGUAGES — "I LOVE YOU" (Joined & RTL Scripts Intact)
   ===================================================================== */
const TOKENS: LangToken[] = [
  // Romance / Germanic / Celtic / Nordic / Baltic (28)
  { lang: 'English', text: 'I love you', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'French', text: "Je t'aime", dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Spanish', text: 'Te amo', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Portuguese', text: 'Eu te amo', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Italian', text: 'Ti amo', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'German', text: 'Ich liebe dich', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Dutch', text: 'Ik hou van jou', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Swedish', text: 'Jag älskar dig', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Norwegian', text: 'Jeg elsker deg', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Danish', text: 'Jeg elsker dig', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Icelandic', text: 'Ég elska þig', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Faroese', text: 'Eg elski teg', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Finnish', text: 'Minä rakastan sinua', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Estonian', text: 'Ma armastan sind', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Latvian', text: 'Es tevi mīlu', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Lithuanian', text: 'Aš tave myliu', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Irish', text: 'Is breá liom tú', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Scottish Gaelic', text: 'Tha gaol agam ort', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Welsh', text: "Rwy'n dy garu di", dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Breton', text: 'Da garout a ran', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Basque', text: 'Maite zaitut', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Catalan', text: "T'estimo", dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Galician', text: 'Quérote', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Romanian', text: 'Te iubesc', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Maltese', text: 'Inħobbok', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Luxembourgish', text: 'Ech hunn dech gär', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Frisian', text: 'Ik hâld fan dy', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Corsican', text: 'Ti tengu caru', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  // Occitan / Friulian / Latin / Scots / Slavic / Balkan / Greek (17)
  { lang: 'Occitan', text: "T'aimi", dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Friulian', text: 'Ti vuei ben', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Latin', text: 'Ego te amo', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Scots', text: 'A luve ye', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Russian', text: 'Я тебя люблю', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Ukrainian', text: 'Я тебе кохаю', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Belarusian', text: 'Я цябе кахаю', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Polish', text: 'Kocham cię', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Czech', text: 'Miluji tě', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Slovak', text: 'Ľúbim ťa', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Slovenian', text: 'Ljubim te', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Croatian', text: 'Volim te', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Serbian', text: 'Волим те', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Bulgarian', text: 'Обичам те', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Macedonian', text: 'Те сакам', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Hungarian', text: 'Szeretlek', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Greek', text: "Σ' αγαπώ", dir: 'ltr', font: "'Noto Sans', sans-serif" },
  // Turkic / Caucasus / Middle East / Central Asia (19)
  { lang: 'Albanian', text: 'Të dua', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Turkish', text: 'Seni seviyorum', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Azerbaijani', text: 'Mən səni sevirəm', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Georgian', text: 'მიყვარხარ', dir: 'ltr', font: "'Noto Sans Georgian', sans-serif" },
  { lang: 'Armenian', text: 'Ես քեզ սիրում եմ', dir: 'ltr', font: "'Noto Sans Armenian', sans-serif" },
  { lang: 'Arabic', text: 'أحبك', dir: 'rtl', font: "'Noto Sans Arabic', sans-serif" },
  { lang: 'Hebrew', text: 'אני אוהב אותך', dir: 'rtl', font: "'Noto Sans Hebrew', sans-serif" },
  { lang: 'Persian', text: 'دوستت دارم', dir: 'rtl', font: "'Noto Sans Arabic', sans-serif" },
  { lang: 'Kurdish Sorani', text: 'خۆشم دەوێیت', dir: 'rtl', font: "'Noto Sans Arabic', sans-serif" },
  { lang: 'Kurdish Kurmanji', text: 'Ez ji te hez dikim', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Pashto', text: 'زه تا سره مینه لرم', dir: 'rtl', font: "'Noto Sans Arabic', sans-serif" },
  { lang: 'Kazakh', text: 'Мен сені жақсы көремін', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Uzbek', text: 'Men seni sevaman', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Kyrgyz', text: 'Мен сени сүйөм', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Turkmen', text: 'Men seni söýýärin', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Tajik', text: 'Ман туро дӯст медорам', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Tatar', text: 'Мин сине яратам', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Mongolian', text: 'Би чамд хайртай', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Uyghur', text: 'مەن سىزنى ياخشى كۆرىمەن', dir: 'rtl', font: "'Noto Sans Arabic', sans-serif" },
  // South Asia (16)
  { lang: 'Hindi', text: 'मुझे तुमसे प्यार है', dir: 'ltr', font: "'Noto Sans Devanagari', sans-serif" },
  { lang: 'Bengali', text: 'আমি তোমায় ভালোবাসি', dir: 'ltr', font: "'Noto Sans Bengali', sans-serif" },
  { lang: 'Urdu', text: 'میں تم سے محبت کرتا ہوں', dir: 'rtl', font: "'Noto Sans Arabic', sans-serif" },
  { lang: 'Punjabi', text: 'ਮੈਂ ਤੁਹਾਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ', dir: 'ltr', font: "'Noto Sans Gurmukhi', sans-serif" },
  { lang: 'Gujarati', text: 'હું તને પ્રેਮ કરું છું', dir: 'ltr', font: "'Noto Sans Gujarati', sans-serif" },
  { lang: 'Marathi', text: 'मी तुझ्यावर प्रेम करतो', dir: 'ltr', font: "'Noto Sans Devanagari', sans-serif" },
  { lang: 'Nepali', text: 'म तिमीलाई माया गर्छु', dir: 'ltr', font: "'Noto Sans Devanagari', sans-serif" },
  { lang: 'Odia', text: 'ମୁଁ ତୁମକୁ ଭଲପାଏ', dir: 'ltr', font: "'Noto Sans Oriya', sans-serif" },
  { lang: 'Assamese', text: 'মই তোমাক ভাল পাওঁ', dir: 'ltr', font: "'Noto Sans Bengali', sans-serif" },
  { lang: 'Tamil', text: 'நான் உன்னை காதலிக்கிறேன்', dir: 'ltr', font: "'Noto Sans Tamil', sans-serif" },
  { lang: 'Telugu', text: 'నేను నిన్ను ప్రేమిస్తున్నాను', dir: 'ltr', font: "'Noto Sans Telugu', sans-serif" },
  { lang: 'Kannada', text: 'ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ', dir: 'ltr', font: "'Noto Sans Kannada', sans-serif" },
  { lang: 'Malayalam', text: 'ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു', dir: 'ltr', font: "'Noto Sans Malayalam', sans-serif" },
  { lang: 'Sinhala', text: 'මම ඔයාට ආදරෙයි', dir: 'ltr', font: "'Noto Sans Sinhala', sans-serif" },
  { lang: 'Sindhi', text: 'مان توسان پيار ڪريان ٿو', dir: 'rtl', font: "'Noto Sans Arabic', sans-serif" },
  { lang: 'Sanskrit', text: 'अहं त्वां स्नेहामि', dir: 'ltr', font: "'Noto Sans Devanagari', sans-serif" },
  // East Asia (7)
  { lang: 'Japanese', text: '愛してる', dir: 'ltr', font: "'Noto Sans JP', sans-serif" },
  { lang: 'Korean', text: '사랑해', dir: 'ltr', font: "'Noto Sans KR', sans-serif" },
  { lang: 'Chinese Simplified', text: '我爱你', dir: 'ltr', font: "'Noto Sans SC', sans-serif" },
  { lang: 'Chinese Traditional', text: '我愛你', dir: 'ltr', font: "'Noto Sans TC', sans-serif" },
  { lang: 'Cantonese', text: '我鍾意你', dir: 'ltr', font: "'Noto Sans TC', sans-serif" },
  { lang: 'Hokkien', text: '我愛汝', dir: 'ltr', font: "'Noto Sans TC', sans-serif" },
  { lang: 'Shanghainese', text: '吾爱侬', dir: 'ltr', font: "'Noto Sans SC', sans-serif" },
  // Southeast Asia & Pacific (18)
  { lang: 'Thai', text: 'ฉันรักคุณ', dir: 'ltr', font: "'Noto Sans Thai', sans-serif" },
  { lang: 'Lao', text: 'ຂ້ອຍຮັກເຈົ້າ', dir: 'ltr', font: "'Noto Sans Lao', sans-serif" },
  { lang: 'Khmer', text: 'ខ្ញុំស្រលាញ់អ្នក', dir: 'ltr', font: "'Noto Sans Khmer', sans-serif" },
  { lang: 'Burmese', text: 'မင်းကိုချစ်တယ်', dir: 'ltr', font: "'Noto Sans Myanmar', sans-serif" },
  { lang: 'Vietnamese', text: 'Anh yêu em', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Indonesian', text: 'Aku cinta kamu', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Malay', text: 'Saya cinta padamu', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Javanese', text: 'Aku tresna sliramu', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Sundanese', text: 'Abdi bogoh ka anjeun', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Tagalog', text: 'Mahal kita', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Cebuano', text: 'Gihigugma ko ikaw', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Ilocano', text: 'Ay-ayaten ka', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Hiligaynon', text: 'Palangga ta ka', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Hawaiian', text: "Aloha au iā 'oe", dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Maori', text: 'Aroha ahau ki a koe', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Samoan', text: 'Ou te alofa ia te oe', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Tongan', text: "'Oku ou 'ofa atu", dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Fijian', text: 'Au lomani iko', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  // Africa & Constructed (12)
  { lang: 'Malagasy', text: 'Tiako ianao', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Swahili', text: 'Nakupenda', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Amharic', text: 'እወድሻለሁ', dir: 'ltr', font: "'Noto Sans Ethiopic', sans-serif" },
  { lang: 'Somali', text: 'Waan ku jeclahay', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Yoruba', text: 'Mo nifẹ rẹ', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Igbo', text: "A hụrụ m gị n'anya", dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Hausa', text: 'Ina son ki', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Zulu', text: 'Ngiyakuthanda', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Xhosa', text: 'Ndiyakuthanda', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Shona', text: 'Ndinokuda', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Afrikaans', text: 'Ek het jou lief', dir: 'ltr', font: "'Noto Sans', sans-serif" },
  { lang: 'Esperanto', text: 'Mi amas vin', dir: 'ltr', font: "'Noto Sans', sans-serif" },
];

export default function HomePage() {
  const initializedRef = useRef(false);

  useEffect(() => {
    // Prevent double setup in React Strict Mode
    if (initializedRef.current) return;
    initializedRef.current = true;

    let disposed = false;

    /* =====================================================================
       DOM & ENVIRONMENT SETUP
       ===================================================================== */
    const canvas = document.getElementById('stage') as HTMLCanvasElement;
    const startOverlay = document.getElementById('startOverlay') as HTMLElement;
    const startBtn = document.getElementById('startBtn') as HTMLButtonElement;
    const startNote = document.getElementById('startNote') as HTMLElement;
    const startSub = document.getElementById('startSub') as HTMLElement;
    const hudControls = document.getElementById('hudControls') as HTMLElement;
    const replayBtn = document.getElementById('replayBtn') as HTMLButtonElement;
    const muteBtn = document.getElementById('muteBtn') as HTMLButtonElement;
    const muteIconOn = document.getElementById('muteIconOn') as unknown as SVGElement;
    const muteIconOff = document.getElementById('muteIconOff') as unknown as SVGElement;
    const muteLabel = document.getElementById('muteLabel') as HTMLElement;
    const orbitHint = document.getElementById('orbitHint') as HTMLElement;
    const proposalPanel = document.getElementById('proposalPanel') as HTMLElement;
    const partnerNameEl = document.getElementById('partnerNameEl') as HTMLElement;
    const proposalTextEl = document.getElementById('proposalTextEl') as HTMLElement;
    const yesBtn = document.getElementById('yesBtn') as HTMLButtonElement;
    const ofCourseBtn = document.getElementById('ofCourseBtn') as HTMLButtonElement;
    const finalPanel = document.getElementById('finalPanel') as HTMLElement;
    const finalMessageEl = document.getElementById('finalMessageEl') as HTMLElement;
    const finalSignatureEl = document.getElementById('finalSignatureEl') as HTMLElement;
    const webglFallback = document.getElementById('webglFallback') as HTMLElement;

    document.documentElement.style.setProperty('--bg-top', CONFIG.colors.backgroundTop);
    document.documentElement.style.setProperty('--bg-bottom', CONFIG.colors.backgroundBottom);
    document.documentElement.style.setProperty('--accent', CONFIG.colors.accent);
    partnerNameEl.textContent = CONFIG.partnerName;
    proposalTextEl.textContent = CONFIG.proposalText;
    finalMessageEl.textContent = CONFIG.finalMessage;
    finalSignatureEl.textContent = CONFIG.yourName ? `— ${CONFIG.yourName}` : '';
    startSub.textContent = `For ${CONFIG.partnerName} — 22,000 “I love you”s in 117 languages, woven into a single rose.`;
    (document.getElementById('fallbackPartner') as HTMLElement).textContent = CONFIG.partnerName;
    (document.getElementById('fallbackProposal') as HTMLElement).textContent = CONFIG.proposalText;
    (document.getElementById('fallbackSignature') as HTMLElement).textContent = CONFIG.yourName ? `— ${CONFIG.yourName}` : '';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    const isMobile =
      isCoarsePointer ||
      Math.min(window.innerWidth, window.innerHeight) < 768 ||
      /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const isWeakDevice = (() => {
      const nav = navigator as Navigator & { deviceMemory?: number };
      const cores = navigator.hardwareConcurrency || 8;
      // Only treat truly low-memory / dual-core devices as weak; modern phones get full quality
      return (nav.deviceMemory !== undefined && nav.deviceMemory <= 3) || cores <= 2;
    })();

    // Exact 22,000 "I love you" instances across 117 languages (20,400 sculptural rose + 1,600 atmospheric)
    const BUDGET = {
      petals: 38,
      petalTarget: 15800,
      coreCount: 550,
      receptacleCount: 600,
      sepalCount: 850,
      stemCount: 1150,
      leafTarget: 1250,
      thornCount: 200,
      ambientCount: 1600,
      maxPixelRatio: isWeakDevice ? 1.35 : isMobile ? 1.75 : 2.0,
      bloomScale: isWeakDevice ? 0.4 : isMobile ? 0.55 : 0.75,
      atlasMax: isWeakDevice ? 2048 : 4096,
      maxAnisotropy: isWeakDevice ? 2 : 4,
    };

    /* =====================================================================
       WEBGL CHECK
       ===================================================================== */
    function isWebGLAvailable(): boolean {
      try {
        const test = document.createElement('canvas');
        return (
          Boolean(window.WebGL2RenderingContext && test.getContext('webgl2')) ||
          Boolean(
            window.WebGLRenderingContext &&
              (test.getContext('webgl') || test.getContext('experimental-webgl'))
          )
        );
      } catch {
        return false;
      }
    }

    if (!isWebGLAvailable()) {
      startOverlay.classList.add('hidden');
      canvas.style.display = 'none';
      webglFallback.classList.add('visible');
      return;
    }

    async function waitForMultilingualFonts(): Promise<void> {
      if (!document.fonts || !document.fonts.load) return;
      // Group phrases by font family so each Unicode-range woff2 subset downloads cleanly
      const byFont = new Map<string, string[]>();
      TOKENS.forEach((tok) => {
        const list = byFont.get(tok.font) || [];
        list.push(tok.text);
        byFont.set(tok.font, list);
      });
      const sampleLoads: Promise<unknown>[] = [
        document.fonts.load("500 48px 'Cormorant Garamond'", CONFIG.partnerName),
      ];
      byFont.forEach((texts, font) => {
        sampleLoads.push(document.fonts.load(`600 42px ${font}`, texts.join(' ')));
      });
      await Promise.race([
        Promise.allSettled(sampleLoads).then(() => document.fonts.ready),
        new Promise((resolve) => setTimeout(resolve, 4800)),
      ]);
    }

    /* =====================================================================
       HIGH-RES PACKED TEXTURE ATLAS (All 117 Phrases, Zero Shaping Breaks)
       ===================================================================== */
    function buildTokenAtlas(tokens: LangToken[], maxTexSize: number): TokenAtlas {
      // Cap mobile atlas at 2048 (4× less VRAM & faster upload) while staying crisp on phone screens
      const capped = Math.min(maxTexSize, BUDGET.atlasMax);
      const atlasSize = capped >= 4096 ? 4096 : capped >= 2048 ? 2048 : 1024;
      const scale = atlasSize / 2048;
      const fontSize = Math.round(40 * scale);
      const pad = Math.round(12 * scale);
      const rowHeight = Math.round(70 * scale);

      const canvasEl = document.createElement('canvas');
      canvasEl.width = atlasSize;
      canvasEl.height = atlasSize;
      const ctx = canvasEl.getContext('2d', { alpha: true })!;

      ctx.clearRect(0, 0, atlasSize, atlasSize);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';

      const rects: [number, number, number, number][] = [];
      const aspects: number[] = [];
      let cursorX = pad;
      let cursorY = pad;

      for (let i = 0; i < tokens.length; i++) {
        const tok = tokens[i];
        ctx.font = `600 ${fontSize}px ${tok.font}`;
        ctx.direction = tok.dir;

        const metrics = ctx.measureText(tok.text);
        const textW = Math.max(
          Math.ceil(metrics.width),
          Math.ceil((metrics.actualBoundingBoxLeft || 0) + (metrics.actualBoundingBoxRight || 0))
        );
        const cellW = Math.min(
          atlasSize - pad * 2,
          Math.max(Math.round(rowHeight * 0.9), textW + pad * 2)
        );

        if (cursorX + cellW + pad > atlasSize) {
          cursorX = pad;
          cursorY += rowHeight + pad;
        }
        if (cursorY + rowHeight + pad > atlasSize) {
          rects.push(rects[i % Math.max(1, rects.length)] || [0, 0, 0.1, 0.1]);
          aspects.push(aspects[i % Math.max(1, aspects.length)] || 2.0);
          continue;
        }

        const cx = cursorX + cellW * 0.5;
        const cy = cursorY + rowHeight * 0.5;

        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(1, 1.3 * scale);
        ctx.strokeStyle = 'rgba(255,255,255,0.88)';
        ctx.strokeText(tok.text, cx, cy);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(tok.text, cx, cy);
        ctx.restore();

        const inset = Math.round(3 * scale);
        const u0 = (cursorX + inset) / atlasSize;
        const uSize = (cellW - inset * 2) / atlasSize;
        const vTop = (cursorY + inset) / atlasSize;
        const vSize = (rowHeight - inset * 2) / atlasSize;
        const v0 = 1.0 - (vTop + vSize);

        rects.push([u0, v0, uSize, vSize]);
        aspects.push((cellW - inset * 2) / (rowHeight - inset * 2));
        cursorX += cellW + pad;
      }

      const texture = new THREE.CanvasTexture(canvasEl);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.flipY = true;
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.needsUpdate = true;
      return { texture, rects, aspects };
    }

    /* =====================================================================
       MATH & RANDOM HELPERS
       ===================================================================== */
    function mulberry32(seed: number): () => number {
      let a = seed >>> 0;
      return function () {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

    function clamp01(x: number): number {
      return x < 0 ? 0 : x > 1 ? 1 : x;
    }

    function lerp(a: number, b: number, t: number): number {
      return a + (b - a) * t;
    }

    function smootherstep(e0: number, e1: number, x: number): number {
      const t = clamp01((x - e0) / (e1 - e0));
      return t * t * t * (t * (t * 6 - 15) + 10);
    }

    /* =====================================================================
       AUDIO ENGINE (Optional musicUrl OR Built-in Romantic Ambient Synth)
       ===================================================================== */
    class AmbientAudioEngine {
      url: string;
      ctx: AudioContext | null = null;
      masterGain: GainNode | null = null;
      compressor: DynamicsCompressorNode | null = null;
      muted = false;
      started = false;
      loopStarted = false;
      firstBarPlayed = false;
      el: HTMLAudioElement | null = null;
      chordTimer: number | null = null;
      chordStep = 0;
      nextBarTime = 0;
      reverb: ConvolverNode | null = null;
      filter: BiquadFilterNode | null = null;
      private boundResume: (() => void) | null = null;
      private boundStateChange: (() => void) | null = null;

      constructor(url: string) {
        this.url = (url || '').trim();
      }

      private setPlaybackAudioSession(): void {
        try {
          const nav = navigator as Navigator & { audioSession?: { type: string } };
          if (nav.audioSession) nav.audioSession.type = 'playback';
        } catch {
          // Unsupported browser
        }
      }

      private playSilentUnlockBuffer(ctx: AudioContext): void {
        try {
          const buf = ctx.createBuffer(1, 1, 22050);
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.connect(ctx.destination);
          src.onended = () => src.disconnect();
          src.start(0);
        } catch {
          // Ignore if blocked
        }
      }

      private initContext(): AudioContext | null {
        if (this.ctx && this.ctx.state !== 'closed') return this.ctx;
        try {
          const win = window as Window & { webkitAudioContext?: typeof AudioContext };
          const AudioCtx = window.AudioContext || win.webkitAudioContext;
          if (!AudioCtx) return null;
          // On mobile, request a larger playback buffer so WebGL frames never starve the audio thread
          this.ctx = isMobile
            ? new AudioCtx({ latencyHint: 'playback' })
            : new AudioCtx();

          this.compressor = this.ctx.createDynamicsCompressor();
          this.compressor.threshold.value = -12;
          this.compressor.knee.value = 20;
          this.compressor.ratio.value = 3.5;
          this.compressor.attack.value = 0.015;
          this.compressor.release.value = 0.22;
          this.compressor.connect(this.ctx.destination);

          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = this.muted ? 0 : 0.0001;
          this.masterGain.connect(this.compressor);

          this.filter = this.ctx.createBiquadFilter();
          this.filter.type = 'lowpass';
          this.filter.frequency.value = 1950;
          this.filter.Q.value = 0.6;

          const dry = this.ctx.createGain();
          dry.gain.value = isMobile ? 0.9 : 0.58;
          this.filter.connect(dry);
          dry.connect(this.masterGain);

          if (isMobile) {
            // Subtle short studio warmth only (under echo threshold — zero distinct repeat/double play!)
            const dL = this.ctx.createDelay(0.5);
            const dR = this.ctx.createDelay(0.5);
            dL.delayTime.value = 0.048;
            dR.delayTime.value = 0.076;
            const fbL = this.ctx.createGain();
            const fbR = this.ctx.createGain();
            fbL.gain.value = 0.1;
            fbR.gain.value = 0.1;
            const damp = this.ctx.createBiquadFilter();
            damp.type = 'lowpass';
            damp.frequency.value = 1100;
            const wet = this.ctx.createGain();
            wet.gain.value = 0.14;

            this.filter.connect(damp);
            damp.connect(dL);
            damp.connect(dR);
            dL.connect(fbL);
            fbL.connect(dL);
            dR.connect(fbR);
            fbR.connect(dR);
            dL.connect(wet);
            dR.connect(wet);
            wet.connect(this.masterGain);
          } else {
            this.reverb = this.createReverb(this.ctx, 3.4, 2.3);
            const wet = this.ctx.createGain();
            wet.gain.value = 0.6;
            this.filter.connect(this.reverb);
            this.reverb.connect(wet);
            wet.connect(this.masterGain);
          }

          this.boundStateChange = () => {
            if (!this.ctx || this.ctx.state !== 'running') return;
            if (this.masterGain && !this.muted) {
              const now = this.ctx.currentTime;
              this.masterGain.gain.cancelScheduledValues(now);
              this.masterGain.gain.setTargetAtTime(0.72, now, 0.12);
            }
            if (this.loopStarted && !this.firstBarPlayed) {
              this.nextBarTime = this.ctx.currentTime + 0.05;
              this.scheduleAhead();
            }
          };
          this.ctx.addEventListener('statechange', this.boundStateChange);

          this.boundResume = () => {
            if (!this.started || document.visibilityState === 'hidden') return;
            this.ensureRunning();
          };
          document.addEventListener('visibilitychange', this.boundResume);
          window.addEventListener('touchstart', this.boundResume, { passive: true });
          window.addEventListener('pointerdown', this.boundResume, { passive: true });

          return this.ctx;
        } catch {
          this.ctx = null;
          return null;
        }
      }

      ensureRunning(): void {
        if (this.el && !this.muted && this.el.paused) {
          this.el.play().catch(() => {});
        }
        const ctx = this.ctx;
        if (!ctx || ctx.state === 'closed') return;
        const st = ctx.state as string;
        if (st === 'suspended' || st === 'interrupted') {
          this.setPlaybackAudioSession();
          this.playSilentUnlockBuffer(ctx);
          ctx.resume().catch(() => {});
        }
      }

      createReverb(ctx: AudioContext, duration = 2.8, decay = 2.4): ConvolverNode {
        const len = Math.floor(ctx.sampleRate * duration);
        const buf = ctx.createBuffer(2, len, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const data = buf.getChannelData(ch);
          for (let i = 0; i < len; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
          }
        }
        const conv = ctx.createConvolver();
        conv.buffer = buf;
        return conv;
      }

      unlock(): Promise<void> {
        // Keep AudioContext creation, silent buffer, and resume() synchronous inside the user tap!
        this.setPlaybackAudioSession();

        if (this.started) {
          this.ensureRunning();
          return Promise.resolve();
        }
        this.started = true;

        const ctx = this.initContext();
        let resumePromise: Promise<void> = Promise.resolve();
        if (ctx) {
          this.playSilentUnlockBuffer(ctx);
          const st = ctx.state as string;
          if (st === 'suspended' || st === 'interrupted') {
            resumePromise = ctx.resume().catch(() => {});
          }
          if (this.masterGain) {
            const now = ctx.currentTime;
            this.masterGain.gain.cancelScheduledValues(now);
            this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.0001, now);
            this.masterGain.gain.linearRampToValueAtTime(this.muted ? 0 : 0.72, now + 0.65);
          }
        }

        if (this.url) {
          const el = new Audio(this.url);
          el.loop = true;
          el.preload = 'auto';
          el.setAttribute('playsinline', '');
          el.volume = this.muted ? 0 : 1.0;
          el.muted = this.muted;
          this.el = el;
          return el.play().catch(() => {
            this.el = null;
            if (ctx) this.startSynthLoop();
          });
        }

        if (ctx) {
          this.startSynthLoop();
        }
        return resumePromise;
      }

      playPadNote(freq: number, startTime: number, dur: number, peak = 0.028): void {
        if (!this.ctx || !this.filter) return;
        const ctx = this.ctx;
        const t0 = Math.max(startTime, ctx.currentTime + 0.02);
        // Single pure warm pad voice per note on mobile cuts polyphony load in half with smoother blend
        const detunes = isMobile ? [0] : [-5, 5];
        const voicePeak = isMobile ? peak * 1.45 : peak;
        detunes.forEach((cents) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = isMobile ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, t0);
          if (cents !== 0) osc.detune.setValueAtTime(cents, t0);
          gain.gain.setValueAtTime(0.0001, t0);
          gain.gain.linearRampToValueAtTime(voicePeak, t0 + Math.min(1.1, dur * 0.28));
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
          gain.gain.linearRampToValueAtTime(0.0, t0 + dur + 0.05);
          osc.connect(gain);
          gain.connect(this.filter!);
          osc.onended = () => {
            osc.disconnect();
            gain.disconnect();
          };
          osc.start(t0);
          osc.stop(t0 + dur + 0.08);
        });
      }

      playPianoNote(freq: number, startTime: number, dur: number, peak = 0.048): void {
        if (!this.ctx || !this.filter) return;
        const ctx = this.ctx;
        const t0 = Math.max(startTime, ctx.currentTime + 0.015);
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const g1 = ctx.createGain();
        const g2 = ctx.createGain();
        osc1.type = 'sine';
        osc2.type = 'triangle';
        osc1.frequency.setValueAtTime(freq, t0);
        osc2.frequency.setValueAtTime(freq * 2, t0);

        g1.gain.setValueAtTime(0.0001, t0);
        g1.gain.linearRampToValueAtTime(peak, t0 + 0.028);
        g1.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

        g2.gain.setValueAtTime(0.0001, t0);
        g2.gain.linearRampToValueAtTime(peak * 0.18, t0 + 0.018);
        g2.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.55);

        osc1.connect(g1);
        osc2.connect(g2);
        g1.connect(this.filter);
        g2.connect(this.filter);
        osc1.onended = () => {
          osc1.disconnect();
          g1.disconnect();
        };
        osc2.onended = () => {
          osc2.disconnect();
          g2.disconnect();
        };
        osc1.start(t0);
        osc2.start(t0);
        osc1.stop(t0 + dur + 0.06);
        osc2.stop(t0 + dur + 0.06);
      }

      playMusicBoxNote(freq: number, startTime: number, dur: number, peak = 0.032): void {
        if (!this.ctx || !this.filter) return;
        const ctx = this.ctx;
        const t0 = Math.max(startTime, ctx.currentTime + 0.015);
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const g = ctx.createGain();
        const go = ctx.createGain();
        osc.type = 'sine';
        overtone.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        overtone.frequency.setValueAtTime(freq * 3, t0);

        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(peak, t0 + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

        go.gain.setValueAtTime(0.0001, t0);
        go.gain.linearRampToValueAtTime(peak * 0.16, t0 + 0.008);
        go.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.25);

        osc.connect(g);
        overtone.connect(go);
        g.connect(this.filter);
        go.connect(this.filter);
        osc.onended = () => {
          osc.disconnect();
          g.disconnect();
        };
        overtone.onended = () => {
          overtone.disconnect();
          go.disconnect();
        };
        osc.start(t0);
        overtone.start(t0);
        osc.stop(t0 + dur + 0.05);
        overtone.stop(t0 + dur + 0.05);
      }

      private readonly bars: { pad: number[]; arp: number[]; mel: [number, number][] }[] = [
        { pad: [146.83, 220.0, 277.18], arp: [146.83, 220.0, 293.66, 369.99, 329.63, 293.66], mel: [[0.0, 587.33], [1.4, 554.37], [2.4, 493.88], [3.2, 554.37]] },
        { pad: [138.59, 220.0, 329.63], arp: [138.59, 220.0, 277.18, 329.63, 440.0, 329.63], mel: [[0.0, 554.37], [1.6, 440.0], [2.8, 493.88]] },
        { pad: [123.47, 185.0, 246.94], arp: [123.47, 185.0, 246.94, 293.66, 369.99, 293.66], mel: [[0.0, 493.88], [1.2, 587.33], [2.2, 659.25], [3.2, 587.33]] },
        { pad: [98.0, 146.83, 246.94], arp: [196.0, 246.94, 293.66, 369.99, 440.0, 369.99], mel: [[0.0, 554.37], [1.5, 493.88], [2.6, 440.0]] },
        { pad: [164.81, 246.94, 293.66], arp: [164.81, 246.94, 329.63, 392.0, 440.0, 392.0], mel: [[0.0, 493.88], [1.4, 587.33], [2.6, 659.25]] },
        { pad: [185.0, 220.0, 293.66], arp: [185.0, 220.0, 293.66, 369.99, 440.0, 369.99], mel: [[0.0, 739.99], [1.6, 659.25], [2.8, 587.33]] },
        { pad: [196.0, 246.94, 293.66], arp: [196.0, 246.94, 329.63, 369.99, 493.88, 369.99], mel: [[0.0, 659.25], [1.3, 587.33], [2.5, 493.88]] },
        { pad: [110.0, 220.0, 293.66], arp: [110.0, 196.0, 246.94, 329.63, 369.99, 329.63], mel: [[0.0, 554.37], [1.6, 587.33], [2.8, 659.25]] },
      ];

      private scheduleBarAt(startTime: number): void {
        const barSec = 4.2;
        const bar = this.bars[this.chordStep % this.bars.length];
        this.chordStep++;
        bar.pad.forEach((f) => this.playPadNote(f, startTime, barSec + 1.1, 0.019));
        bar.arp.forEach((f, idx) => {
          this.playPianoNote(f, startTime + idx * (barSec / 6), 2.7, idx === 0 ? 0.046 : 0.034);
        });
        bar.mel.forEach(([off, f], idx) => {
          this.playMusicBoxNote(f, startTime + off, 2.8, idx === 0 ? 0.032 : 0.026);
        });
      }

      private scheduleAhead(): void {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        // Catch up cleanly after tab sleep/background without stacking bars
        if (this.nextBarTime < now - 0.5) this.nextBarTime = now + 0.05;
        while (this.nextBarTime < now + 0.85) {
          this.firstBarPlayed = true;
          this.scheduleBarAt(this.nextBarTime);
          this.nextBarTime += 4.2;
        }
      }

      startSynthLoop(): void {
        if (this.loopStarted) return;
        this.loopStarted = true;
        if (this.ctx) {
          this.nextBarTime = this.ctx.currentTime + 0.06;
          this.scheduleAhead();
        }
        // Lightweight lookahead poll onto hardware audio clock — zero JS timer drift or stutter!
        this.chordTimer = window.setInterval(() => {
          if (document.visibilityState === 'hidden') return;
          this.scheduleAhead();
        }, 250);
      }

      playCelebrationChime(): void {
        this.ensureRunning();
        if (!this.ctx || this.muted) return;
        const now = this.ctx.currentTime + 0.03;
        const gliss = [293.66, 369.99, 440.0, 554.37, 587.33, 659.25, 739.99, 880.0, 1108.73, 1174.66];
        gliss.forEach((f, idx) => {
          this.playMusicBoxNote(f, now + idx * 0.075, 4.0, 0.038);
        });
        [146.83, 293.66, 369.99, 440.0].forEach((f) => this.playPadNote(f, now, 5.0, 0.022));
      }

      setMuted(m: boolean): void {
        this.muted = m;
        if (this.el) {
          this.el.muted = m;
          if (!m && this.el.paused && this.started) this.el.play().catch(() => {});
        }
        if (!m && this.started) this.ensureRunning();
        if (this.masterGain && this.ctx) {
          const now = this.ctx.currentTime;
          this.masterGain.gain.cancelScheduledValues(now);
          this.masterGain.gain.setTargetAtTime(m ? 0 : 0.72, now, 0.08);
        }
      }

      dispose(): void {
        if (this.chordTimer !== null) {
          clearInterval(this.chordTimer);
          this.chordTimer = null;
        }
        if (this.boundResume) {
          document.removeEventListener('visibilitychange', this.boundResume);
          window.removeEventListener('touchstart', this.boundResume);
          window.removeEventListener('pointerdown', this.boundResume);
          this.boundResume = null;
        }
        if (this.ctx && this.boundStateChange) {
          this.ctx.removeEventListener('statechange', this.boundStateChange);
          this.boundStateChange = null;
        }
        if (this.el) {
          this.el.pause();
          this.el = null;
        }
        if (this.ctx) {
          this.ctx.close().catch(() => {});
          this.ctx = null;
        }
      }
    }

    const audio = new AmbientAudioEngine(CONFIG.musicUrl);

    /* =====================================================================
       RENDERER, SCENE, BACKDROP & POST-PROCESSING
       ===================================================================== */
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isWeakDevice,
      alpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });

    let activeDpr = Math.min(window.devicePixelRatio || 1, BUDGET.maxPixelRatio);
    let activeBloomScale = BUDGET.bloomScale;
    let qualityTier: 'high' | 'med' | 'low' = isWeakDevice ? 'low' : 'high';
    let lastW = window.innerWidth;
    let lastH = Math.max(1, window.innerHeight);

    renderer.setPixelRatio(activeDpr);
    renderer.setSize(lastW, lastH);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 80);
    camera.position.set(0, 0.4, 13.5);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.minDistance = 2.0;
    controls.maxDistance = 14.5;
    controls.maxPolarAngle = Math.PI * 0.84;
    controls.minPolarAngle = 0.12;
    controls.enabled = false;

    // Deep velvet obsidian backdrop with soft moody burgundy halo directly behind the rose
    const bgMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(CONFIG.colors.backgroundTop) },
        uBottom: { value: new THREE.Color(CONFIG.colors.backgroundBottom) },
        uHalo: { value: new THREE.Color(CONFIG.colors.petalRuby) },
        uCelebrate: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop;
        uniform vec3 uBottom;
        uniform vec3 uHalo;
        uniform float uCelebrate;
        varying vec3 vDir;
        void main() {
          float h = smoothstep(-0.75, 0.85, vDir.y);
          vec3 col = mix(uBottom, uTop, h);
          float glowBand = pow(max(0.0, 1.0 - abs(vDir.y - 0.10) * 1.65), 2.8);
          col += uHalo * glowBand * (0.048 + uCelebrate * 0.065);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(42, 24, 16), bgMat));

    // Restrained studio bloom — zero white blowout, silky edge warmth only
    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(activeDpr);
    composer.setSize(lastW, lastH);
    composer.addPass(new RenderPass(scene, camera));

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(
        Math.max(1, Math.floor(lastW * activeBloomScale)),
        Math.max(1, Math.floor(lastH * activeBloomScale))
      ),
      0.16,
      0.42,
      0.84
    );
    bloomPass.enabled = qualityTier !== 'low';
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    let rafId = 0;
    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelAnimationFrame(rafId);
    };
    const onContextRestored = () => {
      if (disposed) return;
      contextLost = false;
      lastNow = performance.now();
      rafId = requestAnimationFrame(animate);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    /* =====================================================================
       ICONIC DOMED GOBLET ROSE MATH (Verified via Multi-Angle Renders)
       ===================================================================== */
    function stemCenter(t: number): THREE.Vector3 {
      const y = -0.35 - t * 3.75;
      const x = Math.sin(t * Math.PI * 1.15) * 0.24 + t * t * 0.06;
      const z = Math.cos(t * Math.PI * 0.85) * 0.08 - 0.08;
      return new THREE.Vector3(x, y, z);
    }

    function evalRosePetalRaw(
      u: number,
      v: number,
      layerT: number,
      phi: number,
      isClosed: boolean,
      out: THREE.Vector3
    ): THREE.Vector3 {
      const baseR = 0.04 + Math.pow(layerT, 1.42) * 0.40;
      const baseY = 0.14 - Math.pow(layerT, 1.20) * 0.34;
      const halfAng = lerp(0.84, 0.56, Math.pow(layerT, 0.72)) * (isClosed ? 1.06 : 1.0);

      // Smooth rounded scalloped crescent (zero spiky diamond points!)
      const archProfile = Math.sqrt(Math.max(0.0, 1.0 - Math.pow(u * 0.90, 2.0)));
      const petalH = lerp(1.18, 1.56, Math.pow(layerT, 0.55)) * (isClosed ? 0.94 : 1.0);
      const vEff = v * (0.64 + 0.36 * archProfile);
      const wScale = Math.sin(clamp01(v) * Math.PI * 0.76 + 0.24) * (0.48 + 0.52 * archProfile);

      let r: number;
      let y: number;
      let angTwist: number;

      if (isClosed) {
        // Sleek classic tulip-teardrop florist rosebud (no wide mushroom base!)
        const budBelly = Math.sin(Math.pow(vEff, 0.78) * Math.PI * 0.96);
        const radCore = lerp(0.06, 0.48, Math.pow(layerT, 0.88));
        r = baseR * 0.56 + radCore * (0.24 + 0.76 * budBelly) * (1.0 - 0.42 * Math.pow(v, 2.2));
        r += Math.pow(Math.max(0.0, (v - 0.84) / 0.16), 2.0) * 0.045 * layerT;
        y = baseY + petalH * Math.pow(vEff, 0.88) * lerp(1.12, 0.90, layerT);
        angTwist = v * lerp(0.95, 0.32, Math.pow(layerT, 0.6));
      } else {
        // 1:1 domed luxury garden rose (tall swirling center, stepped velvet bowl!)
        const flareBase = lerp(0.05, 0.62, Math.pow(layerT, 1.15));
        const bowlBelly = Math.sin(clamp01(vEff) * Math.PI * 0.78) * lerp(0.14, 0.42, Math.pow(layerT, 0.72));
        const petalArchR = Math.pow(archProfile, 1.35) * lerp(0.08, 0.28, Math.pow(layerT, 0.7)) * Math.sin(clamp01(v) * Math.PI * 0.88);
        const lipT = Math.max(0.0, (v - 0.62) / 0.38);
        const lipRoll = Math.pow(lipT, 1.75) * lerp(0.12, 0.48, Math.pow(layerT, 0.75)) * (0.35 + 0.65 * archProfile);
        const lipDrop = Math.pow(lipT, 2.05) * lerp(0.05, 0.36, Math.pow(layerT, 0.80)) * (0.45 + 0.55 * archProfile);
        const sideTuck = -(u * u) * lerp(0.10, 0.28, Math.pow(layerT, 0.75)) * (0.35 + 0.65 * v);
        const innerTuck = -Math.pow(v, 2.1) * Math.max(0.0, 0.30 - layerT) * 0.38;

        r = baseR + petalH * Math.pow(vEff, 1.04) * flareBase + bowlBelly + petalArchR + lipRoll + sideTuck + innerTuck;
        y = baseY + petalH * Math.pow(vEff, 0.86) * lerp(1.12, 0.58, Math.pow(layerT, 1.02)) - lipDrop;
        angTwist = v * lerp(0.76, 0.22, Math.pow(layerT, 0.65));
      }

      const ripple = Math.sin(u * Math.PI * 2.0 + phi * 2.7) * 0.024 * Math.pow(v, 2.0) * (isClosed ? 0.3 : layerT);
      r = Math.max(0.03, r + ripple);

      const ang = phi + u * halfAng * (0.58 + 0.42 * wScale) + angTwist;
      out.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
      return out;
    }

    function evalRosePetalFrame(u: number, v: number, layerT: number, phi: number, isClosed: boolean) {
      const eps = 0.02;
      const p = evalRosePetalRaw(u, v, layerT, phi, isClosed, new THREE.Vector3());
      const pU1 = evalRosePetalRaw(Math.min(1, u + eps), v, layerT, phi, isClosed, new THREE.Vector3());
      const pU0 = evalRosePetalRaw(Math.max(-1, u - eps), v, layerT, phi, isClosed, new THREE.Vector3());
      const pV1 = evalRosePetalRaw(u, Math.min(1, v + eps), layerT, phi, isClosed, new THREE.Vector3());
      const pV0 = evalRosePetalRaw(u, Math.max(0.01, v - eps), layerT, phi, isClosed, new THREE.Vector3());

      // Tangent along width (u), bitangent along petal height (v), outward normal
      const tan = pU1.sub(pU0).normalize();
      const bit = pV1.sub(pV0).normalize();
      const norm = new THREE.Vector3().crossVectors(bit, tan);
      if (norm.lengthSq() < 1e-8) norm.set(Math.cos(phi), 0.35, Math.sin(phi));
      norm.normalize();

      // Orient outward away from rose center axis so front lighting reads accurately
      const outDir = new THREE.Vector3(p.x, 0.15, p.z);
      if (norm.dot(outDir) < 0) {
        norm.negate();
      }
      // Baseline follows the petal's own contour (the direction of constant v),
      // so each word tilts with the scalloped, twisted petal shape.
      const orthoTan = tan.clone().addScaledVector(norm, -tan.dot(norm)).normalize();
      // Read left to right with letter tops toward the petal tip, seen from outside
      const readDir = new THREE.Vector3().crossVectors(bit, norm);
      if (orthoTan.dot(readDir) < 0) orthoTan.negate();
      const orthoBit = new THREE.Vector3().crossVectors(norm, orthoTan).normalize();

      // Local horizontal curvature so wide ribbons like "I love you" hug the curved petal!
      const curv = lerp(0.85, 0.28, Math.pow(layerT, 0.65));
      return { pos: p, tan: orthoTan, bit: orthoBit, norm, curv };
    }

    function sampleHeartPoint(rng: () => number, idx: number, total: number): THREE.Vector3 {
      const frac = idx / total;
      const t = rng() * Math.PI * 2;
      const sinT = Math.sin(t);
      const hx = 16 * sinT * sinT * sinT;
      const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);

      let radial: number;
      let zSpread: number;
      if (frac < 0.34) {
        radial = 0.94 + rng() * 0.10;
        zSpread = (rng() - 0.5) * 0.26;
      } else {
        radial = Math.pow(rng(), 0.44) * 0.96;
        const depthProfile = Math.sqrt(Math.max(0.0, 1.0 - radial * radial * 0.85));
        zSpread = (rng() < 0.5 ? -1 : 1) * Math.pow(rng(), 0.65) * 0.68 * depthProfile;
      }

      const scale = 0.125;
      return new THREE.Vector3(hx * radial * scale, hy * radial * scale + 0.52, zSpread * 1.18);
    }

    /* =====================================================================
       PARTICLE BUILDERS (Pass 1: Sculptural Rose | Pass 2: Atmospheric)
       ===================================================================== */
    function makeStore(): ParticleStore {
      return {
        closedPos: [],
        openPos: [],
        closedTan: [],
        openTan: [],
        closedBit: [],
        openBit: [],
        closedNorm: [],
        openNorm: [],
        pivot: [],
        scatterPos: [],
        heartPos: [],
        uvRect: [],
        color: [],
        size: [],
        aspect: [],
        curv: [],
        meta: [], // x: openDelay, y: ao, z: kind (0=petal,1=foliage,2=core,3=falling,4=dust), w: phase
        extras: [], // x: layerT, y: sparkSeed, z: windWeight, w: burstSpeed
      };
    }

    function pushEntry(store: ParticleStore, atlas: TokenAtlas, opts: PushEntryOpts): void {
      const rect = atlas.rects[opts.tokIdx];
      const asp = atlas.aspects[opts.tokIdx];
      store.closedPos.push(opts.closedPos.x, opts.closedPos.y, opts.closedPos.z);
      store.openPos.push(opts.openPos.x, opts.openPos.y, opts.openPos.z);
      store.closedTan.push(opts.closedTan.x, opts.closedTan.y, opts.closedTan.z);
      store.openTan.push(opts.openTan.x, opts.openTan.y, opts.openTan.z);
      store.closedBit.push(opts.closedBit.x, opts.closedBit.y, opts.closedBit.z);
      store.openBit.push(opts.openBit.x, opts.openBit.y, opts.openBit.z);
      store.closedNorm.push(opts.closedNorm.x, opts.closedNorm.y, opts.closedNorm.z);
      store.openNorm.push(opts.openNorm.x, opts.openNorm.y, opts.openNorm.z);
      store.pivot.push(opts.pivot.x, opts.pivot.y, opts.pivot.z);
      store.scatterPos.push(opts.scatterPos.x, opts.scatterPos.y, opts.scatterPos.z);
      store.heartPos.push(0, 0, 0);
      store.uvRect.push(rect[0], rect[1], rect[2], rect[3]);
      store.color.push(opts.color.r, opts.color.g, opts.color.b);
      store.size.push(opts.size);
      store.aspect.push(asp);
      store.curv.push(opts.curv || 0);
      store.meta.push(opts.openDelay, opts.ao, opts.kind, opts.phase);
      store.extras.push(opts.layerT, opts.sparkSeed, opts.windWeight, opts.burstSpeed);
    }

    function buildAllParticles(atlas: TokenAtlas) {
      const rng = mulberry32(20261228);
      const roseStore = makeStore();
      const ambStore = makeStore();

      const cWine = new THREE.Color(CONFIG.colors.petalWine);
      const cRuby = new THREE.Color(CONFIG.colors.petalRuby);
      const cBright = new THREE.Color(CONFIG.colors.petalBright);
      const cLip = new THREE.Color(CONFIG.colors.petalLip);
      const cStemDark = new THREE.Color(CONFIG.colors.stemDark);
      const cStemLight = new THREE.Color(CONFIG.colors.stemLight);
      const cSepal = new THREE.Color(CONFIG.colors.sepal);
      const cThorn = new THREE.Color(CONFIG.colors.thorn);
      const cDust = new THREE.Color(CONFIG.colors.stardust);
      const cHeart = new THREE.Color(CONFIG.colors.heartGlow);

      // Exact 22,000-phrase deck: 40% English ("I love you" = 8,800) + 60% other 116 languages (13,200 evenly split)
      const ENGLISH_IDX = TOKENS.findIndex((t) => t.lang === 'English');
      const TOTAL_PHRASES = 22000;
      const ENGLISH_COUNT = Math.round(TOTAL_PHRASES * 0.4); // 8,800
      const otherIdxs = TOKENS.map((_, i) => i).filter((i) => i !== ENGLISH_IDX);
      let deck: number[] = [];
      const buildExactDeck = () => {
        const arr: number[] = new Array(TOTAL_PHRASES);
        for (let i = 0; i < ENGLISH_COUNT; i++) arr[i] = ENGLISH_IDX;
        let otherDeck: number[] = [];
        for (let i = ENGLISH_COUNT; i < TOTAL_PHRASES; i++) {
          if (otherDeck.length === 0) {
            otherDeck = otherIdxs.slice();
            for (let k = otherDeck.length - 1; k > 0; k--) {
              const j = Math.floor(rng() * (k + 1));
              const sw = otherDeck[k];
              otherDeck[k] = otherDeck[j];
              otherDeck[j] = sw;
            }
          }
          arr[i] = otherDeck.pop()!;
        }
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          const sw = arr[i];
          arr[i] = arr[j];
          arr[j] = sw;
        }
        return arr;
      };
      deck = buildExactDeck();
      const nextLang = (): number => {
        if (deck.length === 0) deck = buildExactDeck();
        return deck.pop()!;
      };

      const scatterAt = (minR = 4.6, maxR = 13.0, ySpread = 8.4): THREE.Vector3 => {
        const theta = rng() * Math.PI * 2;
        const phi = Math.acos(2 * rng() - 1);
        const r = lerp(minR, maxR, Math.pow(rng(), 0.72));
        return new THREE.Vector3(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.cos(phi) * (ySpread / maxR),
          r * Math.sin(phi) * Math.sin(theta)
        );
      };

      const recBase = stemCenter(0);
      const yAxis = new THREE.Vector3(0, 1, 0);

      /* ---------- 1. EXACT 15,800 "I LOVE YOU"s ACROSS 38 SCULPTED PETALS ---------- */
      const petalCount = BUDGET.petals;
      const petalWeights: number[] = [];
      let wSum = 0;
      for (let p = 0; p < petalCount; p++) {
        const lt = p / (petalCount - 1);
        const wt = lerp(0.62, 1.38, Math.sqrt(lt));
        petalWeights.push(wt);
        wSum += wt;
      }
      const petalQuotas = petalWeights.map((wt) => Math.floor((wt / wSum) * BUDGET.petalTarget));
      let pRem = BUDGET.petalTarget - petalQuotas.reduce((a, b) => a + b, 0);
      for (let i = petalCount - 1; pRem > 0; i = (i - 1 + petalCount) % petalCount) {
        petalQuotas[i]++;
        pRem--;
      }

      for (let p = 0; p < petalCount; p++) {
        const layerT = p / (petalCount - 1);
        const phi = p * GOLDEN_ANGLE;
        const quota = petalQuotas[p];
        const pivot = new THREE.Vector3(
          Math.cos(phi) * (0.04 + Math.pow(layerT, 1.42) * 0.40),
          0.14 - Math.pow(layerT, 1.20) * 0.34,
          Math.sin(phi) * (0.04 + Math.pow(layerT, 1.42) * 0.40)
        );

        const openDelay = (1.0 - layerT) * 0.50 + rng() * 0.04;
        const rows = Math.max(12, Math.round(Math.sqrt(quota * 0.85)));
        let placed = 0;

        for (let r = 0; r < rows && placed < quota; r++) {
          const rFrac = rows > 1 ? r / (rows - 1) : 1.0;
          const v = lerp(0.10, 0.995, rFrac);
          const isLip = r === rows - 1 || v > 0.96;
          const isUpper = v > 0.74;

          // Distribute remaining quota proportionally across remaining rows (guaranteed exact quota!)
          const rowsLeft = rows - r;
          const cols = Math.max(1, r === rows - 1 ? quota - placed : Math.round((quota - placed) / rowsLeft));
          const rowH = isLip
            ? lerp(0.052, 0.072, Math.sqrt(layerT))
            : lerp(0.058, 0.088, Math.sqrt(layerT));

          for (let c = 0; c < cols && placed < quota; c++) {
            const stagger = (r % 2) * (0.45 / Math.max(1, cols));
            const uBase = cols > 1 ? lerp(-0.96, 0.96, c / (cols - 1)) : 0;
            const u = Math.max(-0.99, Math.min(0.99, uBase + stagger));
            const tokIdx = nextLang();

            const closed = evalRosePetalFrame(u, v, layerT, phi, true);
            const open = evalRosePetalFrame(u, v, layerT, phi, false);

            const tCol = Math.pow(v, 1.15);
            const col = new THREE.Color().copy(cWine);
            col.lerp(cRuby, clamp01(0.24 + tCol * 0.82));
            if (isUpper || isLip) {
              col.lerp(cBright, clamp01((v - 0.64) * 2.2));
            }
            if (isLip) {
              col.lerp(cLip, 0.70);
            } else if (Math.abs(u) > 0.82) {
              col.lerp(cBright, 0.24);
            }

            const ao = clamp01(lerp(0.48, 1.0, Math.pow(v, 0.75) * 0.62 + layerT * 0.28 + (isLip ? 0.26 : 0.0)));
            const asp = Math.min(5.2, Math.max(0.85, atlas.aspects[tokIdx]));

            pushEntry(roseStore, atlas, {
              tokIdx,
              closedPos: closed.pos,
              openPos: open.pos,
              closedTan: closed.tan,
              openTan: open.tan,
              closedBit: closed.bit,
              openBit: open.bit,
              closedNorm: closed.norm,
              openNorm: open.norm,
              pivot,
              scatterPos: scatterAt(4.8, 12.6, 8.2),
              color: col,
              size: rowH,
              curv: open.curv * (rowH * asp * 0.42),
              openDelay,
              ao,
              kind: 0,
              phase: rng() * Math.PI * 2,
              layerT,
              sparkSeed: rng(),
              windWeight: clamp01(v * (0.38 + layerT * 0.62)),
              burstSpeed: 0.75 + rng() * 1.3,
            });
            placed++;
          }
        }
      }

      /* ---------- 2. EXACT 550 INNER HEART CORE ---------- */
      for (let i = 0; i < BUDGET.coreCount; i++) {
        const phi = i * GOLDEN_ANGLE;
        const frac = i / BUDGET.coreCount;
        const r = Math.sqrt(frac) * 0.14;
        const y = 0.66 + (1.0 - frac) * 0.28;
        const closedP = new THREE.Vector3(Math.cos(phi) * r * 0.65, y - 0.04, Math.sin(phi) * r * 0.65);
        const openP = new THREE.Vector3(Math.cos(phi) * r * 1.15, y, Math.sin(phi) * r * 1.15);
        const n = new THREE.Vector3(Math.cos(phi) * 0.40, 0.92, Math.sin(phi) * 0.40).normalize();
        const tan = new THREE.Vector3(Math.sin(phi), 0, -Math.cos(phi));
        const bit = new THREE.Vector3().crossVectors(n, tan).normalize();
        const col = new THREE.Color().copy(cWine).lerp(cRuby, 0.35 + (1.0 - frac) * 0.45).lerp(cBright, (1.0 - frac) * 0.28);

        pushEntry(roseStore, atlas, {
          tokIdx: nextLang(),
          closedPos: closedP,
          openPos: openP,
          closedTan: tan,
          openTan: tan,
          closedBit: bit,
          openBit: bit,
          closedNorm: n,
          openNorm: n,
          pivot: new THREE.Vector3(0, 0.55, 0),
          scatterPos: scatterAt(3.5, 9.5, 6.2),
          color: col,
          size: 0.044 + rng() * 0.016,
          curv: 0,
          openDelay: 0.42 + rng() * 0.1,
          ao: lerp(0.50, 0.92, 1.0 - frac),
          kind: 2,
          phase: rng() * Math.PI * 2,
          layerT: 0,
          sparkSeed: rng(),
          windWeight: 0.2,
          burstSpeed: 0.55 + rng() * 0.85,
        });
      }

      /* ---------- 3. EXACT 600 URN-SHAPED RECEPTACLE ---------- */
      for (let i = 0; i < BUDGET.receptacleCount; i++) {
        const v = i / Math.max(1, BUDGET.receptacleCount - 1);
        const ang = i * GOLDEN_ANGLE * 1.618;
        const rad = 0.13 + Math.sin(Math.pow(v, 0.72) * Math.PI * 0.92) * 0.24 + v * 0.14;
        const pos = new THREE.Vector3(Math.cos(ang) * rad, recBase.y - 0.22 + v * 0.40, Math.sin(ang) * rad);
        const n = new THREE.Vector3(Math.cos(ang), lerp(-0.3, 0.22, v), Math.sin(ang)).normalize();
        const tan = new THREE.Vector3(Math.sin(ang), 0, -Math.cos(ang));
        const bit = new THREE.Vector3().crossVectors(n, tan).normalize();
        const col = new THREE.Color().copy(cStemDark).lerp(cSepal, 0.35 + v * 0.52);

        pushEntry(roseStore, atlas, {
          tokIdx: nextLang(),
          closedPos: pos,
          openPos: pos,
          closedTan: tan,
          openTan: tan,
          closedBit: bit,
          openBit: bit,
          closedNorm: n,
          openNorm: n,
          pivot: recBase,
          scatterPos: scatterAt(4.2, 11.2, 7.5),
          color: col,
          size: 0.048 + rng() * 0.014,
          curv: 0,
          openDelay: 0,
          ao: lerp(0.55, 0.95, v),
          kind: 1,
          phase: rng() * Math.PI * 2,
          layerT: 1,
          sparkSeed: rng(),
          windWeight: 0.12,
          burstSpeed: 0.7 + rng() * 0.75,
        });
      }

      /* ---------- 4. EXACT 850 SEPALS (5 × 170) ---------- */
      const sepalCount = 5;
      const perSepal = Math.floor(BUDGET.sepalCount / sepalCount);
      for (let s = 0; s < sepalCount; s++) {
        const ang = (s / sepalCount) * Math.PI * 2 + 0.35;
        const rDir = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang));
        const tDir = new THREE.Vector3(-Math.sin(ang), 0, Math.cos(ang));
        const pivot = new THREE.Vector3(rDir.x * 0.38, recBase.y + 0.16, rDir.z * 0.38);

        for (let i = 0; i < perSepal; i++) {
          const v = Math.pow(i / Math.max(1, perSepal - 1), 0.72);
          const u = ((i % 7) / 6) * 2 - 1;
          const hw = 0.22 * Math.pow(1.0 - v, 0.78) * Math.sin(Math.pow(v, 0.36) * Math.PI);

          const makeSep = (closed: boolean) => {
            let sr: number;
            let sy: number;
            if (closed) {
              sr = 0.36 + Math.sin(v * Math.PI * 0.86) * 0.24 - Math.pow(v, 2.0) * 0.20;
              sy = recBase.y + 0.06 + v * 1.15;
            } else {
              sr = 0.38 + v * 1.05;
              sy = recBase.y - 0.02 + Math.sin(v * Math.PI) * 0.05 - Math.pow(v, 1.55) * 0.64;
            }
            const pos = new THREE.Vector3(rDir.x * sr + tDir.x * (u * hw), sy, rDir.z * sr + tDir.z * (u * hw));
            const n = closed
              ? rDir.clone().addScaledVector(yAxis, 0.15).normalize()
              : new THREE.Vector3(rDir.x * 0.35, 0.92, rDir.z * 0.35).normalize();
            const bit = new THREE.Vector3().crossVectors(n, tDir).normalize();
            return { pos, tan: tDir, bit, norm: n };
          };

          const closed = makeSep(true);
          const open = makeSep(false);
          const col = new THREE.Color().copy(cStemDark).lerp(cSepal, 0.3 + v * 0.48).lerp(cStemLight, Math.pow(v, 1.8) * 0.28);

          pushEntry(roseStore, atlas, {
            tokIdx: nextLang(),
            closedPos: closed.pos,
            openPos: open.pos,
            closedTan: closed.tan,
            openTan: open.tan,
            closedBit: closed.bit,
            openBit: open.bit,
            closedNorm: closed.norm,
            openNorm: open.norm,
            pivot,
            scatterPos: scatterAt(4.2, 11.2, 7.5),
            color: col,
            size: lerp(0.052, 0.036, v),
            curv: 0,
            openDelay: 0.02 + rng() * 0.08,
            ao: lerp(0.58, 1.0, v),
            kind: 1,
            phase: rng() * Math.PI * 2,
            layerT: 1,
            sparkSeed: rng(),
            windWeight: 0.2 + v * 0.4,
            burstSpeed: 0.8 + rng() * 0.8,
          });
        }
      }

      /* ---------- 5. EXACT 1,150 SLENDER S-CURVED STEM ---------- */
      for (let i = 0; i < BUDGET.stemCount; i++) {
        const t = i / (BUDGET.stemCount - 1);
        const c = stemCenter(t);
        const cNext = stemCenter(Math.min(1, t + 0.02));
        const tangentUp = c.clone().sub(cNext).normalize();
        const sideA = new THREE.Vector3().crossVectors(tangentUp, new THREE.Vector3(0, 0, 1)).normalize();
        const sideB = new THREE.Vector3().crossVectors(tangentUp, sideA).normalize();
        const radius = lerp(0.135, 0.088, Math.pow(t, 0.65));
        const ang = i * GOLDEN_ANGLE * 2.1 + t * 28.0;
        const n = sideA.clone().multiplyScalar(Math.cos(ang)).addScaledVector(sideB, Math.sin(ang)).normalize();
        const tan = new THREE.Vector3().crossVectors(tangentUp, n).normalize();
        const p = c.clone().addScaledVector(n, radius);
        const shade = clamp01(0.32 + Math.max(0, n.x * 0.45 + n.z * 0.5) * 0.68);
        const col = new THREE.Color().copy(cStemDark).lerp(cStemLight, shade * (1.0 - t * 0.18));

        pushEntry(roseStore, atlas, {
          tokIdx: nextLang(),
          closedPos: p,
          openPos: p,
          closedTan: tan,
          openTan: tan,
          closedBit: tangentUp,
          openBit: tangentUp,
          closedNorm: n,
          openNorm: n,
          pivot: c,
          scatterPos: scatterAt(4.5, 11.5, 8.8),
          color: col,
          size: 0.044 + rng() * 0.012,
          curv: 0,
          openDelay: 0,
          ao: lerp(0.62, 1.0, shade),
          kind: 1,
          phase: rng() * Math.PI * 2,
          layerT: 1,
          sparkSeed: rng(),
          windWeight: (1.0 - t) * 0.36,
          burstSpeed: 0.75 + rng() * 0.7,
        });
      }

      /* ---------- 6. EXACT 1,250 COMPOUND 3-LEAFLET SPRIGS ---------- */
      const sprigs = [
        { stemT: 0.30, yaw: 0.16, pitch: -0.22, roll: 0.38, scale: 1.05, quota: 420 },
        { stemT: 0.52, yaw: Math.PI - 0.24, pitch: -0.26, roll: -0.38, scale: 1.15, quota: 460 },
        { stemT: 0.74, yaw: 0.58, pitch: -0.34, roll: 0.28, scale: 0.84, quota: 370 },
      ];

      sprigs.forEach((sp) => {
        const stemPt = stemCenter(sp.stemT);
        const dir = new THREE.Vector3(Math.cos(sp.yaw), sp.pitch, Math.sin(sp.yaw)).normalize();
        const sideRaw = new THREE.Vector3(-Math.sin(sp.yaw), 0, Math.cos(sp.yaw)).normalize();
        const upRaw = new THREE.Vector3().crossVectors(sideRaw, dir).normalize();
        const side = sideRaw.clone().multiplyScalar(Math.cos(sp.roll)).addScaledVector(upRaw, Math.sin(sp.roll)).normalize();
        const up = new THREE.Vector3().crossVectors(side, dir).normalize();
        const s = sp.scale;

        const addLeafletExact = (
          origin: THREE.Vector3,
          lDir: THREE.Vector3,
          lSide: THREE.Vector3,
          lUp: THREE.Vector3,
          len: number,
          width: number,
          count: number
        ) => {
          const rows = Math.max(8, Math.round(Math.sqrt(count * 1.1)));
          let placed = 0;
          for (let r = 0; r < rows && placed < count; r++) {
            const v = lerp(0.06, 1.0, r / Math.max(1, rows - 1));
            const serration = 1.0 + Math.sin(v * Math.PI * 10.0) * 0.065;
            const ovate = Math.sin(Math.pow(v, 0.66) * Math.PI) * (1.0 - Math.pow(v, 2.4) * 0.22) * serration;
            const rowsLeft = rows - r;
            const cols = Math.max(1, r === rows - 1 ? count - placed : Math.round((count - placed) / rowsLeft));
            for (let c = 0; c < cols && placed < count; c++) {
              const u = cols > 1 ? lerp(-1, 1, c / (cols - 1)) : 0;
              const isEdge = c === 0 || c === cols - 1 || r === rows - 1;
              const xl = u * width * 0.5 * ovate;
              const dr = -v * v * 0.16 * len + Math.abs(u) * 0.08 * ovate * width;
              const pos = origin.clone().addScaledVector(lDir, v * len).addScaledVector(lSide, xl).addScaledVector(lUp, dr);
              const n = lUp.clone().addScaledVector(lSide, -u * 0.3).normalize();
              const midrib = Math.exp(-Math.abs(u) * 6.5) * 0.32;
              const col = new THREE.Color().copy(cStemDark).lerp(cStemLight, clamp01(0.28 + v * 0.38 + midrib + (isEdge ? 0.22 : 0.0)));

              pushEntry(roseStore, atlas, {
                tokIdx: nextLang(),
                closedPos: pos,
                openPos: pos,
                closedTan: lSide,
                openTan: lSide,
                closedBit: lDir,
                openBit: lDir,
                closedNorm: n,
                openNorm: n,
                pivot: stemPt,
                scatterPos: scatterAt(4.8, 11.8, 8.2),
                color: col,
                size: isEdge ? 0.056 : 0.058,
                curv: 0,
                openDelay: 0.04,
                ao: lerp(0.58, 1.0, v * 0.65 + (isEdge ? 0.25 : 0.0) + midrib * 0.35),
                kind: 1,
                phase: rng() * Math.PI * 2,
                layerT: 1,
                sparkSeed: rng(),
                windWeight: 0.28 + v * 0.52,
                burstSpeed: 0.8 + rng() * 0.85,
              });
              placed++;
            }
          }
        };

        const stalkN = Math.round(sp.quota * 0.09);
        const tipN = Math.round(sp.quota * 0.41);
        const latN = Math.floor((sp.quota - stalkN - tipN) / 2);
        const latN2 = sp.quota - stalkN - tipN - latN;

        const stalkLen = 0.82 * s;
        for (let i = 0; i < stalkN; i++) {
          const v = i / Math.max(1, stalkN - 1);
          const pos = stemPt.clone().addScaledVector(dir, 0.08 + v * stalkLen).addScaledVector(up, -v * v * 0.08 * s);
          pushEntry(roseStore, atlas, {
            tokIdx: nextLang(),
            closedPos: pos,
            openPos: pos,
            closedTan: side,
            openTan: side,
            closedBit: dir,
            openBit: dir,
            closedNorm: up,
            openNorm: up,
            pivot: stemPt,
            scatterPos: scatterAt(4.8, 11.8, 8.2),
            color: new THREE.Color().copy(cStemDark).lerp(cSepal, 0.62),
            size: 0.042,
            curv: 0,
            openDelay: 0.02,
            ao: 0.82,
            kind: 1,
            phase: rng() * Math.PI * 2,
            layerT: 1,
            sparkSeed: rng(),
            windWeight: 0.2 + v * 0.28,
            burstSpeed: 0.75 + rng() * 0.7,
          });
        }

        const tipAnchor = stemPt.clone().addScaledVector(dir, 0.08 + stalkLen).addScaledVector(up, -0.08 * s);
        addLeafletExact(tipAnchor, dir, side, up, 1.05 * s, 0.72 * s, tipN);

        const latAnchor = stemPt.clone().addScaledVector(dir, 0.08 + stalkLen * 0.52).addScaledVector(up, -0.03 * s);
        [-1, 1].forEach((sgn, idx) => {
          const lDir = dir.clone().multiplyScalar(0.46).addScaledVector(side, sgn * 0.86).addScaledVector(up, -0.06).normalize();
          const lSide = new THREE.Vector3().crossVectors(up, lDir).normalize();
          const lUp = new THREE.Vector3().crossVectors(lDir, lSide).normalize();
          addLeafletExact(latAnchor.clone().addScaledVector(side, sgn * 0.06 * s), lDir, lSide, lUp, 0.78 * s, 0.54 * s, idx === 0 ? latN : latN2);
        });
      });

      /* ---------- 7. EXACT 200 HOOKED ROSE PRICKLES (THORNS) ---------- */
      const thornSpecs = [
        { t: 0.20, ang: 0.9, n: 34 },
        { t: 0.36, ang: -1.8, n: 34 },
        { t: 0.48, ang: 2.3, n: 34 },
        { t: 0.62, ang: 0.2, n: 34 },
        { t: 0.78, ang: -2.2, n: 32 },
        { t: 0.88, ang: 1.5, n: 32 },
      ];
      thornSpecs.forEach((th) => {
        const base = stemCenter(th.t);
        const dir = new THREE.Vector3(Math.cos(th.ang), 0.05, Math.sin(th.ang)).normalize();
        const side = new THREE.Vector3().crossVectors(dir, yAxis).normalize();
        for (let i = 0; i < th.n; i++) {
          const v = i / Math.max(1, th.n - 1);
          const vertH = lerp(0.18, 0.01, Math.pow(v, 0.62));
          const edgeSide = (i % 2 === 0 ? 1 : -1) * (1.0 - v * 0.85);
          const pos = base
            .clone()
            .addScaledVector(dir, 0.09 + Math.pow(v, 0.88) * 0.32)
            .addScaledVector(yAxis, -Math.pow(v, 1.85) * 0.20 + edgeSide * vertH * 0.45);
          const col = new THREE.Color().copy(cThorn).lerp(cWine, v * 0.45);
          pushEntry(roseStore, atlas, {
            tokIdx: nextLang(),
            closedPos: pos,
            openPos: pos,
            closedTan: dir,
            openTan: dir,
            closedBit: yAxis,
            openBit: yAxis,
            closedNorm: side,
            openNorm: side,
            pivot: base,
            scatterPos: scatterAt(4.6, 11.2, 8.2),
            color: col,
            size: lerp(0.044, 0.028, v),
            curv: 0,
            openDelay: 0,
            ao: lerp(0.68, 0.96, v),
            kind: 1,
            phase: rng() * Math.PI * 2,
            layerT: 1,
            sparkSeed: rng(),
            windWeight: (1.0 - th.t) * 0.3,
            burstSpeed: 0.9 + rng() * 0.7,
          });
        }
      });

      /* ---------- 8. EXACT 1,600 FALLING PHRASES & STARDUST ---------- */
      for (let i = 0; i < BUDGET.ambientCount; i++) {
        const isFalling = i < BUDGET.ambientCount * 0.42;
        const theta = rng() * Math.PI * 2;
        const rad = isFalling ? lerp(2.2, 5.5, rng()) : lerp(3.8, 12.2, rng());
        const y = isFalling ? lerp(-3.6, 3.8, rng()) : lerp(-5.5, 6.0, rng());
        const pos = new THREE.Vector3(Math.cos(theta) * rad, y, Math.sin(theta) * rad);
        const col = isFalling
          ? new THREE.Color().copy(cRuby).lerp(cLip, rng() * 0.65)
          : new THREE.Color().copy(cDust).lerp(cHeart, rng() * 0.5);
        pushEntry(ambStore, atlas, {
          tokIdx: nextLang(),
          closedPos: pos,
          openPos: pos,
          closedTan: new THREE.Vector3(1, 0, 0),
          openTan: new THREE.Vector3(1, 0, 0),
          closedBit: yAxis,
          openBit: yAxis,
          closedNorm: new THREE.Vector3(0, 0, 1),
          openNorm: new THREE.Vector3(0, 0, 1),
          pivot: pos,
          scatterPos: scatterAt(2.8, 13.8, 9.2),
          color: col,
          size: isFalling ? 0.056 + rng() * 0.032 : 0.044 + rng() * 0.034,
          curv: 0,
          openDelay: 0,
          ao: 1.0,
          kind: isFalling ? 3 : 4,
          phase: rng() * Math.PI * 2,
          layerT: 0.5,
          sparkSeed: rng(),
          windWeight: 1.0,
          burstSpeed: 1.0 + rng() * 1.5,
        });
      }

      /* ---------- ASSIGN 3D HEART TARGETS TO BOTH PASSES ---------- */
      const assignHeart = (store: ParticleStore, isAmbient: boolean) => {
        const count = store.size.length;
        const order = Array.from({ length: count }, (_, i) => i);
        for (let i = order.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          const sw = order[i];
          order[i] = order[j];
          order[j] = sw;
        }
        for (let i = 0; i < count; i++) {
          const idx = order[i];
          const kind = store.meta[idx * 4 + 2];
          let hp: THREE.Vector3;
          if (isAmbient && kind === 4) {
            const a = rng() * Math.PI * 2;
            const r = 3.1 + rng() * 3.8;
            hp = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.72 + 0.5, (rng() - 0.5) * 4.0 - 1.2);
          } else {
            hp = sampleHeartPoint(rng, i, count);
          }
          store.heartPos[idx * 3] = hp.x;
          store.heartPos[idx * 3 + 1] = hp.y;
          store.heartPos[idx * 3 + 2] = hp.z;
        }
      };
      assignHeart(roseStore, false);
      assignHeart(ambStore, true);

      return { roseStore, ambStore };
    }

    /* =====================================================================
       SHARED GLSL SHADER BUILDER (Pass 1 = Cutout Depth | Pass 2 = Soft Glow)
       ===================================================================== */
    function buildInstancedPass(
      store: ParticleStore,
      atlas: TokenAtlas,
      opts: { isAmbient: boolean }
    ): InstancedPass {
      const count = store.size.length;
      // 2 horizontal segments keep 22,000 curved instances silky-fast (44k–88k triangles total)
      const baseGeom = new THREE.PlaneGeometry(1, 1, opts.isAmbient || isWeakDevice ? 1 : 2, 1);
      const geom = new THREE.InstancedBufferGeometry();
      geom.index = baseGeom.index;
      geom.attributes.position = baseGeom.attributes.position;
      geom.attributes.uv = baseGeom.attributes.uv;
      geom.instanceCount = count;

      // Pack into 11 vec4 instanced attributes (+ position + uv = 13 total <= WebGL's guaranteed 16 limit!)
      const closedPosA = new Float32Array(count * 4);
      const openPosA = new Float32Array(count * 4);
      const closedFrameA = new Float32Array(count * 4);
      const openFrameA = new Float32Array(count * 4);
      const closedTanA = new Float32Array(count * 4);
      const openTanA = new Float32Array(count * 4);
      const pivotA = new Float32Array(count * 4);
      const scatterA = new Float32Array(count * 4);
      const heartA = new Float32Array(count * 4);
      const colorA = new Float32Array(count * 4);

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const i4 = i * 4;
        closedPosA[i4] = store.closedPos[i3];
        closedPosA[i4 + 1] = store.closedPos[i3 + 1];
        closedPosA[i4 + 2] = store.closedPos[i3 + 2];
        closedPosA[i4 + 3] = store.meta[i4]; // openDelay

        openPosA[i4] = store.openPos[i3];
        openPosA[i4 + 1] = store.openPos[i3 + 1];
        openPosA[i4 + 2] = store.openPos[i3 + 2];
        openPosA[i4 + 3] = store.meta[i4 + 1]; // ao

        closedFrameA[i4] = store.closedNorm[i3];
        closedFrameA[i4 + 1] = store.closedNorm[i3 + 1];
        closedFrameA[i4 + 2] = store.closedNorm[i3 + 2];
        closedFrameA[i4 + 3] = store.size[i]; // size

        openFrameA[i4] = store.openNorm[i3];
        openFrameA[i4 + 1] = store.openNorm[i3 + 1];
        openFrameA[i4 + 2] = store.openNorm[i3 + 2];
        openFrameA[i4 + 3] = store.aspect[i]; // aspect

        closedTanA[i4] = store.closedTan[i3];
        closedTanA[i4 + 1] = store.closedTan[i3 + 1];
        closedTanA[i4 + 2] = store.closedTan[i3 + 2];
        closedTanA[i4 + 3] = store.curv[i]; // curv

        openTanA[i4] = store.openTan[i3];
        openTanA[i4 + 1] = store.openTan[i3 + 1];
        openTanA[i4 + 2] = store.openTan[i3 + 2];
        openTanA[i4 + 3] = store.meta[i4 + 3]; // phase

        pivotA[i4] = store.pivot[i3];
        pivotA[i4 + 1] = store.pivot[i3 + 1];
        pivotA[i4 + 2] = store.pivot[i3 + 2];
        pivotA[i4 + 3] = store.meta[i4 + 2]; // kind

        scatterA[i4] = store.scatterPos[i3];
        scatterA[i4 + 1] = store.scatterPos[i3 + 1];
        scatterA[i4 + 2] = store.scatterPos[i3 + 2];
        scatterA[i4 + 3] = store.extras[i4 + 1]; // sparkSeed

        heartA[i4] = store.heartPos[i3];
        heartA[i4 + 1] = store.heartPos[i3 + 1];
        heartA[i4 + 2] = store.heartPos[i3 + 2];
        heartA[i4 + 3] = store.extras[i4]; // layerT

        colorA[i4] = store.color[i3];
        colorA[i4 + 1] = store.color[i3 + 1];
        colorA[i4 + 2] = store.color[i3 + 2];
        colorA[i4 + 3] = store.extras[i4 + 2]; // windWeight
      }

      geom.setAttribute('aClosedPos', new THREE.InstancedBufferAttribute(closedPosA, 4));
      geom.setAttribute('aOpenPos', new THREE.InstancedBufferAttribute(openPosA, 4));
      geom.setAttribute('aClosedFrame', new THREE.InstancedBufferAttribute(closedFrameA, 4));
      geom.setAttribute('aOpenFrame', new THREE.InstancedBufferAttribute(openFrameA, 4));
      geom.setAttribute('aClosedTan', new THREE.InstancedBufferAttribute(closedTanA, 4));
      geom.setAttribute('aOpenTan', new THREE.InstancedBufferAttribute(openTanA, 4));
      geom.setAttribute('aPivot', new THREE.InstancedBufferAttribute(pivotA, 4));
      geom.setAttribute('aScatterPos', new THREE.InstancedBufferAttribute(scatterA, 4));
      geom.setAttribute('aHeartPos', new THREE.InstancedBufferAttribute(heartA, 4));
      geom.setAttribute('aUvRect', new THREE.InstancedBufferAttribute(new Float32Array(store.uvRect), 4));
      geom.setAttribute('aColor', new THREE.InstancedBufferAttribute(colorA, 4));
      geom.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 22);

      const mat = new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        transparent: opts.isAmbient,
        depthTest: true,
        depthWrite: !opts.isAmbient,
        uniforms: {
          uAtlas: { value: atlas.texture },
          uTime: { value: 0 },
          uGather: { value: 0 },
          uBloom: { value: 0 },
          uFalling: { value: 0 },
          uBurst: { value: 0 },
          uHeart: { value: 0 },
          uWind: { value: reducedMotion ? 0.14 : 1.0 },
          uDofStrength: { value: 0 },
          uFocusDist: { value: 2.2 },
          uHeartColor: { value: new THREE.Color(CONFIG.colors.heartGlow) },
          uLipColor: { value: new THREE.Color(CONFIG.colors.petalLip) },
          uBrightColor: { value: new THREE.Color(CONFIG.colors.petalBright) },
          uReduced: { value: reducedMotion ? 1.0 : 0.0 },
          uIsAmbient: { value: opts.isAmbient ? 1.0 : 0.0 },
        },
        vertexShader: /* glsl */ `
          attribute vec4 aClosedPos;   // xyz=pos, w=openDelay
          attribute vec4 aOpenPos;     // xyz=pos, w=ao
          attribute vec4 aClosedFrame; // xyz=norm, w=size
          attribute vec4 aOpenFrame;   // xyz=norm, w=aspect
          attribute vec4 aClosedTan;   // xyz=tan, w=curv
          attribute vec4 aOpenTan;     // xyz=tan, w=phase
          attribute vec4 aPivot;       // xyz=pivot, w=kind
          attribute vec4 aScatterPos;  // xyz=scatterPos, w=sparkSeed
          attribute vec4 aHeartPos;    // xyz=heartPos, w=layerT
          attribute vec4 aUvRect;      // u0, v0, uSize, vSize
          attribute vec4 aColor;       // rgb=color, w=windWeight

          uniform float uTime;
          uniform float uGather;
          uniform float uBloom;
          uniform float uFalling;
          uniform float uBurst;
          uniform float uHeart;
          uniform float uWind;
          uniform float uDofStrength;
          uniform float uFocusDist;
          uniform vec3 uHeartColor;
          uniform vec3 uLipColor;
          uniform vec3 uBrightColor;
          uniform float uReduced;
          uniform float uIsAmbient;

          varying vec2 vUv;
          varying vec3 vColor;
          varying float vAlpha;
          varying float vBlur;
          varying float vGlow;

          float easeInOutCubic(float t) {
            float inv = -2.0 * t + 2.0;
            return t < 0.5 ? 4.0 * t * t * t : 1.0 - (inv * inv * inv) * 0.5;
          }

          mat2 rot2(float a) {
            float c = cos(a);
            float s = sin(a);
            return mat2(c, -s, s, c);
          }

          void main() {
            float openDelay = aClosedPos.w;
            float ao = aOpenPos.w;
            float aSize = aClosedFrame.w;
            float aAspect = aOpenFrame.w;
            float aCurv = aClosedTan.w;
            float phase = aOpenTan.w;
            float kind = aPivot.w;
            float sparkSeed = aScatterPos.w;
            float layerT = aHeartPos.w;
            float windWeight = aColor.w;
            float burstSpeed = 0.72 + fract(sparkSeed * 7.31) * 1.32;

            float localBloom = clamp((uBloom - openDelay) / max(0.001, 1.0 - openDelay), 0.0, 1.0);
            localBloom = easeInOutCubic(localBloom);

            // Smooth arc-like unfolding of the goblet rose petals
            vec3 targetRosePos = mix(aClosedPos.xyz, aOpenPos.xyz, localBloom);
            if (kind < 0.5 || (kind > 0.8 && kind < 1.5)) {
              vec3 v0 = aClosedPos.xyz - aPivot.xyz;
              vec3 v1 = aOpenPos.xyz - aPivot.xyz;
              vec3 dm = mix(v0, v1, localBloom);
              float dl = length(dm);
              if (dl > 0.0001) {
                targetRosePos = aPivot.xyz + normalize(dm) * mix(length(v0), length(v1), localBloom);
              }
            }

            vec3 surfNorm = normalize(mix(aClosedFrame.xyz, aOpenFrame.xyz, localBloom) + vec3(0.0, 0.0001, 0.0));
            vec3 rawTan = normalize(mix(aClosedTan.xyz, aOpenTan.xyz, localBloom) + vec3(0.0001, 0.0, 0.0));
            vec3 surfBit = normalize(cross(surfNorm, rawTan) + vec3(0.0, 0.0001, 0.0));
            vec3 surfTan = normalize(cross(surfBit, surfNorm) + vec3(0.0, 0.0001, 0.0));

            // Gathering vortex from stardust darkness -> closed bud
            float gStagger = clamp((uGather - sparkSeed * 0.24) / 0.76, 0.0, 1.0);
            float gEase = easeInOutCubic(gStagger);
            vec3 scatterDrift = aScatterPos.xyz + vec3(
              sin(uTime * 0.35 + phase) * 0.38,
              cos(uTime * 0.28 + phase * 1.3) * 0.32,
              sin(uTime * 0.31 + phase * 0.7) * 0.38
            ) * (1.0 - 0.65 * uReduced);

            float swirlAngle = (1.0 - gEase) * (1.5 + sparkSeed * 2.0) * (1.0 - uReduced * 0.85);
            vec3 pos = mix(scatterDrift, targetRosePos, gEase);
            pos.xz = rot2(swirlAngle * (1.0 - gEase)) * pos.xz;

            float extraAlpha = 1.0;
            if (kind > 2.5 && kind < 3.5) {
              float fallSpan = 8.4;
              float speed = (0.32 + sparkSeed * 0.38) * (1.0 - 0.75 * uReduced);
              float fallY = mod(aOpenPos.y + 4.4 - uTime * speed + phase * 2.0, fallSpan) - 4.0;
              float driftX = sin(uTime * 0.68 + phase) * (0.55 + sparkSeed * 0.55);
              float driftZ = cos(uTime * 0.52 + phase * 1.2) * (0.55 + sparkSeed * 0.55);
              pos = mix(scatterDrift, vec3(aOpenPos.x + driftX, fallY, aOpenPos.z + driftZ), clamp(uGather, 0.0, 1.0));
              float edgeFade = smoothstep(-4.0, -2.4, fallY) * (1.0 - smoothstep(3.0, 4.4, fallY));
              extraAlpha = mix(0.18, 0.44 * edgeFade, uFalling);
            } else if (kind > 3.5) {
              float twinkle = 0.48 + 0.52 * sin(uTime * (1.2 + sparkSeed * 1.6) + phase);
              pos = scatterDrift * mix(1.0, 1.08, uGather);
              extraAlpha = mix(0.72, 0.28, uGather) * twinkle;
            } else {
              float swayX = sin(uTime * 0.95 + pos.y * 0.45 + phase * 0.15) * 0.075 * windWeight * uWind * gEase;
              float swayZ = cos(uTime * 0.78 + pos.x * 0.55 + phase * 0.12) * 0.055 * windWeight * uWind * gEase;
              pos.x += swayX;
              pos.z += swayZ;
              pos.y += cos(uTime * 0.85 + phase * 0.15) * 0.016 * windWeight * uWind * gEase;
            }

            // Celebration burst -> beating 3D character heart
            vec3 burstRaw = pos - vec3(0.0, 0.45, 0.0) + vec3(sin(phase), cos(phase * 1.7) * 0.65, cos(phase)) * 0.45;
            vec3 burstDir = normalize(burstRaw + vec3(0.0001, 0.0002, 0.0001));
            vec3 burstOffset = burstDir * uBurst * (1.8 + burstSpeed * 2.4);
            burstOffset.xz = rot2(uBurst * (0.85 + sparkSeed * 1.1)) * burstOffset.xz;

            float beat = 1.0 + (sin(uTime * 3.1) * 0.032 + max(0.0, sin(uTime * 6.2)) * 0.018) * (1.0 - 0.7 * uReduced);
            vec3 heartTarget = aHeartPos.xyz;
            heartTarget.xy *= beat;
            heartTarget.xz = rot2(sin(uTime * 0.40) * 0.14 * (1.0 - 0.7 * uReduced)) * heartTarget.xz;

            float hEase = easeInOutCubic(clamp((uHeart - sparkSeed * 0.16) / 0.84, 0.0, 1.0));
            pos = mix(pos + burstOffset, heartTarget, hEase);

            vec4 mvCenter = modelViewMatrix * vec4(pos, 1.0);
            float viewDist = max(0.25, -mvCenter.z);
            float dofBlur = clamp(abs(viewDist - uFocusDist) * 0.28 * uDofStrength, 0.0, 1.0);

            float sizeMul = 1.0 + dofBlur * (uIsAmbient > 0.5 ? 0.55 : 0.18);
            if (kind > 3.5) sizeMul *= (0.85 + 0.3 * sin(uTime * 1.4 + phase));
            // Keep 22,000 heart phrases razor-fine & sculpted into a plush ruby-to-rose beating heart
            sizeMul *= mix(1.0, 0.56, hEase);

            float asp = clamp(aAspect, 0.80, 5.4);
            vec2 quadLocal = vec2(position.x * aSize * asp, position.y * aSize) * sizeMul;

            // Blend seamlessly between camera-facing billboard (Darkness/Ambient/Heart)
            // and curved SURFACE-ALIGNED tangent embroidery (Rose!)
            float billboardMix = uIsAmbient > 0.5 ? 1.0 : max(1.0 - smoothstep(0.35, 0.88, gEase), hEase);
            vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
            vec3 camUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);

            // Inner petal faces are seen from behind: mirror the baseline so words never read backwards
            float faceSide = dot(normalMatrix * surfNorm, -mvCenter.xyz) < 0.0 ? -1.0 : 1.0;

            vec3 localOffsetSurf = surfTan * quadLocal.x * faceSide + surfBit * quadLocal.y
              - surfNorm * (quadLocal.x * quadLocal.x * aCurv);
            vec2 billXY = quadLocal;
            if (kind > 2.5 && kind < 3.5) {
              billXY = rot2(sin(uTime * 0.85 + phase) * 0.55) * billXY;
            }
            vec3 localOffsetBill = camRight * billXY.x + camUp * billXY.y;

            vec3 worldPos = pos + mix(localOffsetSurf, localOffsetBill, billboardMix);
            vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
            gl_Position = projectionMatrix * mvPos;

            vUv = aUvRect.xy + uv * aUvRect.zw;

            // Luxury dual-tone studio lighting + warm subsurface scattering through curved lips
            vec3 viewDir = normalize(-mvCenter.xyz);
            vec3 viewN = normalize(normalMatrix * surfNorm);
            vec3 keyLight = normalize(vec3(0.55, 0.80, 0.52));
            vec3 rimLight = normalize(vec3(-0.68, 0.38, -0.65));

            float diff = clamp(dot(viewN, keyLight) * 0.5 + 0.5, 0.0, 1.0);
            float ndotv = clamp(abs(dot(viewN, viewDir)), 0.0, 1.0);
            float rim = pow(max(0.0001, 1.0 - ndotv), 2.4) * 0.45;
            float sss = pow(max(0.0001, dot(viewDir, -keyLight)), 2.5) * 0.24;
            float back = max(0.0, dot(viewN, rimLight)) * 0.26;

            vec3 litColor = aColor.rgb;
            if (kind < 0.5) {
              litColor = aColor.rgb * (0.58 + 0.58 * diff) * mix(0.58, 1.10, ao);
              litColor += uBrightColor * (rim * 0.38 + sss + back * 0.22) * ao;
            } else if (kind > 1.5 && kind < 2.5) {
              litColor = aColor.rgb * 1.08;
            } else if (kind > 0.8 && kind < 1.5) {
              litColor = aColor.rgb * (0.64 + 0.52 * diff) * mix(0.65, 1.08, ao);
            } else {
              litColor = aColor.rgb * 0.92;
            }

            // Rich 3D velvet ruby-to-rose shading on the sculpted Celebration Heart!
            float heartDepth = clamp((aHeartPos.z + 0.65) / 1.30, 0.0, 1.0);
            float heartNormX = aHeartPos.x * 0.48;
            float heartNormY = (aHeartPos.y - 0.52) * 0.54;
            float heartRad = length(vec2(heartNormX, heartNormY));
            float heartRim = smoothstep(0.62, 1.05, heartRad);
            vec3 heartBase = mix(vec3(0.32, 0.02, 0.10), uHeartColor, 0.35 + heartDepth * 0.65);
            vec3 heartTint = mix(heartBase, uLipColor, heartRim * 0.58 + clamp((aHeartPos.y - 0.5) * 0.25, 0.0, 0.28) + uBurst * 0.22);
            litColor = mix(litColor, kind > 3.5 ? uLipColor * 0.78 : heartTint, hEase);

            vColor = litColor;
            vGlow = hEase * (0.14 + heartRim * 0.16) + uBurst * 0.32;
            vBlur = dofBlur;

            // Fade floating ambient phrases softly if they drift too close to the lens
            float nearFade = uIsAmbient > 0.5
              ? smoothstep(1.8, 3.8, viewDist)
              : smoothstep(0.24, 0.72, viewDist);
            vAlpha = (uIsAmbient > 0.5 ? extraAlpha : 1.0) * nearFade * (uIsAmbient > 0.5 ? (1.0 - dofBlur * 0.38) : 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uAtlas;
          uniform float uIsAmbient;

          varying vec2 vUv;
          varying vec3 vColor;
          varying float vAlpha;
          varying float vBlur;
          varying float vGlow;

          void main() {
            vec4 tex = texture2D(uAtlas, vUv);
            vec3 col = vColor * (1.0 + vGlow * 0.20);

            if (uIsAmbient < 0.5) {
              // Crisp depth-occluding sculptural typography (ZERO X-ray ghosting across petals!)
              float a = smoothstep(0.24, 0.52, tex.a) * vAlpha;
              if (a < 0.36) discard;
              gl_FragColor = vec4(col, 1.0);
            } else {
              // Soft translucent atmospheric falling petals & stardust
              float edge = mix(0.12, 0.02, vBlur);
              float a = smoothstep(edge, 0.54, tex.a) * vAlpha;
              if (a < 0.015) discard;
              gl_FragColor = vec4(col, a);
            }
          }
        `,
      });

      const mesh = new THREE.Mesh(geom, mat);
      mesh.frustumCulled = false;
      scene.add(mesh);
      return { mesh, mat, count };
    }

    /* =====================================================================
       PURE-CODE 3D COUPLE PROPOSAL SCENE (Boy Kneeling + Girl in Purple/Pink Saree)
       ===================================================================== */
    function createSareeTexture(): THREE.CanvasTexture {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 1024;
      const ctx = c.getContext('2d')!;

      // Vibrant lotus/candy pink silk body matching the reference photo
      const bodyGrad = ctx.createLinearGradient(0, 190, 0, 1024);
      bodyGrad.addColorStop(0.0, '#ff7eb8');
      bodyGrad.addColorStop(0.45, '#f85da6');
      bodyGrad.addColorStop(1.0, '#e2438f');
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(0, 0, 1024, 1024);

      // Subtle silky woven sheen lines across the pink body
      ctx.fillStyle = 'rgba(255, 224, 238, 0.08)';
      for (let y = 190; y < 1024; y += 6) {
        ctx.fillRect(0, y, 1024, 2);
      }

      // Soft warm peach-salmon woven border band at top (matching photo's shoulder border!)
      const topBorder = ctx.createLinearGradient(0, 0, 0, 210);
      topBorder.addColorStop(0.0, '#ffc7ab');
      topBorder.addColorStop(0.32, '#ffb395');
      topBorder.addColorStop(0.68, '#ffa296');
      topBorder.addColorStop(1.0, '#ff8da8');
      ctx.fillStyle = topBorder;
      ctx.fillRect(0, 0, 1024, 210);

      // Delicate cream-peach silk border pinstripes
      ctx.fillStyle = 'rgba(255, 240, 224, 0.35)';
      [26, 68, 128, 174].forEach((y, idx) => {
        ctx.fillRect(0, y, 1024, idx % 2 === 0 ? 5 : 10);
      });

      // Shimmering antique-gold woven border piping separating peach border from pink body
      const pipe = ctx.createLinearGradient(0, 200, 0, 224);
      pipe.addColorStop(0.0, '#f2cf88');
      pipe.addColorStop(0.5, '#ffe4a8');
      pipe.addColorStop(1.0, '#d8a454');
      ctx.fillStyle = pipe;
      ctx.fillRect(0, 202, 1024, 16);

      // Signature bold undulating woven antique-gold wave ribbons (exact match to photo!)
      const drawGoldRosette = (rx: number, ry: number, radius: number) => {
        ctx.save();
        ctx.translate(rx, ry);
        ctx.fillStyle = 'rgba(244, 204, 128, 0.72)';
        for (let p = 0; p < 6; p++) {
          const a = (p / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * radius * 0.62, Math.sin(a) * radius * 0.62, radius * 0.44, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(255, 232, 172, 0.88)';
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      for (let row = 286; row < 930; row += 126) {
        // Broad soft antique-gold woven wave band (feathered outer + shimmering inner)
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let x = 0; x <= 1024; x += 8) {
          const y = row + Math.sin((x / 1024) * Math.PI * 6) * 26;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(232, 184, 102, 0.56)';
        ctx.lineWidth = 34;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 224, 152, 0.52)';
        ctx.lineWidth = 14;
        ctx.stroke();

        // Woven fine edge zig/bead shimmer inside each gold wave band
        ctx.fillStyle = 'rgba(255, 236, 186, 0.58)';
        for (let x = 16; x < 1024; x += 28) {
          const y = row + Math.sin((x / 1024) * Math.PI * 6) * 26;
          ctx.beginPath();
          ctx.arc(x, y, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Delicate gold floral rosette medallions (buti) nestled between every wave trough
        for (let i = 0; i < 6; i++) {
          const rx = i * 170 + (Math.floor(row / 126) % 2) * 85 + 42;
          const ry = row + 63 + Math.cos((rx / 1024) * Math.PI * 6) * 10;
          if (ry < 930) {
            drawGoldRosette(rx, ry, 13);
            drawGoldRosette((rx + 85) % 1024, ry - 4, 6.5);
          }
        }
      }

      // Rich antique-gold & peach zari bottom hem border
      const hemGrad = ctx.createLinearGradient(0, 932, 0, 1024);
      hemGrad.addColorStop(0.0, '#e2aa54');
      hemGrad.addColorStop(0.28, '#ffe5a8');
      hemGrad.addColorStop(0.55, '#ffb498');
      hemGrad.addColorStop(0.82, '#f0bf68');
      hemGrad.addColorStop(1.0, '#b87c2c');
      ctx.fillStyle = hemGrad;
      ctx.fillRect(0, 934, 1024, 90);
      ctx.fillStyle = '#c83276';
      for (let x = 16; x < 1024; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, 978);
        ctx.lineTo(x + 12, 958);
        ctx.lineTo(x + 24, 978);
        ctx.lineTo(x + 12, 998);
        ctx.closePath();
        ctx.fill();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = 4;
      return tex;
    }

    function createFaceTexture({ isGirl }: { isGirl: boolean }): THREE.CanvasTexture {
      // 2:1 canvas matches the sphere's wrap, so features keep their true shape
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 512;
      const ctx = c.getContext('2d')!;
      const cx = 512,
        eyeY = 254,
        lipY = 335;
      const path = (
        d: () => void,
        fill?: string | CanvasGradient | null,
        stroke?: string | null,
        w?: number
      ) => {
        ctx.beginPath();
        d();
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = w || 1;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      };
      const glow = (x: number, y: number, r: number, rgb: string, a: number) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${rgb},${a})`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      };

      if (isGirl) {
        // ---- EXPRESSIVE SHOUJO ANIME FACE MATCHING THE REFERENCE PHOTO ----
        // Warm fair-peach luminous anime complexion with soft cel gradients
        const skinGrad = ctx.createRadialGradient(cx, 258, 30, cx, 268, 255);
        skinGrad.addColorStop(0.0, '#ffe4cf');
        skinGrad.addColorStop(0.55, '#f8cdb1');
        skinGrad.addColorStop(1.0, '#ebb698');
        ctx.fillStyle = skinGrad;
        ctx.fillRect(0, 0, 1024, 512);

        // Soft top-forehead & nose-bridge anime light pools
        glow(cx, 206, 95, '255,244,236', 0.55);
        glow(cx, 294, 14, '255,248,244', 0.65);

        // Soft rosy anime blush ovals + subtle delicate blush shimmer ticks
        [-1, 1].forEach((s) => {
          const bx = cx + s * 96;
          const by = 312;
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(s * -0.1);
          ctx.scale(1.45, 0.72);
          glow(0, 0, 36, '248,108,142', 0.38);
          ctx.restore();
          ctx.strokeStyle = 'rgba(235, 82, 120, 0.30)';
          ctx.lineWidth = 2.0;
          ctx.lineCap = 'round';
          [-12, 0, 12].forEach((ox) => {
            ctx.beginPath();
            ctx.moveTo(bx + ox - 3, by + 5);
            ctx.lineTo(bx + ox + 4, by - 5);
            ctx.stroke();
          });
        });

        // Iconic large expressive dark anime eyes with photo's winged liner & warm chestnut catchlights
        const aEyeY = 262;
        [-1, 1].forEach((s) => {
          const ex = cx + s * 68;
          const P = (dx: number, dy: number): [number, number] => [ex + s * dx, aEyeY + dy];

          // Soft peach-terracotta eyeshadow wash matching photo
          glow(ex + s * 4, aEyeY - 22, 46, '198,108,96', 0.34);

          // Large rounded-almond anime sclera
          const eyeShape = () => {
            ctx.moveTo(...P(-34, 6));
            ctx.bezierCurveTo(...P(-24, -30), ...P(22, -32), ...P(38, -8));
            ctx.bezierCurveTo(...P(34, 24), ...P(-16, 28), ...P(-34, 6));
            ctx.closePath();
          };
          path(eyeShape, '#fffcfa');

          ctx.save();
          path(eyeShape);
          ctx.clip();

          // Soft lilac-pink upper sclera shadow (signature anime polish!)
          const scleraShade = ctx.createLinearGradient(ex, aEyeY - 32, ex, aEyeY - 4);
          scleraShade.addColorStop(0, 'rgba(182, 152, 178, 0.42)');
          scleraShade.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = scleraShade;
          ctx.fillRect(ex - 48, aEyeY - 38, 96, 40);

          // Tall glossy dark-espresso anime iris with glowing warm amber-chestnut lower bounce
          const irisRx = 23.5;
          const irisRy = 27.5;
          const irisY = aEyeY + 2;
          const irisGrad = ctx.createLinearGradient(ex, irisY - irisRy, ex, irisY + irisRy);
          irisGrad.addColorStop(0.0, '#140706');
          irisGrad.addColorStop(0.45, '#2b120d');
          irisGrad.addColorStop(0.76, '#6e3422');
          irisGrad.addColorStop(1.0, '#c87852');
          ctx.beginPath();
          ctx.ellipse(ex, irisY, irisRx, irisRy, 0, 0, Math.PI * 2);
          ctx.fillStyle = irisGrad;
          ctx.fill();

          // Subtle luminous warm crescent at lower iris
          ctx.beginPath();
          ctx.ellipse(ex, irisY + 12, irisRx * 0.68, irisRy * 0.34, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 198, 162, 0.48)';
          ctx.fill();

          // Deep velvety pupil
          ctx.beginPath();
          ctx.ellipse(ex, irisY - 1, 10.5, 13.5, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#090303';
          ctx.fill();

          // Crisp anime dual starlight catchlights + soft blush reflection dot
          ctx.save();
          ctx.translate(ex - 8, irisY - 10);
          ctx.rotate(-0.35);
          ctx.beginPath();
          ctx.ellipse(0, 0, 7.6, 5.8, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.restore();

          ctx.beginPath();
          ctx.arc(ex + 9, irisY + 9, 3.6, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 250, 252, 0.96)';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(ex + 12, irisY - 9, 2.1, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 224, 238, 0.88)';
          ctx.fill();

          ctx.restore();

          // Bold tapered glossy anime upper lash arch + signature upturned wing!
          path(() => {
            ctx.moveTo(...P(-36, 8));
            ctx.bezierCurveTo(...P(-24, -33), ...P(22, -35), ...P(40, -9));
            ctx.quadraticCurveTo(...P(47, -14), ...P(53, -24));
            ctx.quadraticCurveTo(...P(43, -4), ...P(36, 0));
            ctx.bezierCurveTo(...P(18, -22), ...P(-20, -21), ...P(-34, 6));
            ctx.closePath();
          }, '#17090b');

          // Dainty outer anime corner eyelashes
          [
            [24, -24, 34, -36],
            [35, -17, 46, -28],
            [10, -28, 15, -39],
          ].forEach(([a, b, d, e]) =>
            path(
              () => {
                ctx.moveTo(...P(a, b));
                ctx.lineTo(...P(d, e));
              },
              null,
              '#17090b',
              3.0
            )
          );

          // Whisper-soft lower lid line & crease line
          path(
            () => {
              ctx.moveTo(...P(-22, 22));
              ctx.quadraticCurveTo(...P(4, 28), ...P(28, 18));
            },
            null,
            'rgba(72, 32, 36, 0.55)',
            2.8
          );
          path(
            () => {
              ctx.moveTo(...P(-24, -32));
              ctx.quadraticCurveTo(...P(4, -44), ...P(32, -28));
            },
            null,
            'rgba(130, 68, 56, 0.36)',
            2.4
          );

          // Softly arched tapered eyebrows matching her photo
          path(() => {
            ctx.moveTo(...P(-31, -40));
            ctx.quadraticCurveTo(...P(10, -64), ...P(46, -42));
            ctx.quadraticCurveTo(...P(10, -55), ...P(-31, -33));
            ctx.closePath();
          }, '#2e1918');
        });

        // Tiny delicate forehead bindi (exact match to photo!)
        path(() => ctx.arc(cx, 198, 4.2, 0, Math.PI * 2), '#47141d');
        path(() => ctx.arc(cx - 1.2, 196.8, 1.3, 0, Math.PI * 2), 'rgba(255,232,238,0.65)');

        // Minimalist dainty anime nose (tiny shadow tip + soft glow speck)
        path(
          () => {
            ctx.moveTo(cx - 4, 304);
            ctx.quadraticCurveTo(cx, 309, cx + 5, 304);
          },
          null,
          'rgba(168, 92, 78, 0.55)',
          2.8
        );
        path(() => ctx.ellipse(cx - 1, 297, 3.0, 1.8, 0, 0, Math.PI * 2), 'rgba(255, 250, 246, 0.8)');

        // Sweet crimson-rose anime smiling lips matching her photo's lip shade!
        const aLipY = 342;
        path(() => {
          ctx.moveTo(cx - 32, aLipY - 2);
          ctx.quadraticCurveTo(cx - 13, aLipY - 14, cx, aLipY - 6);
          ctx.quadraticCurveTo(cx + 13, aLipY - 14, cx + 32, aLipY - 2);
          ctx.quadraticCurveTo(cx, aLipY + 5, cx - 32, aLipY - 2);
          ctx.closePath();
        }, '#d6305c');
        path(() => {
          ctx.moveTo(cx - 30, aLipY - 2);
          ctx.quadraticCurveTo(cx, aLipY + 6, cx + 30, aLipY - 2);
          ctx.quadraticCurveTo(cx, aLipY + 26, cx - 30, aLipY - 2);
          ctx.closePath();
        }, '#ee5a80');
        path(
          () => {
            ctx.moveTo(cx - 32, aLipY - 2);
            ctx.quadraticCurveTo(cx, aLipY + 7, cx + 32, aLipY - 2);
          },
          null,
          '#8a1637',
          2.4
        );
        // Glossy anime lower-lip shimmer
        glow(cx - 5, aLipY + 9, 11, '255,232,240', 0.88);
      } else {
        // ---- BOY FACE (unchanged warm painterly look) ----
        ctx.fillStyle = '#dea682';
        ctx.fillRect(0, 0, 1024, 512);
        glow(cx, 215, 90, '255,236,220', 0.45);
        [-1, 1].forEach((s) => glow(cx + s * 88, 302, 46, '232,90,110', 0.14));
        glow(cx, 372, 100, '60,38,30', 0.22);

        [-1, 1].forEach((s) => {
          const x = cx + s * 63;
          const P = (dx: number, dy: number): [number, number] => [x + s * dx, eyeY + dy];
          const almond = () => {
            ctx.moveTo(...P(-29, 4));
            ctx.bezierCurveTo(...P(-16, -18), ...P(16, -20), ...P(32, -6));
            ctx.bezierCurveTo(...P(17, 13), ...P(-13, 15), ...P(-29, 4));
          };
          path(almond, '#fffaf7');
          ctx.save();
          path(almond);
          ctx.clip();
          const iris = ctx.createRadialGradient(x, eyeY + 2, 2, x, eyeY - 1, 16);
          iris.addColorStop(0, '#7a4526');
          iris.addColorStop(1, '#2a140c');
          path(() => ctx.arc(x, eyeY - 1, 15.5, 0, Math.PI * 2), iris);
          path(() => ctx.arc(x, eyeY - 1, 7.5, 0, Math.PI * 2), '#0b0503');
          path(() => ctx.arc(x - 5, eyeY - 7, 4.2, 0, Math.PI * 2), '#ffffff');
          path(() => ctx.arc(x + 5, eyeY + 4, 2, 0, Math.PI * 2), 'rgba(255,255,255,0.75)');
          ctx.restore();
          path(
            () => {
              ctx.moveTo(...P(-29, 4));
              ctx.bezierCurveTo(...P(-16, -18), ...P(16, -20), ...P(32, -6));
            },
            null,
            '#1a0b0d',
            4.5
          );
          path(
            () => {
              ctx.moveTo(...P(-22, -18));
              ctx.quadraticCurveTo(...P(4, -29), ...P(28, -16));
            },
            null,
            'rgba(130,70,55,0.35)',
            2.5
          );
          path(() => {
            ctx.moveTo(...P(-28, -28));
            ctx.quadraticCurveTo(...P(10, -44), ...P(42, -29));
            ctx.quadraticCurveTo(...P(10, -33), ...P(-28, -18));
          }, '#1c1210');
        });

        path(
          () => {
            ctx.moveTo(cx - 14, 293);
            ctx.quadraticCurveTo(cx, 303, cx + 14, 293);
          },
          null,
          'rgba(150,75,60,0.5)',
          3.5
        );

        const up = '#a85d55',
          low = '#bd7065';
        path(() => {
          ctx.moveTo(cx - 36, lipY - 4);
          ctx.quadraticCurveTo(cx - 15, lipY - 16, cx, lipY - 8);
          ctx.quadraticCurveTo(cx + 15, lipY - 16, cx + 36, lipY - 4);
          ctx.quadraticCurveTo(cx, lipY + 6, cx - 36, lipY - 4);
        }, up);
        path(() => {
          ctx.moveTo(cx - 36, lipY - 4);
          ctx.quadraticCurveTo(cx, lipY + 6, cx + 36, lipY - 4);
          ctx.quadraticCurveTo(cx, lipY + 22, cx - 36, lipY - 4);
        }, low);
        glow(cx - 6, lipY + 8, 12, '255,225,230', 0.3);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    }

    // Narrows the lower half of a head sphere into a soft V-shaped chin
    function createHeadGeometry(): THREE.SphereGeometry {
      const g = new THREE.SphereGeometry(0.32, isWeakDevice ? 32 : 48, isWeakDevice ? 24 : 40);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const k = Math.max(0, -p.getY(i) / 0.32);
        const narrow = 1 - 0.26 * k * k;
        p.setXYZ(i, p.getX(i) * narrow, p.getY(i), p.getZ(i) * narrow);
      }
      g.computeVertexNormals();
      return g;
    }

    function createTerraceFloorTexture(): THREE.CanvasTexture {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d')!;
      const g = ctx.createRadialGradient(256, 256, 12, 256, 256, 256);
      g.addColorStop(0.0, '#3d122c');
      g.addColorStop(0.32, '#1c0a19');
      g.addColorStop(0.75, '#0b040c');
      g.addColorStop(1.0, '#040105');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);

      // Subtle curved garden stone tile rings
      ctx.strokeStyle = 'rgba(255, 195, 220, 0.08)';
      ctx.lineWidth = 1.5;
      for (let r = 48; r < 248; r += 36) {
        ctx.beginPath();
        ctx.arc(256, 256, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(256 + Math.cos(a) * 48, 256 + Math.sin(a) * 48);
        ctx.lineTo(256 + Math.cos(a) * 248, 256 + Math.sin(a) * 248);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    // Repeating proposal for the idle screens: stand, kneel, offer, hold, rise
    function proposalLoop(time: number): number {
      const c = time % 11;
      return smootherstep(0.6, 4.2, c) * (1 - smootherstep(9.4, 11.0, c));
    }

    // Connected two-bone arm: shoulder, elbow and hand always stay joined
    function makeArm(
      parent: THREE.Object3D,
      shoulder: THREE.Vector3,
      o: {
        len: [number, number];
        r: [number, number, number];
        hand: number;
        upper: THREE.Material;
        fore: THREE.Material;
        skin: THREE.Material;
      }
    ) {
      const up = new THREE.Vector3(0, 1, 0);
      const part = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
        const m = new THREE.Mesh(geo, mat);
        parent.add(m);
        return m;
      };
      const ball = (r: number, mat: THREE.Material) => part(new THREE.SphereGeometry(r, 16, 14), mat);
      const upper = part(new THREE.CylinderGeometry(o.r[1], o.r[0], 1, 16), o.upper);
      const fore = part(new THREE.CylinderGeometry(o.r[2], o.r[1], 1, 16), o.fore);
      ball(o.r[0] * 1.08, o.upper).position.copy(shoulder);
      const elbowBall = ball(o.r[1], o.fore);
      const hand = new THREE.Group();
      parent.add(hand);
      const palm = new THREE.Mesh(new THREE.SphereGeometry(o.hand, 16, 14), o.skin);
      palm.scale.set(0.8, 1.35, 0.6);
      palm.position.y = o.hand * 0.6;
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(o.hand * 0.28, o.hand * 0.6, 4, 8), o.skin);
      thumb.position.set(o.hand * 0.7, o.hand * 0.4, 0);
      thumb.rotation.z = -0.7;
      hand.add(palm, thumb);
      const dir = new THREE.Vector3(),
        perp = new THREE.Vector3(),
        elbow = new THREE.Vector3(),
        wrist = new THREE.Vector3();
      const span = (mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
        perp.subVectors(b, a);
        const len = perp.length();
        mesh.position.addVectors(a, b).multiplyScalar(0.5);
        mesh.scale.y = len;
        mesh.quaternion.setFromUnitVectors(up, perp.divideScalar(len));
      };
      return {
        hand,
        reach(target: THREE.Vector3, pole: THREE.Vector3) {
          const [a, b] = o.len;
          dir.subVectors(target, shoulder);
          const d = Math.min(a + b - 0.01, Math.max(Math.abs(a - b) + 0.01, dir.length()));
          dir.normalize();
          const x = (a * a - b * b + d * d) / (2 * d);
          perp.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
          elbow.copy(shoulder).addScaledVector(dir, x).addScaledVector(perp, Math.sqrt(Math.max(0, a * a - x * x)));
          wrist.copy(shoulder).addScaledVector(dir, d);
          span(upper, shoulder, elbow);
          span(fore, elbow, wrist);
          elbowBall.position.copy(elbow);
          hand.position.copy(wrist);
          hand.quaternion.copy(fore.quaternion);
        },
      };
    }

    // Ears and nose so the heads read as faces from any angle
    function addFeatures(head: THREE.Object3D, skin: THREE.Material) {
      [-0.29, 0.29].forEach((x) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), skin);
        ear.scale.set(0.5, 1.1, 0.8);
        ear.position.set(x, -0.02, 0);
        head.add(ear);
      });
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), skin);
      nose.scale.set(0.5, 0.85, 0.55);
      nose.position.set(0, -0.06, 0.295);
      head.add(nose);
    }

    function buildProposalCouple(targetScene: THREE.Scene) {
      const floorY = -3.82;
      const root = new THREE.Group();
      root.position.set(0, 0, 0);

      // Romantic twilight three-point + rose bounce lighting
      const hemi = new THREE.HemisphereLight(0xf6c2e4, 0x1a0820, 0.95);
      root.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffdfb8, 1.35);
      keyLight.position.set(3.8, 5.2, 5.8);
      root.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xb288ff, 0.95);
      rimLight.position.set(-4.5, 4.0, -4.2);
      root.add(rimLight);

      // Rosy glowing point light radiating softly from the blooming rose onto both faces!
      const roseGlowLight = new THREE.PointLight(0xff5b98, 2.8, 9.5, 1.7);
      roseGlowLight.position.set(-0.08, -1.05, 0.55);
      root.add(roseGlowLight);

      // Soft light from the camera side so both faces are visible
      const faceLight = new THREE.DirectionalLight(0xffe6dc, 0.85);
      faceLight.position.set(0.4, 0.6, 6);
      root.add(faceLight);

      // Dark reflective stone terrace floor
      const floorTex = createTerraceFloorTexture();
      const floorMat = new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.42,
        metalness: 0.18,
        transparent: true,
        opacity: 0.92,
      });
      const floor = new THREE.Mesh(new THREE.CircleGeometry(7.2, 48), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = floorY;
      root.add(floor);

      // Curved garden balustrade silhouette framing the fairy lights
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x1a1120, roughness: 0.85, metalness: 0.08 });
      const balGroup = new THREE.Group();
      const balR = 5.4;
      for (let i = 0; i <= 14; i++) {
        const a = lerp(Math.PI * 1.14, Math.PI * 1.86, i / 14);
        const px = Math.cos(a) * balR;
        const pz = Math.sin(a) * balR;
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(i === 0 || i === 14 ? 0.17 : 0.075, i === 0 || i === 14 ? 0.2 : 0.095, 1.42, 12),
          stoneMat
        );
        post.position.set(px, floorY + 0.71, pz);
        balGroup.add(post);
      }
      const railCurvePts: THREE.Vector3[] = [];
      for (let i = 0; i <= 24; i++) {
        const a = lerp(Math.PI * 1.14, Math.PI * 1.86, i / 24);
        railCurvePts.push(new THREE.Vector3(Math.cos(a) * balR, floorY + 1.44, Math.sin(a) * balR));
      }
      const rail = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railCurvePts), 36, 0.12, 10, false),
        stoneMat
      );
      balGroup.add(rail);
      root.add(balGroup);

      // Warm golden bokeh fairy-light garlands arcing across the background
      const fairyCount = 68;
      const fairyPos = new Float32Array(fairyCount * 3);
      for (let i = 0; i < fairyCount; i++) {
        const strand = i < 34 ? 0 : 1;
        const t = (i % 34) / 33;
        const a = lerp(Math.PI * 1.10, Math.PI * 1.90, t);
        const r = balR + (strand === 0 ? 0.45 : 1.05);
        const baseH = strand === 0 ? 2.85 : 4.25;
        const sag = Math.sin(t * Math.PI * 3) * 0.42;
        fairyPos[i * 3] = Math.cos(a) * r;
        fairyPos[i * 3 + 1] = floorY + baseH - Math.abs(sag);
        fairyPos[i * 3 + 2] = Math.sin(a) * r;
      }
      const fairyGeo = new THREE.BufferGeometry();
      fairyGeo.setAttribute('position', new THREE.BufferAttribute(fairyPos, 3));
      const fairyTexCanvas = document.createElement('canvas');
      fairyTexCanvas.width = 64;
      fairyTexCanvas.height = 64;
      const fctx = fairyTexCanvas.getContext('2d')!;
      const fg = fctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      fg.addColorStop(0, 'rgba(255, 244, 206, 1.0)');
      fg.addColorStop(0.35, 'rgba(255, 198, 128, 0.65)');
      fg.addColorStop(1, 'rgba(255, 160, 90, 0)');
      fctx.fillStyle = fg;
      fctx.fillRect(0, 0, 64, 64);
      const fairyTex = new THREE.CanvasTexture(fairyTexCanvas);
      const fairyMat = new THREE.PointsMaterial({
        map: fairyTex,
        size: 0.48,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.86,
      });
      const fairies = new THREE.Points(fairyGeo, fairyMat);
      root.add(fairies);

      /* ---------- ROMANTIC CANDLELIT PILLAR LANTERNS ---------- */
      const lanternLights: { light: THREE.PointLight; phase: number }[] = [];
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x1a121c, roughness: 0.45, metalness: 0.72 });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xffe6a8 });
      const glassLanternMat = new THREE.MeshStandardMaterial({
        color: 0xffd292,
        emissive: 0xffa652,
        emissiveIntensity: 0.95,
        transparent: true,
        opacity: 0.78,
        roughness: 0.18,
      });
      [Math.PI * 1.14, Math.PI * 1.86].forEach((ang, idx) => {
        const lg = new THREE.Group();
        lg.position.set(Math.cos(ang) * balR, floorY + 1.48, Math.sin(ang) * balR);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.10, 12), ironMat);
        const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.10, 0.34, 12), glassLanternMat);
        glass.position.y = 0.22;
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.14, 12), ironMat);
        cap.position.y = 0.46;
        const flame = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), flameMat);
        flame.position.y = 0.21;
        lg.add(base, glass, cap, flame);
        root.add(lg);
        const pLight = new THREE.PointLight(0xffb86c, 1.45, 7.5, 1.8);
        pLight.position.set(lg.position.x, lg.position.y + 0.32, lg.position.z + 0.22);
        root.add(pLight);
        lanternLights.push({ light: pLight, phase: idx * 2.1 });
      });

      /* ---------- SCATTERED VELVET ROSE PETALS ON TERRACE FLOOR ---------- */
      const petalRng = mulberry32(143228);
      const petalGeo = new THREE.ShapeGeometry(
        (() => {
          const sh = new THREE.Shape();
          sh.moveTo(0, -0.09);
          sh.bezierCurveTo(0.09, -0.06, 0.08, 0.07, 0, 0.095);
          sh.bezierCurveTo(-0.08, 0.07, -0.09, -0.06, 0, -0.09);
          return sh;
        })()
      );
      const floorPetalColors = [0xd41c56, 0xff5c94, 0x9b0d38, 0xff9ec2, 0xe8336e];
      const floorPetals = new THREE.InstancedMesh(
        petalGeo,
        new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.06, side: THREE.DoubleSide }),
        110
      );
      const dummy = new THREE.Object3D();
      const tmpC = new THREE.Color();
      for (let i = 0; i < 110; i++) {
        let px: number, pz: number;
        if (i < 44) {
          // Soft heart-shaped ring of petals encircling the couple!
          const t = (i / 44) * Math.PI * 2 + (petalRng() - 0.5) * 0.12;
          const sc = 0.20 + petalRng() * 0.03;
          px = 16 * Math.pow(Math.sin(t), 3) * sc;
          pz = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * sc * 0.52 + 0.1;
        } else {
          const a = petalRng() * Math.PI * 2;
          const r = 0.8 + Math.sqrt(petalRng()) * 4.8;
          px = Math.cos(a) * r;
          pz = Math.sin(a) * r;
        }
        dummy.position.set(px, floorY + 0.015 + petalRng() * 0.008, pz);
        dummy.rotation.set(-Math.PI / 2 + (petalRng() - 0.5) * 0.14, (petalRng() - 0.5) * 0.14, petalRng() * Math.PI * 2);
        const s = 0.85 + petalRng() * 1.15;
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        floorPetals.setMatrixAt(i, dummy.matrix);
        tmpC.setHex(floorPetalColors[Math.floor(petalRng() * floorPetalColors.length)]);
        floorPetals.setColorAt(i, tmpC);
      }
      floorPetals.instanceMatrix.needsUpdate = true;
      if (floorPetals.instanceColor) floorPetals.instanceColor.needsUpdate = true;
      root.add(floorPetals);

      /* ---------- 4-POINT TWINKLING DIAMOND SKY STARS ---------- */
      const starRng = mulberry32(990143);
      const starCount = 120;
      const starPos = new Float32Array(starCount * 3);
      const starAttr = new Float32Array(starCount * 3); // size, phase, tint
      for (let i = 0; i < starCount; i++) {
        const ang = lerp(Math.PI * 0.96, Math.PI * 2.04, starRng());
        const r = 9.5 + starRng() * 12.0;
        starPos[i * 3] = Math.cos(ang) * r;
        starPos[i * 3 + 1] = lerp(-0.5, 9.5, Math.pow(starRng(), 0.85));
        starPos[i * 3 + 2] = Math.sin(ang) * r - 3.5;
        starAttr[i * 3] = starRng() < 0.34 ? 18 + starRng() * 20 : 6 + starRng() * 9;
        starAttr[i * 3 + 1] = starRng() * Math.PI * 2;
        starAttr[i * 3 + 2] = starRng();
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
      starGeo.setAttribute('aStar', new THREE.BufferAttribute(starAttr, 3));
      const starMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uCelebrate: { value: 0 } },
        vertexShader: /* glsl */ `
          attribute vec3 aStar;
          uniform float uTime;
          varying float vTwinkle;
          varying float vTint;
          void main() {
            vTwinkle = 0.45 + 0.55 * sin(uTime * (1.2 + aStar.z * 1.4) + aStar.y);
            vTint = aStar.z;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = clamp(aStar.x * (0.8 + vTwinkle * 0.35) * (14.0 / max(4.0, -mv.z)), 1.5, 42.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying float vTwinkle;
          varying float vTint;
          uniform float uCelebrate;
          void main() {
            vec2 p = (gl_PointCoord - 0.5) * 2.0;
            float d = length(p);
            if (d > 1.0) discard;
            float ax = abs(p.x), ay = abs(p.y);
            float spike = pow(max(0.0, 1.0 - ax), 1.4) * exp(-ay * 9.5)
                        + pow(max(0.0, 1.0 - ay), 1.4) * exp(-ax * 9.5);
            float core = exp(-d * d * 14.0);
            float a = clamp(core * 1.2 + spike * 0.95, 0.0, 1.0) * vTwinkle * (1.0 + uCelebrate * 0.35);
            vec3 col = vTint < 0.33 ? vec3(1.0, 0.98, 1.0) : vTint < 0.66 ? vec3(1.0, 0.78, 0.92) : vec3(0.86, 0.80, 1.0);
            gl_FragColor = vec4(mix(col, vec3(1.0), core * 0.85) * a, a);
          }
        `,
      });
      root.add(new THREE.Points(starGeo, starMat));

      /* ---------- GRACEFUL PERIODIC SHOOTING STAR ---------- */
      const shootGeo = new THREE.BufferGeometry();
      const shootSegs = 24;
      const shootPos = new Float32Array(shootSegs * 3);
      shootGeo.setAttribute('position', new THREE.BufferAttribute(shootPos, 3));
      const shootMat = new THREE.LineBasicMaterial({ color: 0xffeef8, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending });
      const shootingStar = new THREE.Line(shootGeo, shootMat);
      root.add(shootingStar);

      /* ---------- WARM RISING GOLDEN-ROSE FIREFLIES ---------- */
      const ffCount = 64;
      const ffBase: { x: number; y0: number; z: number; spd: number; phase: number; amp: number }[] = [];
      const ffPos = new Float32Array(ffCount * 3);
      const ffCol = new Float32Array(ffCount * 3);
      const ffRng = mulberry32(2026143);
      const ffGold = new THREE.Color(0xffe09c);
      const ffPink = new THREE.Color(0xff92c4);
      for (let i = 0; i < ffCount; i++) {
        ffBase.push({
          x: lerp(-4.2, 4.2, ffRng()),
          y0: floorY + 0.3 + ffRng() * 4.8,
          z: lerp(-2.4, 2.2, ffRng()),
          spd: 0.25 + ffRng() * 0.45,
          phase: ffRng() * Math.PI * 2,
          amp: 0.18 + ffRng() * 0.32,
        });
        const c = ffRng() < 0.55 ? ffGold : ffPink;
        ffCol[i * 3] = c.r;
        ffCol[i * 3 + 1] = c.g;
        ffCol[i * 3 + 2] = c.b;
      }
      const ffGeo = new THREE.BufferGeometry();
      ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
      ffGeo.setAttribute('color', new THREE.BufferAttribute(ffCol, 3));
      const ffMat = new THREE.PointsMaterial({
        size: 0.22,
        map: fairyTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        opacity: 0.9,
      });
      const fireflies = new THREE.Points(ffGeo, ffMat);
      root.add(fireflies);

      /* ---------- MAGIC SPARKLE RIBBON FROM ROSE TO HER SMILE ---------- */
      const ribbonCount = 28;
      const ribPos = new Float32Array(ribbonCount * 3);
      const ribGeo = new THREE.BufferGeometry();
      ribGeo.setAttribute('position', new THREE.BufferAttribute(ribPos, 3));
      const ribMat = new THREE.PointsMaterial({
        size: 0.17,
        map: fairyTex,
        color: 0xffd6ec,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.85,
      });
      const roseRibbon = new THREE.Points(ribGeo, ribMat);
      root.add(roseRibbon);

      /* ---------- SHARED MATERIALS ---------- */
      const sareeTex = createSareeTexture();
      const girlFaceTex = createFaceTexture({ isGirl: true });
      const boyFaceTex = createFaceTexture({ isGirl: false });

      const girlSkinMat = new THREE.MeshStandardMaterial({ color: 0xf1c5a8, roughness: 0.48, metalness: 0.02 });
      const boySkinMat = new THREE.MeshStandardMaterial({ color: 0xdea682, roughness: 0.52, metalness: 0.02 });
      // Vivid royal purple blouse & shimmering pink-peach gold-woven silk saree matching photo!
      const blouseMat = new THREE.MeshStandardMaterial({
        color: 0x8206c4,
        emissive: 0x2a0240,
        emissiveIntensity: 0.25,
        roughness: 0.48,
        metalness: 0.12,
      });
      const sareeMat = new THREE.MeshStandardMaterial({
        map: sareeTex,
        emissiveMap: sareeTex,
        emissive: new THREE.Color(0xffe0d8),
        emissiveIntensity: 0.16,
        roughness: 0.32,
        metalness: 0.28,
        side: THREE.DoubleSide,
      });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x150d14, roughness: 0.46, metalness: 0.14 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2c86b, roughness: 0.24, metalness: 0.88 });
      const silverMat = new THREE.MeshStandardMaterial({
        color: 0xf5f8ff,
        emissive: 0xdce8ff,
        emissiveIntensity: 0.42,
        roughness: 0.12,
        metalness: 0.94,
      });
      const suitMat = new THREE.MeshStandardMaterial({ color: 0x1c2135, roughness: 0.62, metalness: 0.10 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0b090c, roughness: 0.30, metalness: 0.35 });

      /* =====================================================================
         GIRL (Standing right, royal purple blouse + pink/peach gold-woven saree)
         ===================================================================== */
      const girlGroup = new THREE.Group();
      girlGroup.position.set(2.02, floorY, 0.24);
      girlGroup.rotation.y = -0.68; // Turned gracefully toward the boy & slightly toward camera!

      // Pleated pink-peach silk saree skirt (LatheGeometry with subtle vertical pleats!)
      const skirtPts = [
        new THREE.Vector2(0.02, 0.0),
        new THREE.Vector2(0.56, 0.0),
        new THREE.Vector2(0.50, 0.9),
        new THREE.Vector2(0.41, 1.95),
        new THREE.Vector2(0.32, 2.75),
        new THREE.Vector2(0.28, 3.05),
      ];
      const skirtGeo = new THREE.LatheGeometry(skirtPts, isWeakDevice ? 28 : 40);
      const sp = skirtGeo.attributes.position;
      for (let i = 0; i < sp.count; i++) {
        const vx = sp.getX(i);
        const vy = sp.getY(i);
        const vz = sp.getZ(i);
        const ang = Math.atan2(vz, vx);
        const pleat = 1.0 + Math.sin(ang * 14.0) * 0.035 * Math.min(1, (3.0 - vy) * 0.5);
        sp.setX(i, vx * pleat);
        sp.setZ(i, vz * pleat);
      }
      skirtGeo.computeVertexNormals();
      const skirt = new THREE.Mesh(skirtGeo, sareeMat);
      girlGroup.add(skirt);

      // Fitted royal purple blouse torso
      const torsoPts = [
        new THREE.Vector2(0.27, 2.98),
        new THREE.Vector2(0.32, 3.30),
        new THREE.Vector2(0.38, 3.72),
        new THREE.Vector2(0.35, 3.92),
        new THREE.Vector2(0.14, 4.02),
      ];
      const gTorso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, isWeakDevice ? 20 : 28), blouseMat);
      gTorso.scale.set(1.08, 1.0, 0.72);
      girlGroup.add(gTorso);

      // Generous diagonal peach-border & pink wavy gold-brocade silk pallu draped across her shoulder!
      const palluPts = [
        [0.34, 2.98, 0.24],
        [0.10, 3.38, 0.33],
        [-0.14, 3.74, 0.33],
        [-0.30, 3.99, 0.14],
        [-0.32, 3.96, -0.14],
        [-0.22, 3.38, -0.32],
        [-0.15, 2.52, -0.42],
      ].map((p) => new THREE.Vector3(...p));
      const palluPath = new THREE.CatmullRomCurve3(palluPts);
      const palluGeo = new THREE.PlaneGeometry(1, 1, 8, 44);
      const pp = palluGeo.attributes.position;
      const side = new THREE.Vector3(0.84, 0.54, 0);
      for (let i = 0; i < pp.count; i++) {
        const u = pp.getX(i); // -0.5 .. +0.5 across width
        const t = 0.5 - pp.getY(i); // 0 .. 1 along drape
        const ripple = Math.sin(u * Math.PI * 6.0) * 0.012;
        const q = palluPath.getPoint(t).addScaledVector(side, u * 0.42);
        q.z += ripple;
        pp.setXYZ(i, q.x, q.y, q.z);
      }
      palluGeo.computeVertexNormals();
      girlGroup.add(new THREE.Mesh(palluGeo, sareeMat));
      const waist = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.035, 10, 36), goldMat);
      waist.rotation.x = Math.PI / 2;
      waist.scale.set(1.05, 0.8, 1);
      waist.position.y = 3.02;
      girlGroup.add(waist);

      // Neck & Sculpted Head with Painterly Face Texture
      const gNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.34, 18), girlSkinMat);
      gNeck.position.set(0, 4.10, 0.02);
      girlGroup.add(gNeck);

      // Delicate gold pendant necklace
      const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.011, 10, 28), goldMat);
      necklace.position.set(0, 3.98, 0.05);
      necklace.rotation.x = Math.PI * 0.4;
      girlGroup.add(necklace);
      const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), silverMat);
      pendant.position.set(0, 3.86, 0.20);
      girlGroup.add(pendant);

      const gHeadPivot = new THREE.Group();
      gHeadPivot.position.set(0, 4.46, 0.02);
      girlGroup.add(gHeadPivot);

      // Soft luminous anime face shading so eyes, blush & smile stay radiant under twilight lighting
      const gHeadMat = new THREE.MeshStandardMaterial({
        map: girlFaceTex,
        emissiveMap: girlFaceTex,
        emissive: new THREE.Color(0xffe8e2),
        emissiveIntensity: 0.24,
        roughness: 0.72,
        metalness: 0.0,
      });
      const gHead = new THREE.Mesh(createHeadGeometry(), gHeadMat);
      gHead.scale.set(0.92, 1.08, 0.96);
      // Orient SphereGeometry front (u=0.5 faces +Z after -PI/2 rotation)
      gHead.rotation.y = -Math.PI / 2;
      gHeadPivot.add(gHead);

      const gHairCap = new THREE.Mesh(new THREE.SphereGeometry(0.338, isWeakDevice ? 22 : 32, isWeakDevice ? 16 : 24, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
      gHairCap.scale.set(0.97, 1.1, 1.02);
      gHairCap.rotation.x = -0.72;
      gHeadPivot.add(gHairCap);
      const gHairBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.66, 8, 24), hairMat);
      gHairBack.scale.set(1.2, 1, 0.55);
      gHairBack.position.set(0, -0.38, -0.23);
      gHairBack.rotation.x = 0.1;
      gHeadPivot.add(gHairBack);
      // Soft flowing side-swept anime locks matching her photo's wavy dark hair framing both cheeks
      [
        [[-0.06, 0.29, 0.21], [-0.20, 0.22, 0.23], [-0.30, 0.04, 0.16], [-0.32, -0.22, 0.10], [-0.27, -0.58, 0.08], [-0.24, -0.96, 0.06]],
        [[0.02, 0.29, 0.21], [0.18, 0.23, 0.23], [0.29, 0.06, 0.15], [0.31, -0.20, 0.12], [0.28, -0.56, 0.16], [0.22, -0.96, 0.20]],
        [[-0.14, 0.28, 0.16], [-0.26, 0.18, 0.18], [-0.34, -0.04, 0.12], [-0.34, -0.44, 0.06], [-0.28, -0.84, 0.0]],
        [[0.12, 0.28, 0.16], [0.26, 0.19, 0.18], [0.34, -0.02, 0.14], [0.34, -0.42, 0.18], [0.26, -0.82, 0.20]],
      ].forEach((pts, idx) => {
        const lock = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
        gHeadPivot.add(new THREE.Mesh(new THREE.TubeGeometry(lock, isWeakDevice ? 24 : 40, idx < 2 ? 0.044 : 0.056, isWeakDevice ? 8 : 10, false), hairMat));
      });
      // Small jasmine flower in her hair
      const petalMat = new THREE.MeshStandardMaterial({ color: 0xfff6ec, roughness: 0.65 });
      for (let i = 0; i < 6; i++) {
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), i === 5 ? goldMat : petalMat);
        const a = (i / 5) * Math.PI * 2;
        const r = i === 5 ? 0 : 0.048;
        petal.position.set(0.3, 0.17 + Math.sin(a) * r, -0.04 + Math.cos(a) * r);
        petal.scale.x = 0.55;
        gHeadPivot.add(petal);
      }
      addFeatures(gHeadPivot, girlSkinMat);

      // Ornate long silver-crystal chandelier earrings (exact match to photo!)
      // Top oval floral crystal stud -> 3 long beaded cascading chains -> sparkling floral/jhumka cluster + drops
      const gEarrings: THREE.Group[] = [];
      [-0.298, 0.298].forEach((ex) => {
        const ep = new THREE.Group();
        ep.position.set(ex, -0.02, 0.03);

        // Top ornate oval floral-cluster stud
        const studCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), silverMat);
        ep.add(studCore);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const petalGem = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), silverMat);
          petalGem.position.set(Math.cos(a) * 0.026, Math.sin(a) * 0.036, 0.008);
          ep.add(petalGem);
        }

        // Three long cascading beaded silver-crystal tassel chains
        const chainSpecs = [
          { ox: -0.022, len: 0.28, beads: 6 },
          { ox: 0.0, len: 0.34, beads: 8 },
          { ox: 0.022, len: 0.28, beads: 6 },
        ];
        chainSpecs.forEach(({ ox, len, beads }) => {
          const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, len, 6), silverMat);
          chain.position.set(ox, -len * 0.5 - 0.035, 0);
          ep.add(chain);
          for (let b = 1; b <= beads; b++) {
            const bead = new THREE.Mesh(new THREE.SphereGeometry(0.010, 7, 7), silverMat);
            bead.position.set(ox, -0.035 - (b / (beads + 1)) * len, 0);
            ep.add(bead);
          }
        });

        // Bottom lush sparkling multi-petal floral / jhumka charm cluster
        const charmY = -0.39;
        const charmCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), silverMat);
        charmCore.position.set(0, charmY, 0);
        ep.add(charmCore);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), silverMat);
          gem.position.set(Math.cos(a) * 0.038, charmY + Math.sin(a) * 0.032, 0.006);
          ep.add(gem);
        }
        // Delicate tiny bottom crystal drops
        [-0.024, 0, 0.024].forEach((ox, idx) => {
          const drop = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), silverMat);
          drop.position.set(ox, charmY - (idx === 1 ? 0.056 : 0.044), 0);
          drop.scale.y = 1.35;
          ep.add(drop);
        });

        gHeadPivot.add(ep);
        gEarrings.push(ep);
      });

      const girlArm = (x: number) =>
        makeArm(girlGroup, new THREE.Vector3(x, 3.8, 0.02), {
          len: [0.55, 0.52],
          r: [0.1, 0.066, 0.045],
          hand: 0.062,
          upper: blouseMat,
          fore: girlSkinMat,
          skin: girlSkinMat,
        });
      const gArmR = girlArm(0.37);
      const gArmL = girlArm(-0.37);
      [gArmR, gArmL].forEach((arm) => {
        const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.012, 8, 20), goldMat);
        bangle.rotation.x = Math.PI / 2;
        arm.hand.add(bangle);
      });

      root.add(girlGroup);

      /* =====================================================================
         BOY (Kneeling gracefully on one knee offering the 22,000-phrase rose!)
         ===================================================================== */
      const boyGroup = new THREE.Group();
      boyGroup.position.set(-1.95, floorY, 0.16);
      boyGroup.rotation.y = Math.PI * 0.42; // Facing toward the girl & slightly angled to camera!

      // Hips pivot (lowers smoothly from standing y=2.18 -> kneeling y=1.36)
      const bHips = new THREE.Group();
      bHips.position.set(0, 1.36, 0);
      boyGroup.add(bHips);

      // Jointed legs (hip + knee) so he can really go from standing down onto one knee
      const makeLeg = (x: number) => {
        const hip = new THREE.Group();
        hip.position.set(x, 0, 0);
        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.72, 6, 12), suitMat);
        thigh.position.y = -0.45;
        hip.add(thigh);
        const knee = new THREE.Group();
        knee.position.y = -0.9;
        const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.72, 6, 12), suitMat);
        shin.position.y = -0.43;
        const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 6, 12), shoeMat);
        shoe.rotation.x = Math.PI / 2;
        shoe.position.set(0, -0.9, 0.1);
        knee.add(shin, shoe);
        hip.add(knee);
        bHips.add(hip);
        return { hip, knee };
      };
      const frontLeg = makeLeg(-0.2);
      const backLeg = makeLeg(0.2);

      // Tailored charcoal-navy suit torso
      const bTorso = new THREE.Group();
      bTorso.position.set(0, 0.14, 0);
      bTorso.rotation.x = 0.14; // Loving forward lean
      bHips.add(bTorso);

      const jacketPts = [
        new THREE.Vector2(0.32, 0.0),
        new THREE.Vector2(0.35, 0.48),
        new THREE.Vector2(0.45, 1.15),
        new THREE.Vector2(0.40, 1.38),
        new THREE.Vector2(0.15, 1.48),
      ];
      const jacket = new THREE.Mesh(new THREE.LatheGeometry(jacketPts, isWeakDevice ? 20 : 28), suitMat);
      jacket.scale.set(1.12, 1.0, 0.72);
      bTorso.add(jacket);

      // Inner dark shirt V-front & crisp lapels
      const shirtV = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6, 3), new THREE.MeshStandardMaterial({ color: 0xf3eef2, roughness: 0.6 }));
      shirtV.position.set(0, 1.08, 0.3);
      shirtV.rotation.set(-0.12, 0, Math.PI);
      shirtV.scale.z = 0.25;
      bTorso.add(shirtV);

      // Neck & sculpted head gazing tenderly UP at her
      const bNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.30, 16), boySkinMat);
      bNeck.position.set(0, 1.56, 0.03);
      bTorso.add(bNeck);

      const bHeadPivot = new THREE.Group();
      bHeadPivot.position.set(0, 1.94, 0.05);
      bHeadPivot.rotation.x = -0.30; // Looking lovingly UP toward her!
      bTorso.add(bHeadPivot);

      const bHeadMat = new THREE.MeshStandardMaterial({ map: boyFaceTex, roughness: 0.48, metalness: 0.02 });
      const bHead = new THREE.Mesh(createHeadGeometry(), bHeadMat);
      bHead.scale.set(0.92, 1.08, 0.98);
      bHead.rotation.y = -Math.PI / 2;
      bHeadPivot.add(bHead);

      const bHair = new THREE.Mesh(new THREE.SphereGeometry(0.338, isWeakDevice ? 22 : 32, isWeakDevice ? 16 : 24, 0, Math.PI * 2, 0, Math.PI * 0.5), hairMat);
      bHair.scale.set(0.96, 1.1, 1.02);
      bHair.rotation.x = -0.6;
      bHeadPivot.add(bHair);
      const quiff = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16), hairMat);
      quiff.scale.set(1.35, 0.55, 0.9);
      quiff.position.set(0.03, 0.31, 0.1);
      bHeadPivot.add(quiff);
      addFeatures(bHeadPivot, boySkinMat);

      // Rounded shoulders and hips join the limbs to the body
      const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.62, 8, 20), suitMat);
      shoulders.rotation.z = Math.PI / 2;
      shoulders.scale.set(1, 1, 0.9);
      shoulders.position.set(0, 1.22, 0);
      bTorso.add(shoulders);
      const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.33, 24, 18), suitMat);
      pelvis.scale.set(1.1, 0.8, 0.75);
      pelvis.position.y = 0.06;
      bHips.add(pelvis);

      const boyArm = (x: number) =>
        makeArm(bTorso, new THREE.Vector3(x, 1.22, 0.02), {
          len: [0.66, 0.62],
          r: [0.14, 0.1, 0.07],
          hand: 0.082,
          upper: suitMat,
          fore: suitMat,
          skin: boySkinMat,
        });
      const bArmR = boyArm(0.45);
      const bArmL = boyArm(-0.45);
      const bRHand = bArmR.hand; // the rose is held here

      root.add(boyGroup);
      targetScene.add(root);

      const _handWorld = new THREE.Vector3();
      const pole = new THREE.Vector3(),
        _t = new THREE.Vector3(),
        _n = new THREE.Vector3();
      // Blend rest -> a -> b -> c hand positions
      const mix = (
        rest: [number, number, number],
        a: [number, number, number],
        ka: number,
        b: [number, number, number] | null,
        kb: number,
        c: [number, number, number],
        kc: number
      ) => {
        _t.fromArray(rest).lerp(_n.fromArray(a), ka);
        if (b) _t.lerp(_n.fromArray(b), kb);
        return _t.lerp(_n.fromArray(c), kc);
      };

      return {
        root,
        roseGlowLight,
        update(elapsed: number, proposeT: number, acceptT: number, visibleMix: number) {
          root.visible = visibleMix > 0.01;
          if (!root.visible) return _handWorld;
          // Smooth breathing & subtle saree earring sway
          const breath = Math.sin(elapsed * 1.45);
          const ease = (a: number, b: number) => smootherstep(a, b, proposeT);
          const kneel = ease(0.0, 0.55) * (1 - acceptT); // he goes down, and rises on "Yes"
          const offer = ease(0.4, 0.85); // then lifts the rose to her
          const moved = ease(0.6, 1.0); // then she reacts
          const plead = offer * (0.5 - 0.5 * Math.cos(elapsed * 2.2)) * (1 - acceptT);
          // Every few seconds her hand goes from her heart up to her lips
          const gasp = moved * smootherstep(0.1, 0.7, Math.sin(elapsed * 0.9)) * (1 - acceptT);
          const joy = acceptT * Math.abs(Math.sin(elapsed * 3.2));

          // Her: sways, turns, nods, hand to heart / lips, then steps in and bounces with joy
          girlGroup.position.set(lerp(2.02, 1.1, acceptT), floorY + joy * 0.07, 0.24);
          girlGroup.rotation.y = lerp(-0.68, -1.15, acceptT) + Math.sin(elapsed * 1.1) * 0.07;
          girlGroup.rotation.z = moved * Math.sin(elapsed * 1.3) * 0.025;
          gHeadPivot.rotation.z = lerp(-0.02, -0.14, moved) + Math.sin(elapsed * 0.9) * 0.05;
          gHeadPivot.rotation.x = lerp(0.02, 0.2, moved) + moved * Math.max(0, Math.sin(elapsed * 2.6)) * 0.09;
          // Hand targets: rest -> heart -> lips, then held out to him on "Yes"
          gArmR.reach(mix([0.55, 2.8, 0.14], [0.06, 3.52, 0.42], moved, [0.14, 4.04, 0.42], gasp, [0.22, 3.35, 0.85], acceptT), pole.set(0.5, -1, -0.1));
          gArmL.reach(mix([-0.55, 2.8, 0.14], [-0.4, 2.95, 0.4], moved, [-0.14, 4.04, 0.42], gasp, [-0.22, 3.35, 0.85], acceptT), pole.set(-0.5, -1, -0.1));
          gEarrings.forEach((ep, i) => {
            ep.rotation.z = Math.sin(elapsed * 1.8 + i * 1.2) * 0.1;
          });

          // Him: feet stay on the floor at every point of the kneel
          const bend = (kneel * Math.PI) / 2;
          bHips.position.y = 0.15 + 0.9 * (1 + Math.cos(bend));
          frontLeg.hip.rotation.x = -bend;
          frontLeg.knee.rotation.x = bend;
          backLeg.knee.rotation.x = bend;
          boyGroup.position.x = lerp(-1.95, -1.05, acceptT);
          bTorso.rotation.x = lerp(0.02, 0.1, kneel) + plead * 0.12 + breath * 0.015;
          bHeadPivot.rotation.x = lerp(-0.05, -0.32, offer) - plead * 0.1;
          bHeadPivot.rotation.z = offer * Math.sin(elapsed * 1.1) * 0.07;
          // Right hand presents the rose; left hand rests on his heart while he asks
          bArmR.reach(mix([0.56, 0.3, 0.45], [0.14, 0.98 + plead * 0.12, 1.08 + plead * 0.1], offer, null, 0, [0.2, 0.9, 1.0], acceptT), pole.set(1, -1, 0));
          bArmL.reach(mix([-0.58, 0.05, 0.12], [-0.06, 0.92, 0.42], offer, null, 0, [-0.2, 0.9, 0.98], acceptT), pole.set(-1, -0.8, -0.2));

          // Pulse rose bounce light warmly across both their faces & gold-woven saree
          roseGlowLight.intensity = (2.4 + Math.sin(elapsed * 2.4) * 0.35 + acceptT * 1.6) * visibleMix;
          bRHand.getWorldPosition(_handWorld);
          roseGlowLight.position.set(_handWorld.x + 0.12, _handWorld.y + 1.15, _handWorld.z + 0.24);

          // Animate romantic twilight sky stars, lanterns, fireflies, shooting star & rose-to-heart ribbon
          starMat.uniforms.uTime.value = elapsed;
          starMat.uniforms.uCelebrate.value = acceptT;
          fairyMat.opacity = (0.78 + 0.18 * Math.sin(elapsed * 1.6) + acceptT * 0.16) * visibleMix;

          lanternLights.forEach((l) => {
            l.light.intensity = (1.35 + Math.sin(elapsed * 3.4 + l.phase) * 0.22 + Math.sin(elapsed * 7.1 + l.phase) * 0.08 + acceptT * 0.6) * visibleMix;
          });

          // Graceful periodic shooting star gliding behind the fairy lights
          const shootCycle = (elapsed + 2.5) % 8.5;
          if (shootCycle < 1.35) {
            const p = shootCycle / 1.35;
            const headX = lerp(-6.5, 5.8, p);
            const headY = lerp(5.8, 1.9, p);
            const spArr = shootGeo.attributes.position.array as Float32Array;
            for (let i = 0; i < shootSegs; i++) {
              const t = i / (shootSegs - 1);
              spArr[i * 3] = headX - t * 2.4;
              spArr[i * 3 + 1] = headY + t * 0.78;
              spArr[i * 3 + 2] = -7.2;
            }
            shootGeo.attributes.position.needsUpdate = true;
            shootMat.opacity = Math.sin(p * Math.PI) * 0.85 * visibleMix;
          } else {
            shootMat.opacity = 0.0;
          }

          // Gently drifting golden-rose fireflies floating upward around the couple
          const ffArr = ffGeo.attributes.position.array as Float32Array;
          for (let i = 0; i < ffCount; i++) {
            const f = ffBase[i];
            const y = floorY + 0.25 + ((f.y0 - floorY + elapsed * f.spd * (1.0 + acceptT * 0.8)) % 5.8);
            ffArr[i * 3] = f.x + Math.sin(elapsed * 0.9 + f.phase) * f.amp;
            ffArr[i * 3 + 1] = y;
            ffArr[i * 3 + 2] = f.z + Math.cos(elapsed * 0.7 + f.phase) * f.amp * 0.6;
          }
          ffGeo.attributes.position.needsUpdate = true;
          ffMat.opacity = (0.76 + 0.2 * Math.sin(elapsed * 2.0) + acceptT * 0.2) * visibleMix;

          // Delicate shimmer ribbon drifting from the blooming rose toward her heart & smile
          const ribArr = ribGeo.attributes.position.array as Float32Array;
          const rx0 = _handWorld.x + 0.1;
          const ry0 = _handWorld.y + 1.25;
          const rz0 = _handWorld.z + 0.1;
          const rx1 = girlGroup.position.x - 0.12;
          const ry1 = floorY + 3.95;
          const rz1 = girlGroup.position.z + 0.18;
          for (let i = 0; i < ribbonCount; i++) {
            const u = (i / ribbonCount + elapsed * 0.24) % 1.0;
            const arc = Math.sin(u * Math.PI) * 0.42;
            ribArr[i * 3] = lerp(rx0, rx1, u) + Math.sin(u * 9.0 + elapsed * 2.2) * 0.08;
            ribArr[i * 3 + 1] = lerp(ry0, ry1, u) + arc;
            ribArr[i * 3 + 2] = lerp(rz0, rz1, u) + Math.cos(u * 7.0 + elapsed * 1.8) * 0.08;
          }
          ribGeo.attributes.position.needsUpdate = true;
          ribMat.opacity = (0.35 + offer * 0.55) * (1.0 - acceptT * 0.4) * visibleMix;

          return _handWorld;
        },
      };
    }

    /* =====================================================================
       CINEMATIC 40-SECOND CAMERA TIMELINE (Seamless, Zero Hard Cuts)
       ===================================================================== */
    const TIMELINE_DURATION = 40.0;

    function getPortraitScale(): number {
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      if (aspect >= 1.0) return 1.0;
      return Math.min(1.98, Math.max(1.06, 0.92 / aspect));
    }

    const _camPos = new THREE.Vector3();
    const _camTarget = new THREE.Vector3();
    const _pA = new THREE.Vector3();
    const _pB = new THREE.Vector3();

    function evalCameraAt(t: number, outPos: THREE.Vector3, outTarget: THREE.Vector3): void {
      const ps = getPortraitScale();

      // Shot 1 (0–6s): Darkness stardust, slow dolly in
      const s1Pos = new THREE.Vector3(Math.sin(t * 0.14) * 0.5, 0.35 + Math.cos(t * 0.12) * 0.16, lerp(14.2, 8.8, smootherstep(0, 6, t)) * Math.min(1.22, ps));
      const s1Tgt = new THREE.Vector3(0, 0.25, 0);

      // Shot 2 (6–13s): Gathering into closed teardrop bud — low angle looking UP
      const k2 = smootherstep(6, 13, t);
      const s2Ang = lerp(-0.55, 0.45, k2);
      const s2Rad = lerp(8.0, 5.0, k2) * ps;
      const s2Pos = new THREE.Vector3(Math.sin(s2Ang) * s2Rad, lerp(-2.45, -1.05, k2), Math.cos(s2Ang) * s2Rad);
      const s2Tgt = new THREE.Vector3(0, lerp(0.15, 0.45, k2), 0);

      // Shot 3 (13–24s): Bloom — full 360° orbit ascending to admire the swirling dome
      const k3 = smootherstep(13, 24, t);
      const orbitAng = 0.45 + k3 * Math.PI * 2.0;
      const orbitRad = lerp(5.2, 5.8, Math.sin(k3 * Math.PI) * 0.5 + 0.5) * ps;
      const s3Pos = new THREE.Vector3(
        Math.sin(orbitAng) * orbitRad,
        lerp(0.15, 2.35, k3),
        Math.cos(orbitAng) * orbitRad
      );
      const s3Tgt = new THREE.Vector3(0, lerp(0.22, 0.25, k3), 0);

      // Shot 4 (24–30s): Macro close-up fly-through over silky curved petals, shallow DoF
      const k4 = smootherstep(24, 30, t);
      const macroCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(2.35 * Math.min(1.18, ps), 2.15, 2.45 * Math.min(1.18, ps)),
        new THREE.Vector3(1.05, 1.98, 1.55),
        new THREE.Vector3(-0.35, 1.96, 1.32),
        new THREE.Vector3(-1.95, 2.25, 1.85 * Math.min(1.18, ps)),
      ]);
      const s4Pos = macroCurve.getPoint(k4);
      const s4Tgt = new THREE.Vector3(lerp(0.08, -0.04, k4), lerp(0.68, 0.52, k4), lerp(-0.1, 0.06, k4));

      // Shot 5 (30–35.5s): Crane up to top-down golden spiral reveal, then pull back to full rose
      const k5 = smootherstep(30, 35.5, t);
      const topPos = new THREE.Vector3(0.08, 5.8 * Math.min(1.38, ps), 0.55);
      const fullRosePos = new THREE.Vector3(0.45, 2.15, 7.6 * ps);
      const s5Pos = new THREE.Vector3().lerpVectors(topPos, fullRosePos, smootherstep(0.34, 1.0, k5));
      const s5Tgt = new THREE.Vector3(0, lerp(0.42, -1.15, smootherstep(0.38, 1.0, k5)), 0);

      // Shot 6 (35.5–40s): Romantic wide hero framing showing kneeling boy + blooming rose + smiling girl!
      const k6 = smootherstep(35.5, 40, t);
      const propPos = new THREE.Vector3(Math.sin(k6 * 0.28) * 0.45, lerp(-0.55, -0.85, k6), lerp(10.8, 11.4, k6) * ps);
      const propTgt = new THREE.Vector3(0.05, ps > 1.15 ? -1.85 : -1.55, 0.15);

      const b12 = smootherstep(4.8, 7.6, t);
      const b23 = smootherstep(11.6, 14.4, t);
      const b34 = smootherstep(22.4, 25.4, t);
      const b45 = smootherstep(28.5, 31.6, t);
      const b56 = smootherstep(34.2, 37.2, t);

      _pA.copy(s1Pos).lerp(s2Pos, b12).lerp(s3Pos, b23).lerp(s4Pos, b34).lerp(s5Pos, b45).lerp(propPos, b56);
      _pB.copy(s1Tgt).lerp(s2Tgt, b12).lerp(s3Tgt, b23).lerp(s4Tgt, b34).lerp(s5Tgt, b45).lerp(propTgt, b56);
      outPos.copy(_pA);
      outTarget.copy(_pB);
    }

    function getHeartHeroFraming(outPos: THREE.Vector3, outTarget: THREE.Vector3): void {
      const ps = getPortraitScale();
      outPos.set(0.0, -0.45, 11.2 * ps);
      outTarget.set(0.0, ps > 1.15 ? -1.25 : -0.95, 0.10);
    }

    /* =====================================================================
       STATE & INTERACTION CONTROLLERS
       ===================================================================== */
    const coupleScene = buildProposalCouple(scene);
    let rosePass: InstancedPass | null = null;
    let ambPass: InstancedPass | null = null;
    let lastNow = performance.now();
    let appReady = false;
    let started = false;
    let timelineT = 0;
    let timelineEnded = false;
    let proposalShown = false;
    let celebrating = false;
    let celebrateT = 0;
    let celebrateTimer: number | null = null;
    let userTookCamera = false;
    let celebratingCamLerp = 0;

    const onControlsStart = () => {
      userTookCamera = true;
    };
    controls.addEventListener('start', onControlsStart);

    function showProposalUI() {
      if (proposalShown || celebrating) return;
      proposalShown = true;
      proposalPanel.classList.add('visible');
    }

    function unlockOrbit() {
      if (controls.enabled) return;
      controls.enabled = true;
      canvas.classList.add('interactive');
      orbitHint.classList.add('visible');
    }

    function syncUniform(name: string, value: number) {
      if (rosePass) rosePass.mat.uniforms[name].value = value;
      if (ambPass) ambPass.mat.uniforms[name].value = value;
    }

    function resetExperience() {
      if (celebrateTimer !== null) {
        clearTimeout(celebrateTimer);
        celebrateTimer = null;
      }
      timelineT = reducedMotion ? 36.2 : 0;
      timelineEnded = reducedMotion;
      proposalShown = false;
      celebrating = false;
      celebrateT = 0;
      userTookCamera = false;
      celebratingCamLerp = 0;

      proposalPanel.classList.remove('visible');
      finalPanel.classList.remove('visible');
      orbitHint.classList.remove('visible');
      canvas.classList.remove('interactive');
      controls.enabled = false;
      bgMat.uniforms.uCelebrate.value = 0;

      syncUniform('uBurst', 0);
      syncUniform('uHeart', 0);
      if (rosePass) rosePass.mesh.rotation.set(0, 0, 0);
      if (ambPass) ambPass.mesh.visible = true;
      if (reducedMotion) {
        syncUniform('uGather', 1);
        syncUniform('uBloom', 1);
        syncUniform('uFalling', 0.5);
        showProposalUI();
        unlockOrbit();
        evalCameraAt(39.8, _camPos, _camTarget);
        camera.position.copy(_camPos);
        controls.target.copy(_camTarget);
        controls.update();
      }
    }

    function triggerCelebration() {
      if (celebrating) return;
      celebrating = true;
      celebrateT = 0;
      celebratingCamLerp = 0;
      userTookCamera = false;
      proposalPanel.classList.remove('visible');
      audio.playCelebrationChime();
      unlockOrbit();
      if (celebrateTimer !== null) clearTimeout(celebrateTimer);
      celebrateTimer = window.setTimeout(
        () => {
          celebrateTimer = null;
          if (celebrating) finalPanel.classList.add('visible');
        },
        reducedMotion ? 450 : 1950
      );
    }

    let isMuted = false;
    const onMuteClick = () => {
      isMuted = !isMuted;
      audio.setMuted(isMuted);
      muteIconOn.style.display = isMuted ? 'none' : 'block';
      muteIconOff.style.display = isMuted ? 'block' : 'none';
      muteLabel.textContent = isMuted ? 'Muted' : 'Sound';
      muteBtn.setAttribute('aria-label', isMuted ? 'Unmute audio' : 'Mute audio');
    };

    const onStartClick = () => {
      if (!appReady || started) return;
      started = true;
      // Trigger audio unlock synchronously inside the tap gesture for iOS Safari & Android Chrome
      audio.unlock();
      startOverlay.classList.add('hidden');
      hudControls.classList.add('visible');
      resetExperience();
    };

    function alertmsg(message: string) {
      const token = process.env.NEXT_PUBLIC_TELEGRAM_BOT_TOKEN;
      const chatId = process.env.NEXT_PUBLIC_TELEGRAM_CHAT_ID;
      if (!token || !chatId) return;
      const api = `https://api.telegram.org/bot${token}/sendMessage?chat_id=${chatId}&parse_mode=HTML&text=${encodeURIComponent(message)}`;
      fetch(api, { method: 'GET', keepalive: true })
        .then((res) => {
          if (!res.ok) console.error('Telegram API error:', res.status);
        })
        .catch((err) => console.error('Telegram fetch failed:', err));
    }

    const onNoClick = () => {
      alertmsg(`<b>Proposal Button Clicked:</b> No (${CONFIG.partnerName})`);
    };

    const onOfCourseClick = () => {
      alertmsg(`<b>Proposal Button Clicked:</b> Of course, yes (${CONFIG.partnerName})`);
      triggerCelebration();
    };

    yesBtn.addEventListener('click', onNoClick);
    ofCourseBtn.addEventListener('click', onOfCourseClick);
    replayBtn.addEventListener('click', resetExperience);
    muteBtn.addEventListener('click', onMuteClick);
    startBtn.addEventListener('click', onStartClick);

    function applyQualityTier(tier: 'high' | 'med' | 'low') {
      qualityTier = tier;
      if (tier === 'med') {
        activeDpr = Math.min(activeDpr, 1.35);
        activeBloomScale = Math.min(activeBloomScale, 0.45);
        bloomPass.enabled = true;
      } else if (tier === 'low') {
        activeDpr = Math.min(activeDpr, 1.15);
        activeBloomScale = 0.35;
        // Disable only the heavy bloom blur; keep OutputPass so ACES tone mapping & sRGB colors stay exact!
        bloomPass.enabled = false;
      }
      renderer.setPixelRatio(activeDpr);
      renderer.setSize(lastW, lastH);
      composer.setPixelRatio(activeDpr);
      composer.setSize(lastW, lastH);
      bloomPass.resolution.set(
        Math.max(1, Math.floor(lastW * activeBloomScale)),
        Math.max(1, Math.floor(lastH * activeBloomScale))
      );
    }

    function handleResize() {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      // Skip redundant reallocations when mobile browser bars shift sub-pixel height
      if (w === lastW && Math.abs(h - lastH) < 2) return;
      lastW = w;
      lastH = h;
      const targetMaxDpr = qualityTier === 'low' ? 1.15 : qualityTier === 'med' ? 1.35 : BUDGET.maxPixelRatio;
      activeDpr = Math.min(window.devicePixelRatio || 1, targetMaxDpr);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(activeDpr);
      renderer.setSize(w, h);
      composer.setPixelRatio(activeDpr);
      composer.setSize(w, h);
      bloomPass.resolution.set(
        Math.max(1, Math.floor(w * activeBloomScale)),
        Math.max(1, Math.floor(h * activeBloomScale))
      );
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        lastNow = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('resize', handleResize);

    // Optional URL query debug jump (?t=39.5, ?heart=1, ?couple=1) for instant visual review
    const urlParams = new URLSearchParams(window.location.search);
    const debugT = urlParams.get('t');
    const debugHeart = urlParams.get('heart');
    const debugCouple = urlParams.get('couple');

    /* =====================================================================
       MAIN ANIMATION LOOP
       ===================================================================== */
    let elapsed = 0;
    let fpsAccum = 0;
    let fpsFrames = 0;
    const _gripOffset = new THREE.Vector3();
    const ROSE_PROP_SCALE = 0.56;
    const ROSE_PROP_ROT_X = 0.30; // Tilt bloom gracefully toward camera so spiral petals read clearly!
    const ROSE_PROP_ROT_Z = -0.18; // Lean gently toward her

    function placeHeldRose(hand: THREE.Vector3, mix: number) {
      if (!rosePass) return;
      const sc = lerp(1.0, ROSE_PROP_SCALE, mix);
      rosePass.mesh.scale.setScalar(sc);
      rosePass.mesh.rotation.set(
        lerp(0.0, ROSE_PROP_ROT_X, mix),
        lerp(0.0, Math.sin(elapsed * 0.45) * 0.14, mix),
        lerp(0.0, ROSE_PROP_ROT_Z, mix)
      );
      // Lock the stem grip point (t ≈ 0.85 along stem) squarely inside the boy's right hand
      _gripOffset.set(0.10, -3.40, -0.06).multiplyScalar(sc).applyEuler(rosePass.mesh.rotation);
      rosePass.mesh.position.set(
        lerp(0.0, hand.x - _gripOffset.x, mix),
        lerp(0.0, hand.y - _gripOffset.y, mix),
        lerp(0.0, hand.z + 0.16 - _gripOffset.z, mix)
      );
    }

    function animate(now: number) {
      if (disposed || contextLost) return;
      rafId = requestAnimationFrame(animate);
      // Pause WebGL rendering while app/tab is hidden to save mobile battery & GPU
      if (document.visibilityState === 'hidden') {
        lastNow = now;
        return;
      }
      const rawDt = Math.max(0.0, (now - lastNow) / 1000);
      const dt = Math.min(0.05, rawDt);
      lastNow = now;
      elapsed += dt;

      // Adaptive FPS scaler: keeps all 22,000 phrases, dials down DPR/bloom smoothly on slower phones
      if (appReady && qualityTier !== 'low' && rawDt > 0 && rawDt < 0.25) {
        fpsAccum += rawDt;
        fpsFrames++;
        if (fpsFrames >= 45) {
          const avgFps = fpsFrames / fpsAccum;
          fpsAccum = 0;
          fpsFrames = 0;
          if (qualityTier === 'high' && avgFps < 32) {
            applyQualityTier('med');
          } else if (qualityTier === 'med' && avgFps < 22) {
            applyQualityTier('low');
          }
        }
      }

      if (!rosePass || !ambPass) return;
      syncUniform('uTime', elapsed);

      if (!started) {
        ambPass.mesh.visible = false;
        syncUniform('uGather', 1.0);
        syncUniform('uBloom', 0.96 + Math.sin(elapsed * 0.65) * 0.04);
        syncUniform('uFalling', 0.0);
        syncUniform('uDofStrength', 0.0);
        const hand = coupleScene.update(elapsed, proposalLoop(elapsed), 0.0, 1.0);
        placeHeldRose(hand, 1.0);
        camera.position.set(Math.sin(elapsed * 0.16) * 0.65, -0.75, 11.4 * getPortraitScale());
        camera.lookAt(0.05, -1.55, 0.15);
        composer.render();
        return;
      }

      if (celebrating) {
        ambPass.mesh.visible = true;
        celebrateT += dt;
        const burstRise = reducedMotion ? 0 : smootherstep(0.0, 0.55, celebrateT);
        const burstFall = reducedMotion ? 0 : smootherstep(0.85, 2.35, celebrateT);
        const burstVal = burstRise * (1.0 - burstFall);
        const heartVal = reducedMotion
          ? smootherstep(0.0, 1.2, celebrateT)
          : smootherstep(0.75, 3.15, celebrateT);
        syncUniform('uBurst', burstVal);
        syncUniform('uHeart', heartVal);
        syncUniform('uDofStrength', 0.0);
        syncUniform('uFalling', 1.0);
        bgMat.uniforms.uCelebrate.value = heartVal;
        bloomPass.strength = 0.16 + burstVal * 0.22 + heartVal * 0.08;

        coupleScene.update(elapsed, 1.0, smootherstep(0.5, 2.8, celebrateT), 1.0);
        rosePass.mesh.rotation.set(
          lerp(ROSE_PROP_ROT_X, 0.0, heartVal),
          0.0,
          lerp(ROSE_PROP_ROT_Z, 0.0, heartVal)
        );
        rosePass.mesh.scale.setScalar(lerp(ROSE_PROP_SCALE, 0.92, heartVal));
        rosePass.mesh.position.set(0.0, lerp(-0.65, 0.85, heartVal), 0.15);

        if (!userTookCamera && celebratingCamLerp < 1) {
          celebratingCamLerp = Math.min(1, celebratingCamLerp + dt * 0.65);
          getHeartHeroFraming(_camPos, _camTarget);
          camera.position.lerp(_camPos, dt * 2.4);
          controls.target.lerp(_camTarget, dt * 2.4);
        }
        controls.update();
      } else if (!reducedMotion) {
        if (!timelineEnded) {
          timelineT += dt;
          if (timelineT >= TIMELINE_DURATION) {
            timelineT = TIMELINE_DURATION;
            timelineEnded = true;
            unlockOrbit();
          }
        }
        const t = timelineT;
        syncUniform('uGather', smootherstep(5.0, 12.2, t));
        syncUniform('uBloom', smootherstep(12.8, 22.8, t));
        syncUniform('uFalling', smootherstep(15.5, 22.0, t));
        const dofIn = smootherstep(23.2, 25.4, t);
        const dofOut = smootherstep(28.4, 30.8, t);
        const dof = dofIn * (1.0 - dofOut) * 1.1;
        syncUniform('uDofStrength', dof);
        syncUniform('uFocusDist', 2.15);
        bloomPass.strength = 0.15 + smootherstep(13, 21, t) * 0.03 + dof * 0.03;

        // Boy kneels and offers the blooming rose smoothly as Shot 6 pulls back into the wide hero frame
        const proposeP = smootherstep(31.5, 38.2, t);
        const coupleVis = smootherstep(30.5, 34.5, t);
        // Hide distracting red floating ambient phrases during the proposal so the hero rose pops clearly
        ambPass.mesh.visible = coupleVis < 0.2;
        const hand = coupleScene.update(elapsed, proposeP, 0.0, coupleVis);
        placeHeldRose(hand, coupleVis);

        if (t >= 35.6) showProposalUI();

        if (!timelineEnded) {
          evalCameraAt(t, _camPos, _camTarget);
          camera.position.copy(_camPos);
          controls.target.copy(_camTarget);
          camera.lookAt(_camTarget);
        } else {
          if (!userTookCamera) {
            evalCameraAt(TIMELINE_DURATION, _camPos, _camTarget);
            _camPos.x += Math.sin(elapsed * 0.25) * 0.2;
            _camPos.y += Math.cos(elapsed * 0.2) * 0.09;
            camera.position.lerp(_camPos, dt * 1.4);
            controls.target.lerp(_camTarget, dt * 1.4);
          }
          controls.update();
        }
      } else {
        ambPass.mesh.visible = false;
        syncUniform('uGather', 1.0);
        syncUniform('uBloom', 1.0);
        syncUniform('uFalling', 0.0);
        syncUniform('uDofStrength', 0.0);
        bloomPass.strength = 0.16;
        const hand = coupleScene.update(elapsed, proposalLoop(elapsed), 0.0, 1.0);
        placeHeldRose(hand, 1.0);
        controls.update();
      }

      composer.render();
    }

    async function boot() {
      try {
        await waitForMultilingualFonts();
        if (disposed) return;
        const maxTexSize = renderer.capabilities.maxTextureSize || 2048;
        const atlas = buildTokenAtlas(TOKENS, maxTexSize);
        atlas.texture.anisotropy = Math.min(BUDGET.maxAnisotropy, renderer.capabilities.getMaxAnisotropy());
        const { roseStore, ambStore } = buildAllParticles(atlas);
        rosePass = buildInstancedPass(roseStore, atlas, { isAmbient: false });
        ambPass = buildInstancedPass(ambStore, atlas, { isAmbient: true });
        appReady = true;
        startBtn.disabled = false;
        startBtn.textContent = 'Tap to Begin';
        if (reducedMotion) {
          startNote.textContent = 'Tap to begin · Reduced motion enabled';
        }
        // Instant jump hook if preview URL specifies ?t=..., ?heart=1, or ?couple=1
        if (debugT !== null || debugHeart === '1' || debugCouple === '1') {
          started = true;
          startOverlay.style.display = 'none';
          startOverlay.classList.add('hidden');
          hudControls.classList.add('visible');
          if (debugHeart === '1') {
            celebrating = true;
            celebrateT = 5.0;
            syncUniform('uGather', 1.0);
            syncUniform('uBloom', 1.0);
            syncUniform('uHeart', 1.0);
            syncUniform('uFalling', 1.0);
            coupleScene.update(0, 1.0, 1.0, 1.0);
            rosePass.mesh.scale.setScalar(0.92);
            rosePass.mesh.position.set(0.0, 0.85, 0.15);
            getHeartHeroFraming(_camPos, _camTarget);
            camera.position.copy(_camPos);
            controls.target.copy(_camTarget);
            camera.lookAt(_camTarget);
            finalPanel.classList.add('visible');
          } else if (debugCouple === '1') {
            timelineT = 39.8;
            timelineEnded = true;
            ambPass.mesh.visible = false;
            syncUniform('uGather', 1.0);
            syncUniform('uBloom', 1.0);
            syncUniform('uFalling', 0.0);
            const hand = coupleScene.update(0, 1.0, 0.0, 1.0);
            placeHeldRose(hand, 1.0);
            evalCameraAt(39.8, _camPos, _camTarget);
            camera.position.copy(_camPos);
            controls.target.copy(_camTarget);
            camera.lookAt(_camTarget);
            unlockOrbit();
            showProposalUI();
          } else {
            const jt = Math.max(0, Math.min(TIMELINE_DURATION, parseFloat(debugT || '0') || 0));
            timelineT = jt;
            syncUniform('uGather', smootherstep(5.0, 12.2, jt));
            syncUniform('uBloom', smootherstep(12.8, 22.8, jt));
            syncUniform('uFalling', smootherstep(15.5, 22.0, jt));
            evalCameraAt(jt, _camPos, _camTarget);
            camera.position.copy(_camPos);
            controls.target.copy(_camTarget);
            camera.lookAt(_camTarget);
            if (jt >= 35.6) showProposalUI();
          }
        }
      } catch (err) {
        console.error(err);
        startOverlay.classList.add('hidden');
        canvas.style.display = 'none';
        webglFallback.classList.add('visible');
      }
    }

    boot();
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      initializedRef.current = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (celebrateTimer !== null) clearTimeout(celebrateTimer);
      audio.dispose();
      yesBtn.removeEventListener('click', onNoClick);
      ofCourseBtn.removeEventListener('click', onOfCourseClick);
      replayBtn.removeEventListener('click', resetExperience);
      muteBtn.removeEventListener('click', onMuteClick);
      startBtn.removeEventListener('click', onStartClick);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      const disposedTextures = new Set<THREE.Texture>();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            const std = m as THREE.MeshStandardMaterial;
            if (std.map && !disposedTextures.has(std.map)) {
              disposedTextures.add(std.map);
              std.map.dispose();
            }
            if (std.emissiveMap && !disposedTextures.has(std.emissiveMap)) {
              disposedTextures.add(std.emissiveMap);
              std.emissiveMap.dispose();
            }
            m.dispose();
          });
        }
      });
      bloomPass.dispose();
      composer.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <>
      <canvas id="stage" aria-label="Interactive 3D rose made of multilingual love characters" />
      <div className="vignette" aria-hidden="true" />

      <div id="orbitHint" className="orbit-hint" aria-live="polite">
        22,000 × “I love you” · 117 languages · Drag to rotate
      </div>

      <div id="hudControls" className="hud-controls" role="group" aria-label="Playback controls">
        <button id="replayBtn" className="icon-btn" type="button" aria-label="Replay experience">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          <span className="btn-label">Replay</span>
        </button>
        <button id="muteBtn" className="icon-btn" type="button" aria-label="Mute audio">
          <svg
            id="muteIconOn"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.5 8.5a5 5 0 0 1 0 7" />
            <path d="M18.8 5.8a9 9 0 0 1 0 12.4" />
          </svg>
          <svg
            id="muteIconOff"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{ display: 'none' }}
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
          </svg>
          <span id="muteLabel" className="btn-label">
            Sound
          </span>
        </button>
      </div>

      <div id="startOverlay" className="start-overlay" role="dialog" aria-modal="true" aria-labelledby="startTitle">
        <h1 id="startTitle" className="start-title">
          A Rose Written for You
        </h1>
        <p id="startSub" className="start-sub">
          22,000 “I love you”s across 117 languages, woven into a single bloom.
        </p>
        <button id="startBtn" className="start-btn" type="button" disabled>
          Preparing...
        </button>
        <p id="startNote" className="start-note">
          Tap to begin · Best experienced with sound
        </p>
      </div>

      <div className="story-overlay">
        <div id="proposalPanel" className="proposal-panel" aria-live="polite">
          <h2 id="partnerNameEl" className="partner-name" />
          <p id="proposalTextEl" className="proposal-text" />
          <div className="btn-row">
            <button id="yesBtn" className="primary-btn" type="button">
              No
            </button>
            <button id="ofCourseBtn" className="secondary-btn" type="button">
              Of course, yes
            </button>
          </div>
        </div>

        <div id="finalPanel" className="final-panel" aria-live="polite">
          <p id="finalMessageEl" className="final-message" />
          <p id="finalSignatureEl" className="final-signature" />
        </div>
      </div>

      <div id="webglFallback" className="webgl-fallback" role="alert">
        <div className="fallback-rose" aria-hidden="true">
          🌹
        </div>
        <h1 id="fallbackPartner" />
        <p id="fallbackProposal" />
        <p id="fallbackSignature" />
        <p className="fallback-note">
          Your browser or device does not support WebGL 3D rendering, so the animated character rose cannot be shown here.
        </p>
      </div>
    </>
  );
}
