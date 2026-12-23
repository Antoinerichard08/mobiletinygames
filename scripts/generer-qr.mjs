// QR code qui ouvre l'appli sur un téléphone, pour l'installer ou la mettre à jour.
//   npm run qr   (après « npm install » ; Chrome ou Edge pour la carte, sinon indiquer son chemin dans CHROME)
// L'adresse est « homepage » dans package.json. Sorties :
//   assets/qr/installer.svg   le code seul, montré dans l'appli (« Partager ou mettre à jour »)
//   design/qr/carte.png       la carte à imprimer ou à envoyer, dessinée par design/qr/carte.html
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import qrcode from 'qrcode-generator';
import { RACINE } from './fichiers-appli.mjs';

const adresse = `${JSON.parse(readFileSync(join(RACINE, 'package.json'), 'utf8')).homepage}?installer=1`;

// Correction d'erreur « H » : le code reste lisible avec le logo posé au milieu, ou un peu abîmé.
const qr = qrcode(0, 'H');
qr.addData(adresse);
qr.make();
const n = qr.getModuleCount(), MARGE = 4; // 4 carrés blancs autour : demandé par la norme
let d = '';
for (let y = 0; y < n; y++) {
  for (let x = 0; x < n; x++) {
    if (!qr.isDark(y, x)) continue;
    let l = 1;
    while (x + l < n && qr.isDark(y, x + l)) l++;
    d += `M${x + MARGE} ${y + MARGE}h${l}v1h-${l}z`;
    x += l;
  }
}
const cote = n + 2 * MARGE;
mkdirSync(join(RACINE, 'assets/qr'), { recursive: true });
writeFileSync(join(RACINE, 'assets/qr/installer.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cote} ${cote}" shape-rendering="crispEdges"><!-- ${adresse} --><path fill="#fff" d="M0 0h${cote}v${cote}H0z"/><path fill="#123B2E" d="${d}"/></svg>\n`);
console.log('écrit : assets/qr/installer.svg', `(${n} × ${n}, ${adresse})`);

const navigateur = process.env.CHROME || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find((c) => existsSync(c));
if (!navigateur) {
  console.log('Chrome ou Edge introuvable : la carte (design/qr/carte.png) n’a pas été refaite.');
} else {
  const profil = mkdtempSync(join(tmpdir(), 'qr-'));
  try {
    execFileSync(navigateur, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []),
      '--force-device-scale-factor=2', '--virtual-time-budget=3000', `--user-data-dir=${profil}`, '--window-size=620,874',
      `--screenshot=${join(RACINE, 'design/qr/carte.png')}`, pathToFileURL(join(RACINE, 'design/qr/carte.html')).href,
    ], { stdio: 'ignore' });
    console.log('écrit : design/qr/carte.png');
  } finally {
    rmSync(profil, { recursive: true, force: true });
  }
}
