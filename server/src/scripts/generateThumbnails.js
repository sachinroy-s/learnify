import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_DIR = path.resolve(__dirname, '../../../client/public/thumbnails');

const FONT_STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const DEMO_THUMBNAILS = [
  {
    slug: 'demo-mern-stack',
    title: 'MERN Stack',
    category: 'Web Development',
    level: 'Intermediate',
    bgStart: '#064E3B',
    bgEnd: '#0F766E',
    accent: '#5EEAD4',
    motif: 'mern',
  },
  {
    slug: 'demo-react-mastery',
    title: 'React Fundamentals',
    category: 'Web Development',
    level: 'Beginner',
    bgStart: '#0F172A',
    bgEnd: '#0891B2',
    accent: '#67E8F9',
    motif: 'react',
  },
  {
    slug: 'demo-spring-boot-for-beginners',
    title: 'Spring Boot for Beginners',
    category: 'Web Development',
    level: 'Intermediate',
    bgStart: '#14532D',
    bgEnd: '#65A30D',
    accent: '#BEF264',
    motif: 'spring',
  },
  {
    slug: 'demo-machine-learning',
    title: 'Machine Learning',
    category: 'Data Science',
    level: 'Intermediate',
    bgStart: '#3B0764',
    bgEnd: '#7C3AED',
    accent: '#DDD6FE',
    motif: 'ml',
  },
  {
    slug: 'demo-data-analysis-with-pandas',
    title: 'Data Analysis with Pandas',
    category: 'Data Science',
    level: 'Beginner',
    bgStart: '#9A3412',
    bgEnd: '#D97706',
    accent: '#FDE68A',
    motif: 'pandas',
  },
  {
    slug: 'demo-design-systems',
    title: 'Design Systems',
    category: 'UI/UX Design',
    level: 'Intermediate',
    bgStart: '#831843',
    bgEnd: '#DB2777',
    accent: '#FBCFE8',
    motif: 'design-systems',
  },
  {
    slug: 'demo-ux-research',
    title: 'UX Research',
    category: 'UI/UX Design',
    level: 'Beginner',
    bgStart: '#1E3A8A',
    bgEnd: '#4338CA',
    accent: '#BFDBFE',
    motif: 'ux-research',
  },
];

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapTitleLines(title) {
  const words = title.trim().split(/\s+/);
  if (title.length <= 16 || words.length === 1) {
    return { lines: [title], fontSize: 64 };
  }
  const mid = Math.ceil(words.length / 2);
  let bestSplit = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  let bestDiff = Math.abs(bestSplit[0].length - bestSplit[1].length);

  for (let i = 1; i < words.length; i += 1) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const diff = Math.abs(a.length - b.length);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestSplit = [a, b];
    }
  }
  const maxLineLen = Math.max(bestSplit[0].length, bestSplit[1].length);
  const fontSize = maxLineLen > 18 ? 48 : 56;
  return { lines: bestSplit, fontSize };
}

function renderMotif(motif, accent) {
  switch (motif) {
    case 'mern': {
      const letters = ['M', 'E', 'R', 'N'];
      const blocks = letters
        .map((ch, i) => {
          const y = 135 + i * 96;
          return `
            <rect x="820" y="${y}" width="260" height="68" rx="16" fill="rgba(255,255,255,0.14)" stroke="${accent}" stroke-width="2.5"/>
            <rect x="840" y="${y + 14}" width="40" height="40" rx="10" fill="${accent}"/>
            <text x="860" y="${y + 42}" text-anchor="middle" font-family="${FONT_STACK}" font-size="24" font-weight="800" fill="#064E3B">${ch}</text>
            <rect x="900" y="${y + 22}" width="145" height="10" rx="5" fill="rgba(255,255,255,0.55)"/>
            <rect x="900" y="${y + 40}" width="95" height="8" rx="4" fill="rgba(255,255,255,0.3)"/>
          `;
        })
        .join('');
      const connectors = [0, 1, 2]
        .map((i) => {
          const y1 = 203 + i * 96;
          return `<line x1="950" y1="${y1}" x2="950" y2="${y1 + 28}" stroke="${accent}" stroke-width="3" stroke-dasharray="5 5"/>`;
        })
        .join('');
      return `${connectors}${blocks}`;
    }
    case 'react': {
      return `
        <line x1="960" y1="200" x2="845" y2="310" stroke="${accent}" stroke-width="3" opacity="0.85"/>
        <line x1="960" y1="200" x2="1075" y2="310" stroke="${accent}" stroke-width="3" opacity="0.85"/>
        <line x1="845" y1="360" x2="780" y2="470" stroke="${accent}" stroke-width="2.5" opacity="0.7"/>
        <line x1="845" y1="360" x2="905" y2="470" stroke="${accent}" stroke-width="2.5" opacity="0.7"/>
        <line x1="1075" y1="360" x2="1015" y2="470" stroke="${accent}" stroke-width="2.5" opacity="0.7"/>
        <line x1="1075" y1="360" x2="1140" y2="470" stroke="${accent}" stroke-width="2.5" opacity="0.7"/>
        <rect x="895" y="135" width="130" height="66" rx="14" fill="rgba(255,255,255,0.18)" stroke="${accent}" stroke-width="3"/>
        <rect x="920" y="160" width="80" height="14" rx="7" fill="#FFFFFF"/>
        <rect x="780" y="305" width="130" height="58" rx="12" fill="rgba(255,255,255,0.14)" stroke="${accent}" stroke-width="2.5"/>
        <rect x="1010" y="305" width="130" height="58" rx="12" fill="rgba(255,255,255,0.14)" stroke="${accent}" stroke-width="2.5"/>
        <rect x="735" y="470" width="90" height="48" rx="10" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.5)" stroke-width="2"/>
        <rect x="860" y="470" width="90" height="48" rx="10" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.5)" stroke-width="2"/>
        <rect x="970" y="470" width="90" height="48" rx="10" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.5)" stroke-width="2"/>
        <rect x="1095" y="470" width="90" height="48" rx="10" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.5)" stroke-width="2"/>
      `;
    }
    case 'spring': {
      return `
        <g fill="none" stroke="${accent}" stroke-width="10" stroke-linecap="round">
          <path d="M 830 470 C 830 420, 1020 420, 1020 390 C 1020 360, 830 360, 830 330 C 830 300, 1020 300, 1020 270 C 1020 240, 830 240, 830 210 C 830 180, 1020 180, 1020 150"/>
        </g>
        <path d="M 1030 155 C 1115 110, 1175 160, 1140 245 C 1095 280, 1025 235, 1030 155 Z" fill="rgba(255,255,255,0.22)" stroke="${accent}" stroke-width="3"/>
        <line x1="1035" y1="230" x2="1125" y2="165" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>
      `;
    }
    case 'ml': {
      const l1 = [210, 330, 450];
      const l2 = [165, 275, 385, 495];
      const l3 = [265, 395];
      const lines = [];
      l1.forEach((y1) =>
        l2.forEach((y2) =>
          lines.push(`<line x1="800" y1="${y1}" x2="960" y2="${y2}" stroke="${accent}" stroke-width="2" opacity="0.45"/>`)
        )
      );
      l2.forEach((y2) =>
        l3.forEach((y3) =>
          lines.push(`<line x1="960" y1="${y2}" x2="1120" y2="${y3}" stroke="${accent}" stroke-width="2" opacity="0.55"/>`)
        )
      );
      const nodes = [
        ...l1.map((y) => `<circle cx="800" cy="${y}" r="20" fill="rgba(255,255,255,0.2)" stroke="${accent}" stroke-width="3"/>`),
        ...l2.map((y) => `<circle cx="960" cy="${y}" r="20" fill="rgba(255,255,255,0.24)" stroke="${accent}" stroke-width="3"/>`),
        ...l3.map((y) => `<circle cx="1120" cy="${y}" r="24" fill="${accent}" stroke="#FFFFFF" stroke-width="3"/>`),
      ];
      return `${lines.join('')}${nodes.join('')}`;
    }
    case 'pandas': {
      return `
        <rect x="760" y="150" width="400" height="340" rx="18" fill="rgba(255,255,255,0.14)" stroke="${accent}" stroke-width="2.5"/>
        <line x1="760" y1="215" x2="1160" y2="215" stroke="rgba(255,255,255,0.35)" stroke-width="2"/>
        <line x1="760" y1="280" x2="1160" y2="280" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
        <line x1="760" y1="345" x2="1160" y2="345" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
        <line x1="760" y1="410" x2="1160" y2="410" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
        <line x1="880" y1="150" x2="880" y2="490" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
        <line x1="1010" y1="150" x2="1010" y2="490" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
        <rect x="920" y="340" width="44" height="115" rx="8" fill="${accent}" opacity="0.9"/>
        <rect x="984" y="290" width="44" height="165" rx="8" fill="#FFFFFF" opacity="0.92"/>
        <rect x="1048" y="240" width="44" height="215" rx="8" fill="${accent}" opacity="0.95"/>
      `;
    }
    case 'design-systems': {
      return `
        <rect x="760" y="140" width="110" height="110" rx="18" fill="${accent}"/>
        <rect x="890" y="140" width="110" height="110" rx="18" fill="rgba(255,255,255,0.25)" stroke="#FFFFFF" stroke-width="2"/>
        <rect x="1020" y="140" width="110" height="110" rx="18" fill="rgba(255,255,255,0.12)" stroke="${accent}" stroke-width="2.5"/>
        <rect x="760" y="280" width="210" height="58" rx="14" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" stroke-width="2"/>
        <rect x="795" y="302" width="140" height="14" rx="7" fill="#FFFFFF"/>
        <rect x="995" y="280" width="135" height="58" rx="29" fill="rgba(255,255,255,0.18)" stroke="${accent}" stroke-width="2.5"/>
        <circle cx="1098" cy="309" r="20" fill="${accent}"/>
        <rect x="760" y="366" width="370" height="130" rx="18" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>
        <rect x="790" y="396" width="190" height="16" rx="8" fill="#FFFFFF" opacity="0.9"/>
        <rect x="790" y="428" width="280" height="12" rx="6" fill="rgba(255,255,255,0.45)"/>
        <rect x="790" y="454" width="210" height="12" rx="6" fill="rgba(255,255,255,0.35)"/>
      `;
    }
    case 'ux-research': {
      return `
        <path d="M 760 440 C 830 440, 820 270, 910 270 C 1000 270, 990 390, 1080 390 C 1140 390, 1150 220, 1185 200" fill="none" stroke="${accent}" stroke-width="4" stroke-dasharray="10 10" stroke-linecap="round"/>
        <circle cx="760" cy="440" r="14" fill="${accent}"/>
        <circle cx="910" cy="270" r="14" fill="#FFFFFF"/>
        <circle cx="1080" cy="390" r="14" fill="${accent}"/>
        <circle cx="965" cy="295" r="88" fill="rgba(255,255,255,0.14)" stroke="#FFFFFF" stroke-width="8"/>
        <line x1="1028" y1="358" x2="1115" y2="445" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round"/>
      `;
    }
    default:
      return '';
  }
}

export function buildThumbnailSvg(item) {
  const { lines, fontSize } = wrapTitleLines(item.title);
  const titleBaseY = lines.length === 2 ? 520 : 570;
  const lineHeight = Math.round(fontSize * 1.15);
  const titleXml = lines
    .map(
      (line, idx) =>
        `<text x="72" y="${titleBaseY + idx * lineHeight}" font-family="${FONT_STACK}" font-size="${fontSize}" font-weight="800" fill="#FFFFFF">${escapeXml(line)}</text>`
    )
    .join('\n  ');

  const chipWidth = Math.max(150, item.category.length * 11 + 44);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720" role="img" aria-label="${escapeXml(item.title)} course thumbnail">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${item.bgStart}"/>
      <stop offset="100%" stop-color="${item.bgEnd}"/>
    </linearGradient>
    <linearGradient id="scrim" x1="0%" y1="100%" x2="70%" y2="0%">
      <stop offset="0%" stop-color="rgba(15,23,42,0.58)"/>
      <stop offset="100%" stop-color="rgba(15,23,42,0)"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#bg)"/>
  <circle cx="1060" cy="140" r="260" fill="rgba(255,255,255,0.06)"/>
  <rect width="1280" height="720" fill="url(#scrim)"/>
  ${renderMotif(item.motif, item.accent)}
  <rect x="72" y="64" width="${chipWidth}" height="42" rx="21" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/>
  <text x="${72 + chipWidth / 2}" y="91" text-anchor="middle" font-family="${FONT_STACK}" font-size="18" font-weight="600" fill="#FFFFFF">${escapeXml(item.category)}</text>
  ${titleXml}
  <text x="72" y="652" font-family="${FONT_STACK}" font-size="22" font-weight="600" fill="rgba(255,255,255,0.88)">${escapeXml(item.level)}</text>
  <g transform="translate(1045, 622)">
    <rect x="0" y="0" width="32" height="32" rx="8" fill="#2563EB"/>
    <text x="16" y="23" text-anchor="middle" font-family="${FONT_STACK}" font-size="19" font-weight="800" fill="#FFFFFF">L</text>
    <text x="44" y="24" font-family="${FONT_STACK}" font-size="24" font-weight="700" fill="#FFFFFF">Learnify</text>
  </g>
</svg>
`;
}

export function generateAllThumbnails() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const results = [];
  for (const item of DEMO_THUMBNAILS) {
    const svg = buildThumbnailSvg(item);
    const outPath = path.join(OUTPUT_DIR, `${item.slug}.svg`);
    fs.writeFileSync(outPath, svg, 'utf8');
    const sizeBytes = Buffer.byteLength(svg, 'utf8');
    results.push({ slug: item.slug, outPath, sizeBytes });
  }
  return results;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const generated = generateAllThumbnails();
  for (const r of generated) {
    console.log(`Generated ${r.slug}.svg (${r.sizeBytes} bytes)`);
  }
}
