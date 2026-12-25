import type { CuratedSubjectCategory, SocialStudioAsset } from '../types';

export type CuratedAssetSpec = Omit<SocialStudioAsset, 'createdAtMs' | 'updatedAtMs'>;

function svgUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

function makeCuratedAsset(
  id: string,
  name: string,
  folder: string,
  subjectCategory: CuratedSubjectCategory,
  curatedSubjectId: string,
  curatedSubjectLabel: string,
  notes: string,
  svg: string
): CuratedAssetSpec {
  return {
    id,
    name,
    folder,
    category: 'background',
    mimeType: 'image/svg+xml',
    width: 1080,
    height: 1350,
    dataUrl: svgUrl(svg),
    notes,
    subjectCategory,
    curatedSubjectId,
    curatedSubjectLabel,
  };
}

// =====================================================================
// CURATED SUBJECT ASSETS FOR CITIES, ARCHITECTURE, FOOD & INFRASTRUCTURE
// All 4:5 vertical (1080x1350), clean architectural line-art, ZERO <text>
// =====================================================================
export const CURATED_SUBJECT_ASSETS: CuratedAssetSpec[] = [
  makeCuratedAsset(
    'qazaq-arch-01',
    'Palace of Peace & Reconciliation — Astana Pyramid',
    'Kazakhstan Landmarks',
    'Architecture',
    'subj-palace-peace',
    'Palace of Peace & Reconciliation',
    'Elevated architectural elevation of Norman Foster’s 62-meter glass-and-granite pyramid seated on its stepped Presidential Park podium with glowing stained-glass dove atrium apex and mirror basin.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="pprSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#08162E"/><stop offset="56%" stop-color="#143A31"/><stop offset="100%" stop-color="#C4A063"/>
        </linearGradient>
        <radialGradient id="pprApex" cx="50%" cy="44%" r="54%">
          <stop offset="0%" stop-color="#FFFDF0" stop-opacity="0.92"/><stop offset="52%" stop-color="#5EEAD4" stop-opacity="0.52"/><stop offset="100%" stop-color="#0D9488" stop-opacity="0.08"/>
        </radialGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#pprSky)"/>
      <circle cx="540" cy="485" r="320" fill="#F8ECCD" fill-opacity="0.07" stroke="#C4A063" stroke-opacity="0.24" stroke-width="2" stroke-dasharray="10 10"/>
      <circle cx="540" cy="485" r="225" fill="#5EEAD4" fill-opacity="0.09"/>
      <!-- Stepped Landscaped Mound & Granite Park Terrace -->
      <polygon points="70,1045 140,958 940,958 1010,1045" fill="#102C25" stroke="#C4A063" stroke-width="3"/>
      <polygon points="155,958 215,912 865,912 925,958" fill="#173F35" stroke="#E7D8BE" stroke-width="2.5"/>
      <!-- Flanking Presidential Park cypresses & stone balustrade -->
      <g fill="#0A1A15">
        <polygon points="95,958 118,862 140,958"/><polygon points="145,958 164,884 182,958"/>
        <polygon points="898,958 916,884 935,958"/><polygon points="940,958 962,862 985,958"/>
      </g>
      <!-- True 62m Glass & Granite Pyramid Silhouette (Sunlit Left + Shadowed Right Facet) -->
      <polygon points="215,912 540,348 865,912" fill="#F4EFE4" stroke="#E7D8BE" stroke-width="4.5" stroke-linejoin="round"/>
      <polygon points="540,348 865,912 540,912" fill="#173F35" fill-opacity="0.72"/>
      <polygon points="215,912 540,348 540,912" fill="#E7D8BE" fill-opacity="0.22"/>
      <!-- Glowing Stained-Glass Apex Lantern & Stylised Peace Dove Silhouette -->
      <polygon points="442,518 540,348 638,518" fill="url(#pprApex)" stroke="#FFF2CC" stroke-width="3"/>
      <path d="M 540 448 C 522 432, 496 436, 486 452 C 504 456, 520 462, 540 468 C 560 462, 576 456, 594 452 C 584 436, 558 432, 540 448 Z" fill="#FFFDF5" fill-opacity="0.72"/>
      <!-- Exact 5-Tier Isometric Triangular Diagrid Lattice across Full Pyramid -->
      <g stroke="#173F35" stroke-opacity="0.58" stroke-width="2.2" fill="none">
        <line x1="540" y1="348" x2="540" y2="912"/>
        <line x1="475" y1="461" x2="605" y2="461"/>
        <line x1="410" y1="574" x2="670" y2="574"/>
        <line x1="345" y1="686" x2="735" y2="686"/>
        <line x1="280" y1="799" x2="800" y2="799"/>
        <path d="M 345 912 L 605 461 M 475 912 L 670 574 M 605 912 L 735 686 M 735 912 L 800 799"/>
        <path d="M 345 912 L 280 799 M 475 912 L 345 686 M 605 912 L 410 574 M 735 912 L 475 461"/>
      </g>
      <!-- Illuminated Granite Atrium Archway & Stepped Ceremonial Stairs -->
      <path d="M 484 912 L 484 824 Q 540 778 596 824 L 596 912 Z" fill="#0B1F1A" stroke="#ECC266" stroke-width="3"/>
      <ellipse cx="540" cy="860" rx="22" ry="18" fill="#ECC266" fill-opacity="0.55"/>
      <g stroke="#C4A063" stroke-opacity="0.55" stroke-width="2">
        <line x1="445" y1="926" x2="635" y2="926"/><line x1="425" y1="942" x2="655" y2="942"/>
      </g>
      <!-- Presidential Reflecting Basin & Water Mirror -->
      <rect x="0" y="1045" width="1080" height="305" fill="#091D20"/>
      <rect x="0" y="1045" width="1080" height="8" fill="#C4A063"/>
      <polygon points="215,1053 540,1298 865,1053" fill="#5EEAD4" fill-opacity="0.16"/>
      <polygon points="442,1185 540,1298 638,1185" fill="#FFFDF0" fill-opacity="0.12"/>
      <g stroke="#99F6E4" stroke-opacity="0.34" stroke-width="2.5">
        <line x1="180" y1="1115" x2="900" y2="1115"/><line x1="250" y1="1185" x2="830" y2="1185"/><line x1="330" y1="1255" x2="750" y2="1255"/>
      </g>
    </svg>`
  ),
  makeCuratedAsset(
    'qazaq-city-01',
    'Astana Ishim Riverfront — Esil Embankment & Bridge',
    'Kazakhstan Cities',
    'Cities',
    'subj-astana-ishim',
    'Astana Ishim Riverfront',
    'Elevated architectural panorama of Astana’s Ishim (Esil) Riverfront at twilight showing the sinuous lattice pedestrian bridge, stepped granite quay, and glowing skyline.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="ishSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#071326"/><stop offset="56%" stop-color="#173F35"/><stop offset="100%" stop-color="#D4B072"/>
        </linearGradient>
        <linearGradient id="ishRiver" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0D3B43"/><stop offset="52%" stop-color="#0A2830"/><stop offset="100%" stop-color="#051317"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#ishSky)"/>
      <circle cx="540" cy="390" r="145" fill="#FFF2CC" fill-opacity="0.22"/>
      <circle cx="540" cy="390" r="88" fill="#F8ECCD" fill-opacity="0.78"/>
      <!-- Right-Bank & Left-Bank Modernist Astana Towers (Northern Lights / Emerald / Samal) -->
      <g fill="#0E241E" stroke="#C4A063" stroke-opacity="0.55" stroke-width="2">
        <polygon points="88,790 88,430 164,398 164,790"/>
        <rect x="182" y="470" width="84" height="320"/>
        <polygon points="290,790 308,325 362,325 382,790" fill="#13342B"/>
        <polygon points="325,325 335,248 345,325" fill="#C4A063"/>
        <rect x="708" y="455" width="76" height="335"/>
        <polygon points="804,790 825,355 886,355 908,790" fill="#13342B"/>
        <polygon points="846,355 856,282 866,355" fill="#C4A063"/>
        <rect x="928" y="495" width="72" height="295"/>
      </g>
      <!-- Illuminated skyscraper mullion grid & warm lit penthouses -->
      <g stroke="#5EEAD4" stroke-opacity="0.35" stroke-width="1.8">
        ${Array.from({ length: 7 }, (_, r) => `<line x1="312" y1="${385 + r * 52}" x2="358" y2="${385 + r * 52}"/><line x1="828" y1="${410 + r * 48}" x2="882" y2="${410 + r * 48}"/>`).join('')}
      </g>
      <!-- Granite Riverbank Retaining Wall & Stepped Promenade Lamps -->
      <rect x="0" y="790" width="1080" height="32" fill="#C4A063"/>
      <rect x="0" y="822" width="1080" height="18" fill="#173F35"/>
      <polygon points="36,840 160,840 144,822 52,822" fill="#DFD5BE" fill-opacity="0.35"/>
      <polygon points="920,840 1044,840 1028,822 936,822" fill="#DFD5BE" fill-opacity="0.35"/>
      <g stroke="#F8ECCD" stroke-width="2">
        ${[90, 220, 860, 990].map((lx) => `<line x1="${lx}" y1="790" x2="${lx}" y2="735"/><circle cx="${lx}" cy="730" r="5" fill="#FFF9E2"/>`).join('')}
      </g>
      <!-- Iconic Sculpted Atyrau-Style Diagrid Arch Bridge across Esil River -->
      <path d="M 110 816 Q 540 590 970 816" fill="none" stroke="#FAF4E8" stroke-width="12" stroke-linecap="round"/>
      <path d="M 110 816 Q 540 658 970 816" fill="none" stroke="#C4A063" stroke-width="7"/>
      <g>
        ${[270, 405, 540, 675, 810].map((bx) => {
          const by = Math.round(736 + Math.pow((bx - 540) / 420, 2) * 78);
          return `<circle cx="${bx}" cy="${by}" r="4.5" fill="#FFF9E2"/>`;
        }).join('')}
      </g>
      <g stroke="#E7D8BE" stroke-opacity="0.72" stroke-width="2">
        ${Array.from({ length: 15 }, (_, idx) => {
          const x = 180 + idx * 51;
          const archTop = 640 + Math.pow((x - 540) / 380, 2) * 165;
          const deckY = 716 + Math.pow((x - 540) / 420, 2) * 95;
          return `<line x1="${x}" y1="${archTop}" x2="${x + 18}" y2="${deckY}"/><line x1="${x + 18}" y1="${archTop}" x2="${x}" y2="${deckY}"/>`;
        }).join('')}
      </g>
      <!-- Wide Esil (Ishim) River Surface & Crisp Architectural Reflections -->
      <rect x="0" y="840" width="1080" height="510" fill="url(#ishRiver)"/>
      <g fill-opacity="0.18">
        <polygon points="290,840 308,1180 362,1180 382,840" fill="#5EEAD4"/>
        <polygon points="325,1180 335,1255 345,1180" fill="#C4A063"/>
        <polygon points="804,840 825,1160 886,1160 908,840" fill="#5EEAD4"/>
        <polygon points="846,1160 856,1232 866,1160" fill="#C4A063"/>
        <circle cx="540" cy="1125" r="78" fill="#F8ECCD"/>
      </g>
      <path d="M 110 865 Q 540 1065 970 865" fill="none" stroke="#F8ECCD" stroke-opacity="0.32" stroke-width="6"/>
      <g stroke="#99F6E4" stroke-opacity="0.42" stroke-width="2.5">
        <line x1="120" y1="925" x2="960" y2="925"/><line x1="185" y1="1015" x2="895" y2="1015"/>
        <line x1="250" y1="1115" x2="830" y2="1115"/><line x1="160" y1="1220" x2="920" y2="1220"/>
      </g>
    </svg>`
  ),
  makeCuratedAsset(
    'qazaq-city-02',
    'Almaty Republic Square — Golden Independence Column',
    'Kazakhstan Cities',
    'Cities',
    'subj-almaty-square',
    'Almaty Republic Square',
    'Monumental elevation of Almaty’s Independence Monument column topped with the Saka Golden Warrior on winged leopard, framed by curved bronze steles and Zailiyskiy Alatau peaks.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="sqSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0A1A38"/><stop offset="62%" stop-color="#173F35"/><stop offset="100%" stop-color="#C4A063"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#sqSky)"/>
      <circle cx="540" cy="340" r="195" fill="#F8ECCD" fill-opacity="0.1"/>
      <!-- Zailiyskiy Alatau snow peaks behind Republic Square -->
      <polygon points="0,955 215,595 445,765 735,495 960,720 1080,625 1080,995 0,995" fill="#102C25"/>
      <polygon points="735,495 840,635 735,602 645,642" fill="#F8FAFC" fill-opacity="0.82"/>
      <polygon points="215,595 292,705 215,675 148,712" fill="#E2E8F0" fill-opacity="0.72"/>
      <!-- Twin Symmetrical Open-Book Bas-Relief Steles flanking Monument -->
      <path d="M 225 995 L 245 815 Q 315 790 385 835 L 385 995 Z" fill="#9B7845" stroke="#F8ECCD" stroke-width="3"/>
      <path d="M 855 995 L 835 815 Q 765 790 695 835 L 695 995 Z" fill="#8A6734" stroke="#F8ECCD" stroke-width="3"/>
      <g stroke="#FFF2CC" stroke-opacity="0.42" stroke-width="2" fill="none">
        <path d="M 255 865 Q 315 845 365 875"/><path d="M 255 910 Q 315 890 365 920"/>
        <path d="M 825 865 Q 765 845 715 875"/><path d="M 825 910 Q 765 890 715 920"/>
      </g>
      <!-- Circular Granite Podium Stairs & Central Fluted White Marble Obelisk -->
      <polygon points="365,995 405,942 675,942 715,995" fill="#DFD5BE" stroke="#C4A063" stroke-width="3"/>
      <polygon points="435,942 460,888 620,888 645,942" fill="#FAF4E8" stroke="#9B7845" stroke-width="2.5"/>
      <polygon points="512,888 524,295 556,295 568,888" fill="#FAF8F2" stroke="#9B7845" stroke-width="3"/>
      <line x1="540" y1="295" x2="540" y2="888" stroke="#C4A063" stroke-width="2"/>
      <!-- Golden Capital Crown, Winged Leopard & Saka Spear Silhouette -->
      <rect x="506" y="275" width="68" height="22" rx="4" fill="#ECC266" stroke="#8A6734" stroke-width="2"/>
      <path d="M 492 268 Q 540 245 588 268 L 570 278 L 510 278 Z" fill="#ECC266"/>
      <path d="M 526 254 L 540 165 L 554 254 Z" fill="#FFF2CC" stroke="#9B7845" stroke-width="2"/>
      <line x1="572" y1="262" x2="572" y2="145" stroke="#FFF9E2" stroke-width="3.5" stroke-linecap="round"/>
      <!-- Grounded Flanking Avenue Oaks with Bark Trunks & Stone Planter Curbs -->
      <g>
        <ellipse cx="115" cy="996" rx="46" ry="10" fill="#050E0B"/>
        <rect x="103" y="925" width="24" height="72" fill="#2A1D12"/>
        <ellipse cx="965" cy="996" rx="46" ry="10" fill="#050E0B"/>
        <rect x="953" y="925" width="24" height="72" fill="#2A1D12"/>
        <circle cx="115" cy="872" r="78" fill="#081713" stroke="#173F35" stroke-width="3"/>
        <circle cx="96" cy="852" r="46" fill="#102C25" fill-opacity="0.55"/>
        <circle cx="965" cy="872" r="78" fill="#081713" stroke="#173F35" stroke-width="3"/>
        <circle cx="946" cy="852" r="46" fill="#102C25" fill-opacity="0.55"/>
      </g>
      <!-- Terraced Granite Plaza Floor, Perspective Flagstones & Animated Fountain Basin -->
      <rect x="0" y="995" width="1080" height="355" fill="#0B1F1A"/>
      <g stroke="#C4A063" stroke-opacity="0.22" stroke-width="2">
        <line x1="540" y1="995" x2="120" y2="1350"/><line x1="540" y1="995" x2="330" y2="1350"/>
        <line x1="540" y1="995" x2="750" y2="1350"/><line x1="540" y1="995" x2="960" y2="1350"/>
        <line x1="0" y1="1085" x2="1080" y2="1085"/><line x1="0" y1="1275" x2="1080" y2="1275"/>
      </g>
      <rect x="135" y="1032" width="810" height="22" rx="4" fill="#C4A063"/>
      <rect x="245" y="1115" width="590" height="115" rx="14" fill="#0B3B48" stroke="#5EEAD4" stroke-opacity="0.45" stroke-width="2.5"/>
      <g stroke="#99F6E4" stroke-opacity="0.6" stroke-width="2.5" fill="none" stroke-linecap="round">
        <path d="M 380 1168 Q 380 1122 365 1142"/><path d="M 380 1168 Q 380 1122 395 1142"/>
        <path d="M 540 1168 Q 540 1105 520 1134"/><path d="M 540 1168 Q 540 1105 560 1134"/>
        <path d="M 700 1168 Q 700 1122 685 1142"/><path d="M 700 1168 Q 700 1122 715 1142"/>
        <line x1="315" y1="1182" x2="765" y2="1182" stroke-opacity="0.4"/>
      </g>
    </svg>`
  ),
  makeCuratedAsset(
    'qazaq-food-01',
    'Kumis & Torsyk Service — Steppe Mare’s Milk Vessel',
    'Kazakhstan Cuisine',
    'Food',
    'subj-kumis-torsyk',
    'Kumis & Torsyk Service',
    'Artisanal archival plate of an embossed leather torsyk kumis flask with crescent shoulders, carved birchwood ojaý ladle, and emerald-gold ceramic piala bowls on an embroidered tekemet mat.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#FAF4E8"/>
      <rect x="64" y="64" width="952" height="1222" rx="34" fill="#FFFDF8" stroke="#C4A063" stroke-width="5"/>
      <circle cx="540" cy="605" r="350" fill="#F4EFE4" stroke="#DFD5BE" stroke-width="3"/>
      <!-- Grounded Embroidered Tekemet Felt Table Surface -->
      <rect x="115" y="935" width="850" height="275" rx="20" fill="#173F35" stroke="#C4A063" stroke-width="4"/>
      <g stroke="#E7D8BE" stroke-opacity="0.38" stroke-width="2.5" fill="none">
        ${Array.from({ length: 8 }, (_, k) => `<polygon points="${185 + k * 100},970 ${210 + k * 100},995 ${185 + k * 100},1020 ${160 + k * 100},995"/>`).join('')}
      </g>
      <ellipse cx="445" cy="958" rx="195" ry="22" fill="#0B1F1A" fill-opacity="0.36"/>
      <ellipse cx="755" cy="975" rx="115" ry="16" fill="#0B1F1A" fill-opacity="0.32"/>
      <!-- Iconic Embossed Stitched Leather Torsyk Flask with Crescent Shoulders -->
      <path d="M 388 380 L 442 380 L 455 470 C 555 510, 595 620, 588 730 C 580 865, 515 952, 415 952 C 315 952, 250 865, 242 730 C 235 620, 275 510, 375 470 Z" fill="#8A5430" stroke="#3D2912" stroke-width="5"/>
      <path d="M 415 380 L 442 380 L 455 470 C 555 510, 595 620, 588 730 C 580 865, 515 952, 415 952 Z" fill="#593E1E" fill-opacity="0.28"/>
      <!-- Crescent horn shoulders & stitched Kazakh oyu leather tooling -->
      <path d="M 272 685 C 315 585, 515 585, 558 685" fill="none" stroke="#E7D8BE" stroke-opacity="0.65" stroke-width="3.5" stroke-dasharray="10 8"/>
      <path d="M 262 720 C 266 838, 326 932, 415 936 C 504 932, 564 838, 568 720" fill="none" stroke="#E7D8BE" stroke-opacity="0.45" stroke-width="2.5" stroke-dasharray="8 8"/>
      <path d="M 325 715 C 365 655, 465 655, 505 715 C 465 785, 365 785, 325 715 Z" fill="none" stroke="#ECC266" stroke-width="3.5"/>
      <circle cx="415" cy="715" r="18" fill="#ECC266" stroke="#3D2912" stroke-width="2.5"/>
      <!-- Turned wooden stopper, silver neck collar, and braided suspension cord -->
      <rect x="380" y="328" width="70" height="54" rx="10" fill="#593E1E" stroke="#C4A063" stroke-width="3"/>
      <rect x="372" y="376" width="86" height="18" rx="4" fill="#C4A063" stroke="#3D2912" stroke-width="2.5"/>
      <path d="M 378 394 Q 210 475 268 625" fill="none" stroke="#593E1E" stroke-width="5" stroke-dasharray="6 4"/>
      <!-- Steaming Porcelain Piala Bowl filled with frothy white Kumis -->
      <path d="M 655 848 L 855 848 Q 842 965 755 975 Q 668 965 655 848 Z" fill="#FFFFFF" stroke="#173F35" stroke-width="4.5"/>
      <ellipse cx="755" cy="848" rx="100" ry="20" fill="#F4EFE4" stroke="#9B7845" stroke-width="3.5"/>
      <ellipse cx="755" cy="852" rx="84" ry="13" fill="#FFFDF8"/>
      <path d="M 668 892 Q 755 908 842 892" fill="none" stroke="#C4A063" stroke-width="3.5" stroke-dasharray="10 8"/>
      <rect x="712" y="968" width="86" height="12" rx="4" fill="#9B7845"/>
      <!-- Grounded Birchwood Ojaý Ladle resting cleanly across Piala Rim into the Kumis -->
      <path d="M 738 855 L 582 686" stroke="#3D2912" stroke-width="18" stroke-linecap="round"/>
      <path d="M 738 855 L 582 686" stroke="#B88E4A" stroke-width="12" stroke-linecap="round"/>
      <circle cx="574" cy="676" r="12" fill="#8A6734" stroke="#3D2912" stroke-width="2.5"/>
      <ellipse cx="748" cy="854" rx="34" ry="11" fill="#C49A64" stroke="#3D2912" stroke-width="2.5"/>
      <ellipse cx="748" cy="852" rx="24" ry="6" fill="#FFFDF8"/>
    </svg>`
  ),
  makeCuratedAsset(
    'qazaq-food-02',
    'Beshbarmak & Astau Feast — Carved Heritage Platter',
    'Kazakhstan Cuisine',
    'Food',
    'subj-beshbarmak-astau',
    'Beshbarmak & Astau Feast',
    'Monumental carved oval Kazakh birchwood astau serving platter with scrolled horn handles presenting layered jaima pasta sheets, qazy slices, and warm sorpa piala cup.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#102C25"/>
      <rect x="64" y="64" width="952" height="1222" rx="34" fill="#173F35" stroke="#C4A063" stroke-width="5"/>
      <circle cx="540" cy="645" r="395" fill="#0E241E" stroke="#C4A063" stroke-opacity="0.45" stroke-width="3"/>
      <!-- Carved Dastarqan Tabletop Runner -->
      <rect x="115" y="795" width="850" height="390" rx="24" fill="#FAF4E8" stroke="#C4A063" stroke-width="4"/>
      <ellipse cx="540" cy="795" rx="385" ry="125" fill="#0A1A15" fill-opacity="0.22"/>
      <!-- Scrolled Birchwood Astau Pedestal & Carved Oval Platter -->
      <ellipse cx="540" cy="805" rx="225" ry="44" fill="#593E1E"/>
      <ellipse cx="540" cy="725" rx="345" ry="118" fill="#8A6734" stroke="#E7D8BE" stroke-width="4.5"/>
      <ellipse cx="540" cy="712" rx="305" ry="92" fill="#B88E4A" stroke="#593E1E" stroke-width="3"/>
      <!-- Ornamental Carved Astau Horn Handles -->
      <path d="M 195 725 C 145 725, 138 680, 178 672 M 885 725 C 935 725, 942 680, 902 672" fill="none" stroke="#E7D8BE" stroke-width="6" stroke-linecap="round"/>
      <!-- Layered Diamond Jaima Dough Sheets -->
      <polygon points="335,705 495,635 645,705 495,775" fill="#F8ECCD" stroke="#C4A063" stroke-width="2.5"/>
      <polygon points="415,695 575,625 735,695 575,765" fill="#FFF9E2" stroke="#C4A063" stroke-width="2.5"/>
      <polygon points="365,675 540,602 715,675 540,748" fill="#F4DFB4" stroke="#C4A063" stroke-width="2.5"/>
      <!-- Tender Roast Slices & Curved Qazy Medallions -->
      <g fill="#7C3F28" stroke="#592817" stroke-width="2.5">
        <ellipse cx="475" cy="642" rx="68" ry="34"/>
        <ellipse cx="605" cy="650" rx="64" ry="32"/>
        <ellipse cx="540" cy="610" rx="74" ry="36" fill="#8C4835"/>
      </g>
      <g fill="#B64632" stroke="#F8ECCD" stroke-width="2">
        <ellipse cx="420" cy="672" rx="28" ry="16"/><ellipse cx="660" cy="672" rx="28" ry="16"/>
        <ellipse cx="540" cy="686" rx="30" ry="17"/>
      </g>
      <!-- Companion Sorpa Broth Kese Bowls -->
      <path d="M 215 955 L 365 955 Q 355 1035 290 1042 Q 225 1035 215 955 Z" fill="#173F35" stroke="#C4A063" stroke-width="3.5"/>
      <ellipse cx="290" cy="955" rx="75" ry="14" fill="#E7D8BE" stroke="#C4A063" stroke-width="2.5"/>
      <ellipse cx="290" cy="958" rx="60" ry="8" fill="#B88E4A"/>
      <path d="M 715 955 L 865 955 Q 855 1035 790 1042 Q 725 1035 715 955 Z" fill="#173F35" stroke="#C4A063" stroke-width="3.5"/>
      <ellipse cx="790" cy="955" rx="75" ry="14" fill="#E7D8BE" stroke="#C4A063" stroke-width="2.5"/>
      <ellipse cx="790" cy="958" rx="60" ry="8" fill="#B88E4A"/>
      <!-- Rising Feast Steam -->
      <g fill="none" stroke="#F8ECCD" stroke-opacity="0.48" stroke-width="4" stroke-linecap="round">
        <path d="M 465 515 Q 445 455 475 405"/><path d="M 540 495 Q 520 435 550 380"/><path d="M 615 515 Q 595 455 625 405"/>
      </g>
    </svg>`
  ),
  makeCuratedAsset(
    'qazaq-infra-01',
    'Almaty Metro Station — Vaulted Marble Concourse',
    'Kazakhstan Infrastructure',
    'Infrastructure',
    'subj-almaty-metro',
    'Almaty Metro Station',
    'One-point architectural perspective inside an Almaty Metro vaulted concourse featuring Kazakh geometric barrel arches, brass chandelier globes, marble columns, and arriving sapphire metro train.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#0B1F1A"/>
      <!-- Coffered Barrel Vault Arch Ribs & Kazakh Diamond Medallion -->
      <path d="M 0 1350 L 0 0 L 1080 0 L 1080 1350 Z" fill="#102C25"/>
      <path d="M 90 1040 L 90 420 Q 540 85 990 420 L 990 1040 Z" fill="#FAF4E8" stroke="#C4A063" stroke-width="6"/>
      <path d="M 190 980 L 190 465 Q 540 205 890 465 L 890 980 Z" fill="#173F35" stroke="#E7D8BE" stroke-width="4"/>
      <path d="M 290 920 L 290 505 Q 540 315 790 505 L 790 920 Z" fill="#0E241E" stroke="#C4A063" stroke-width="3.5"/>
      <path d="M 380 865 L 380 545 Q 540 415 700 545 L 700 865 Z" fill="#081612" stroke="#5EEAD4" stroke-opacity="0.45" stroke-width="2.5"/>
      <g stroke="#C4A063" stroke-opacity="0.48" stroke-width="2">
        <line x1="160" y1="365" x2="380" y2="545"/><line x1="340" y1="220" x2="460" y2="482"/>
        <line x1="740" y1="220" x2="620" y2="482"/><line x1="920" y1="365" x2="700" y2="545"/>
      </g>
      <!-- Stained-Glass / Mosaic Kazakh Medallion Lunette in End Arch -->
      <circle cx="540" cy="520" r="76" fill="#0D9488" fill-opacity="0.35" stroke="#ECC266" stroke-width="3.5"/>
      <polygon points="540,464 596,520 540,576 484,520" fill="none" stroke="#FFF2CC" stroke-width="2.5"/>
      <!-- Warm Brass Pendant Globe Chandeliers & Pier Wall Sconces -->
      <g>
        <line x1="540" y1="185" x2="540" y2="270" stroke="#C4A063" stroke-width="3"/>
        <circle cx="540" cy="285" r="22" fill="#FFF9E2" stroke="#C4A063" stroke-width="3"/>
        <line x1="540" y1="285" x2="540" y2="385" stroke="#C4A063" stroke-opacity="0.45" stroke-width="2"/>
        <circle cx="540" cy="396" r="14" fill="#FFF9E2" stroke="#C4A063" stroke-width="2.5"/>
        <circle cx="86" cy="560" r="10" fill="#FFF9E2" stroke="#C4A063" stroke-width="2.5"/>
        <circle cx="994" cy="560" r="10" fill="#FFF9E2" stroke="#C4A063" stroke-width="2.5"/>
        <circle cx="184" cy="595" r="8" fill="#FFF9E2" stroke="#C4A063" stroke-width="2"/>
        <circle cx="896" cy="595" r="8" fill="#FFF9E2" stroke="#C4A063" stroke-width="2"/>
      </g>
      <!-- Side Platform Track Recess & Marble Colonnade Piers -->
      <rect x="64" y="510" width="44" height="540" fill="#DFD5BE" stroke="#9B7845" stroke-width="2.5"/>
      <rect x="972" y="510" width="44" height="540" fill="#DFD5BE" stroke="#9B7845" stroke-width="2.5"/>
      <rect x="168" y="545" width="32" height="445" fill="#E7D8BE" stroke="#9B7845" stroke-width="2"/>
      <rect x="880" y="545" width="32" height="445" fill="#E7D8BE" stroke="#9B7845" stroke-width="2"/>
      <!-- Trackbed & Polished Granite Platform Floor -->
      <polygon points="0,1350 380,865 700,865 1080,1350" fill="#0F2447" stroke="#C4A063" stroke-width="3"/>
      <polygon points="0,1350 280,885 380,865 180,1350" fill="#FAF4E8" stroke="#9B7845" stroke-width="3"/>
      <polygon points="1080,1350 800,885 700,865 900,1350" fill="#FAF4E8" stroke="#9B7845" stroke-width="3"/>
      <!-- Yellow Tactile Safety Border Strips -->
      <line x1="185" y1="1350" x2="384" y2="865" stroke="#ECC266" stroke-width="10"/>
      <line x1="895" y1="1350" x2="696" y2="865" stroke="#ECC266" stroke-width="10"/>
      <!-- Sleek Almaty Metro Sapphire & Gold Train Arriving at Center -->
      <polygon points="435,965 462,670 618,670 645,965" fill="#0D9488" stroke="#F8ECCD" stroke-width="3.5"/>
      <rect x="478" y="705" width="124" height="84" rx="10" fill="#08162E" stroke="#5EEAD4" stroke-width="2.5"/>
      <rect x="442" y="838" width="196" height="16" fill="#ECC266"/>
      <circle cx="478" cy="912" r="14" fill="#FFF9E2"/>
      <circle cx="602" cy="912" r="14" fill="#FFF9E2"/>
      <!-- Receding Perspective Metro Rails -->
      <line x1="415" y1="1350" x2="476" y2="965" stroke="#CBD5E1" stroke-width="6"/>
      <line x1="665" y1="1350" x2="604" y2="965" stroke="#CBD5E1" stroke-width="6"/>
    </svg>`
  ),
  makeCuratedAsset(
    'qazaq-infra-02',
    'Trans-Kazakhstan Steppe Railway — Endless Horizon',
    'Kazakhstan Infrastructure',
    'Infrastructure',
    'subj-steppe-railway',
    'Trans-Kazakhstan Steppe Railway',
    'Dramatic golden-hour perspective of Kazakhstan’s streamlined emerald-gold passenger express sweeping along sunlit steppe tracks beneath overhead catenary gantries and distant Tien Shan peaks.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="railSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0A1B38"/><stop offset="56%" stop-color="#173F35"/><stop offset="100%" stop-color="#D99B52"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#railSky)"/>
      <circle cx="775" cy="495" r="165" fill="#FFF2CC" fill-opacity="0.34"/>
      <circle cx="775" cy="495" r="98" fill="#FFF9E2" fill-opacity="0.65"/>
      <!-- Distant Steppe & Snow-Capped Tien Shan Ridge -->
      <polygon points="0,785 245,675 495,755 785,635 1080,750 1080,820 0,820" fill="#102C25"/>
      <polygon points="785,635 848,690 785,674 725,695" fill="#F8FAFC" fill-opacity="0.62"/>
      <!-- Rolling Saryarka Golden Steppe Ground -->
      <rect x="0" y="795" width="1080" height="555" fill="#8A6734"/>
      <path d="M 0 825 Q 340 780 680 830 T 1080 805 L 1080 1350 L 0 1350 Z" fill="#173F35"/>
      <!-- Receding Gravel Ballast Bed & Concrete Railway Sleepers -->
      <polygon points="150,1350 510,795 570,795 930,1350" fill="#2A241E" stroke="#C4A063" stroke-opacity="0.45" stroke-width="2"/>
      <g stroke="#64748B" stroke-opacity="0.65">
        ${Array.from({ length: 14 }, (_, idx) => {
          const t = (idx + 1) / 14;
          const y = 805 + t * t * 535;
          const halfW = 24 + t * t * 335;
          return `<line x1="${Math.round(540 - halfW)}" y1="${Math.round(y)}" x2="${Math.round(540 + halfW)}" y2="${Math.round(y)}" stroke-width="${Math.max(2, Math.round(t * 9))}"/>`;
        }).join('')}
      </g>
      <!-- Converging Polished Steel Rails -->
      <line x1="255" y1="1350" x2="526" y2="795" stroke="#E7D8BE" stroke-width="7"/>
      <line x1="825" y1="1350" x2="554" y2="795" stroke="#E7D8BE" stroke-width="7"/>
      <!-- Overhead Catenary Gantry Portals & Centered Contact Wire -->
      <g fill="none" stroke="#E7D8BE" stroke-opacity="0.62">
        <path d="M 115 1190 L 115 395 L 965 395 L 965 1190" stroke-width="7"/>
        <path d="M 335 980 L 335 585 L 745 585 L 745 980" stroke-width="4.5"/>
        <path d="M 455 865 L 455 705 L 625 705 L 625 865" stroke-width="3"/>
        <line x1="540" y1="395" x2="540" y2="620" stroke-width="2.5"/>
      </g>
      <!-- Articulated Diamond Pantograph touching Catenary Contact Wire -->
      <g fill="none" stroke="#ECC266" stroke-width="3.5" stroke-linejoin="round">
        <line x1="504" y1="585" x2="576" y2="585" stroke-width="4.5"/>
        <polygon points="540,740 492,662 540,588 588,662"/>
      </g>
      <!-- Symmetrically Centered (x=540) Streamlined Kazakh Express Locomotive -->
      <polygon points="375,1095 472,740 608,740 705,1095" fill="#0D9488" stroke="#F8ECCD" stroke-width="4"/>
      <polygon points="375,1095 425,890 655,890 705,1095" fill="#FAF4E8" stroke="#173F35" stroke-width="3.5"/>
      <rect x="462" y="775" width="156" height="72" rx="10" fill="#0B1B36" stroke="#5EEAD4" stroke-width="2.5"/>
      <rect x="402" y="948" width="276" height="22" fill="#C4A063"/>
      <circle cx="438" cy="1028" r="16" fill="#FFF9E2"/>
      <circle cx="642" cy="1028" r="16" fill="#FFF9E2"/>
      <!-- Centered Lower Apron Cowcatcher -->
      <polygon points="365,1095 715,1095 685,1148 395,1148" fill="#0E241E" stroke="#C4A063" stroke-width="3"/>
    </svg>`
  ),
  makeCuratedAsset(
    'qazaq-infra-03',
    'Aktau Caspian Seaport — Quay Cranes & Maritime Dusk',
    'Kazakhstan Infrastructure',
    'Infrastructure',
    'subj-caspian-seaport',
    'Aktau Caspian Seaport',
    'Coastal engineering panorama of Aktau Maritime Port along the Caspian Sea featuring cantilevered ship-to-shore quay cranes, concrete pier caissons, docked cargo vessel, and harbor light.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="portSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#08162E"/><stop offset="56%" stop-color="#1E5144"/><stop offset="100%" stop-color="#D99B52"/>
        </linearGradient>
        <linearGradient id="portSea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0B3B48"/><stop offset="65%" stop-color="#092934"/><stop offset="100%" stop-color="#061921"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#portSky)"/>
      <circle cx="810" cy="495" r="115" fill="#FFF2CC" fill-opacity="0.45"/>
      <circle cx="810" cy="495" r="70" fill="#FFF9E2" fill-opacity="0.88"/>
      <!-- Distant Mangystau coastal escarpment -->
      <path d="M 0 830 L 145 775 L 365 775 L 435 830 Z" fill="#102C25"/>
      <!-- Continuous Caspian Sea Surface & Deep Maritime Reflections -->
      <rect x="0" y="830" width="1080" height="520" fill="url(#portSea)"/>
      <circle cx="810" cy="1080" r="88" fill="#FFF2CC" fill-opacity="0.1"/>
      <polygon points="505,922 872,922 835,1065 540,1065" fill="#041218" fill-opacity="0.34"/>
      <g stroke="#5EEAD4" stroke-opacity="0.34" stroke-width="2.5" fill="none">
        <path d="M 380 895 Q 580 878 780 895 T 1080 895"/>
        <path d="M 520 1015 Q 720 995 920 1015 T 1080 1015"/>
        <path d="M 540 1155 Q 760 1135 980 1155 T 1080 1155"/>
        <path d="M 560 1275 Q 790 1255 1020 1275"/>
      </g>
      <!-- Docked Grain/Container Carrier Ship -->
      <polygon points="485,845 905,845 872,922 505,922" fill="#0E241E" stroke="#C4A063" stroke-width="3"/>
      <rect x="755" y="755" width="96" height="90" fill="#FAF4E8" stroke="#173F35" stroke-width="2.5"/>
      <rect x="772" y="772" width="62" height="16" fill="#0F2447"/>
      <rect x="545" y="792" width="84" height="53" fill="#B64632" stroke="#F8ECCD" stroke-width="2"/>
      <rect x="635" y="792" width="84" height="53" fill="#0D9488" stroke="#F8ECCD" stroke-width="2"/>
      <!-- Cantilevered Ship-to-Shore Port Quay Cranes -->
      <g stroke="#ECC266" stroke-width="4" fill="none">
        <path d="M 195 925 L 220 515 L 285 515 L 310 925"/>
        <line x1="155" y1="620" x2="665" y2="548"/>
        <line x1="252" y1="455" x2="665" y2="548" stroke-width="2.5"/>
        <line x1="252" y1="455" x2="155" y2="620" stroke-width="2.5"/>
        <line x1="595" y1="558" x2="595" y2="755" stroke-width="2.2" stroke="#E7D8BE"/>
        <path d="M 365 925 L 385 565 L 435 565 L 455 925" stroke-opacity="0.82"/>
        <line x1="335" y1="650" x2="740" y2="592" stroke-opacity="0.82"/>
      </g>
      <!-- Concrete Caisson Quay Pier Grounded to Seafloor + Coastal Tetrapod Breakwaters -->
      <polygon points="0,922 545,922 485,1350 0,1350" fill="#173F35" stroke="#C4A063" stroke-width="3"/>
      <rect x="0" y="922" width="545" height="20" fill="#C4A063"/>
      <g fill="#102C25" stroke="#C4A063" stroke-width="2">
        <polygon points="488,1125 538,1105 568,1148 504,1168"/>
        <polygon points="478,1205 528,1185 560,1228 494,1248"/>
        <polygon points="468,1285 518,1265 552,1308 484,1328"/>
      </g>
      <g fill="#DFD5BE">
        <rect x="95" y="908" width="16" height="14" rx="2"/><rect x="275" y="908" width="16" height="14" rx="2"/><rect x="445" y="908" width="16" height="14" rx="2"/>
      </g>
    </svg>`
  ),
];

export const CURATED_SUBJECT_CATEGORIES: Array<{
  id: CuratedSubjectCategory;
  label: string;
  kazakh: string;
  description: string;
}> = [
  {
    id: 'Geography',
    label: 'Geography',
    kazakh: 'География',
    description: 'Alpine lakes, singing dunes, steppe canyons, and topographic cartography',
  },
  {
    id: 'Architecture',
    label: 'Architecture',
    kazakh: 'Сәулет',
    description: 'Iconic landmarks spanning Khan Shatyr, Baiterek, and Zenkov Cathedral',
  },
  {
    id: 'History',
    label: 'History',
    kazakh: 'Тарих',
    description: 'UNESCO mausoleums, Bronze-Age petroglyphs, and Silk Road fortresses',
  },
  {
    id: 'Culture',
    label: 'Culture',
    kazakh: 'Мәдениет',
    description: 'Eagle hunters, dombra craft, traditional attire, and nomadic heritage',
  },
  {
    id: 'Cities',
    label: 'Cities',
    kazakh: 'Қалалар',
    description: 'Astana Ishim riverfront, Nurzhol boulevard, and Almaty Republic Square',
  },
  {
    id: 'Food',
    label: 'Food',
    kazakh: 'Тағамдар',
    description: 'Kumis & torsyk service, carved astau beshbarmak, and dastarqan tea',
  },
  {
    id: 'Infrastructure',
    label: 'Infrastructure',
    kazakh: 'Инфрақұрылым',
    description: 'Almaty Metro concourses, Medeu alpine rink, steppe rail, and Caspian port',
  },
];

export interface CuratedSubjectEntry {
  id: string;
  title: string;
  kazakh: string;
  category: CuratedSubjectCategory;
  primaryAssetId: string;
}

// Exactly 27 authentic Kazakhstan subjects across 7 categories
export const CURATED_KAZAKHSTAN_SUBJECTS: CuratedSubjectEntry[] = [
  // Geography (6)
  { id: 'subj-kolsai', title: 'Kolsai Lakes', kazakh: 'Көлсай көлдері', category: 'Geography', primaryAssetId: 'qazaq-land-12' },
  { id: 'subj-kaindy', title: 'Kaindy Sunken Forest', kazakh: 'Қайыңды көлі', category: 'Geography', primaryAssetId: 'qazaq-land-05' },
  { id: 'subj-altyn-emel', title: 'Altyn-Emel Singing Dunes', kazakh: 'Айғайқұм', category: 'Geography', primaryAssetId: 'qazaq-land-06' },
  { id: 'subj-balkhash', title: 'Lake Balkhash', kazakh: 'Балқаш көлі', category: 'Geography', primaryAssetId: 'qazaq-land-16' },
  { id: 'subj-altai', title: 'Kazakh Altai Mountains', kazakh: 'Қазақстан Алтайы', category: 'Geography', primaryAssetId: 'qazaq-land-21' },
  { id: 'subj-charyn', title: 'Charyn Canyon', kazakh: 'Шарын шатқалы', category: 'Geography', primaryAssetId: 'qazaq-land-04' },

  // Architecture (4)
  { id: 'subj-khan-shatyr', title: 'Khan Shatyr', kazakh: 'Хан Шатыр', category: 'Architecture', primaryAssetId: 'qazaq-land-02' },
  { id: 'subj-palace-peace', title: 'Palace of Peace & Reconciliation', kazakh: 'Бейбітшілік сарайы', category: 'Architecture', primaryAssetId: 'qazaq-arch-01' },
  { id: 'subj-zenkov', title: 'Zenkov Cathedral', kazakh: 'Вознесенск соборы', category: 'Architecture', primaryAssetId: 'qazaq-land-19' },
  { id: 'subj-baiterek', title: 'Baiterek Tower', kazakh: 'Бәйтерек', category: 'Architecture', primaryAssetId: 'qazaq-land-01' },

  // History (4)
  { id: 'subj-tamgaly', title: 'Tamgaly Petroglyphs', kazakh: 'Таңбалы', category: 'History', primaryAssetId: 'qazaq-hist-04' },
  { id: 'subj-aisha-bibi', title: 'Aisha Bibi Mausoleum', kazakh: 'Айша бибі кесенесі', category: 'History', primaryAssetId: 'qazaq-hist-03' },
  { id: 'subj-beket-ata', title: 'Beket-Ata Underground Mosque', kazakh: 'Бекет ата мешіті', category: 'History', primaryAssetId: 'qazaq-hist-09' },
  { id: 'subj-yasawi', title: 'Yasawi Mausoleum', kazakh: 'Ясауи кесенесі', category: 'History', primaryAssetId: 'qazaq-hist-01' },

  // Culture (4)
  { id: 'subj-berkutchi', title: 'Kazakh Eagle Hunter (Berkutchi)', kazakh: 'Бүркітші', category: 'Culture', primaryAssetId: 'qazaq-peop-01' },
  { id: 'subj-dombra', title: 'Dombra Craft', kazakh: 'Домбыра', category: 'Culture', primaryAssetId: 'qazaq-land-08' },
  { id: 'subj-saukele', title: 'Saukele Headdress', kazakh: 'Сәукеле', category: 'Culture', primaryAssetId: 'qazaq-peop-02' },
  { id: 'subj-yurt', title: 'Kiiz Üi Yurt & Shanyraq', kazakh: 'Киіз үй', category: 'Culture', primaryAssetId: 'qazaq-land-07' },

  // Cities (3)
  { id: 'subj-astana-ishim', title: 'Astana Ishim Riverfront', kazakh: 'Есіл жағалауы', category: 'Cities', primaryAssetId: 'qazaq-city-01' },
  { id: 'subj-almaty-square', title: 'Almaty Republic Square', kazakh: 'Республика алаңы', category: 'Cities', primaryAssetId: 'qazaq-city-02' },
  { id: 'subj-nurzhol', title: 'Astana Nurzhol Axis', kazakh: 'Нұржол бульвары', category: 'Cities', primaryAssetId: 'qazaq-land-23' },

  // Food (3)
  { id: 'subj-kumis-torsyk', title: 'Kumis & Torsyk Service', kazakh: 'Қымыз бен торсық', category: 'Food', primaryAssetId: 'qazaq-food-01' },
  { id: 'subj-beshbarmak-astau', title: 'Beshbarmak & Astau Feast', kazakh: 'Ет тағамы · Астау', category: 'Food', primaryAssetId: 'qazaq-food-02' },
  { id: 'subj-baursak-tea', title: 'Baursak & Piala Tea', kazakh: 'Бауырсақ пен шай', category: 'Food', primaryAssetId: 'qazaq-land-10' },

  // Infrastructure (3)
  { id: 'subj-almaty-metro', title: 'Almaty Metro Station', kazakh: 'Алматы метросы', category: 'Infrastructure', primaryAssetId: 'qazaq-infra-01' },
  { id: 'subj-medeu-rink', title: 'Medeu High-Mountain Rink', kazakh: 'Медеу мұз айдыны', category: 'Infrastructure', primaryAssetId: 'qazaq-land-03' },
  { id: 'subj-steppe-railway', title: 'Trans-Kazakhstan Steppe Railway', kazakh: 'Дала темір жолы', category: 'Infrastructure', primaryAssetId: 'qazaq-infra-02' },
];

const CURATED_BY_ASSET_ID = new Map<string, CuratedSubjectEntry>(
  CURATED_KAZAKHSTAN_SUBJECTS.map((entry) => [entry.primaryAssetId, entry])
);

const EXPLICIT_CATEGORY_MAP: Record<string, CuratedSubjectCategory> = {
  // Landmarks & Places
  'qazaq-land-01': 'Architecture',
  'qazaq-land-02': 'Architecture',
  'qazaq-land-03': 'Infrastructure',
  'qazaq-land-04': 'Geography',
  'qazaq-land-05': 'Geography',
  'qazaq-land-06': 'Geography',
  'qazaq-land-07': 'Culture',
  'qazaq-land-08': 'Culture',
  'qazaq-land-09': 'Culture',
  'qazaq-land-10': 'Food',
  'qazaq-land-11': 'Geography',
  'qazaq-land-12': 'Geography',
  'qazaq-land-13': 'Geography',
  'qazaq-land-14': 'Geography',
  'qazaq-land-15': 'Infrastructure',
  'qazaq-land-16': 'Geography',
  'qazaq-land-17': 'Cities',
  'qazaq-land-18': 'Architecture',
  'qazaq-land-19': 'Architecture',
  'qazaq-land-20': 'Geography',
  'qazaq-land-21': 'Geography',
  'qazaq-land-22': 'Geography',
  'qazaq-land-23': 'Cities',
  'qazaq-land-24': 'Geography',
  'qazaq-land-25': 'Geography',
  'qazaq-land-26': 'Geography',
  'qazaq-land-27': 'Architecture',
  'qazaq-land-28': 'Architecture',
  // Monuments & History
  'qazaq-hist-01': 'History',
  'qazaq-hist-02': 'History',
  'qazaq-hist-03': 'History',
  'qazaq-hist-04': 'History',
  'qazaq-hist-05': 'History',
  'qazaq-hist-06': 'History',
  'qazaq-hist-07': 'History',
  'qazaq-hist-08': 'Architecture',
  'qazaq-hist-09': 'History',
  'qazaq-hist-10': 'History',
  'qazaq-hist-11': 'Architecture',
  'qazaq-hist-12': 'History',
  // Photography
  'asset-photo-tea-hospitality': 'Food',
  'asset-photo-bazaar': 'Cities',
  'asset-photo-almaty': 'Cities',
  'asset-photo-steppe': 'Geography',
  'asset-photo-hero': 'Geography',
  'asset-photo-family': 'Culture',
  // Culture overrides
  'qazaq-peop-05': 'Food',
  'qazaq-peop-10': 'Food',
  'asset-ornament-diamond-svg': 'Culture',
};

export function resolveAssetCuratedCategory(asset: {
  id: string;
  folder: string;
  name: string;
  subjectCategory?: CuratedSubjectCategory;
}): CuratedSubjectCategory | undefined {
  if (asset.subjectCategory) return asset.subjectCategory;
  if (EXPLICIT_CATEGORY_MAP[asset.id]) return EXPLICIT_CATEGORY_MAP[asset.id];
  if (asset.id.startsWith('qazaq-map-') || asset.folder === 'Maps & Geography') return 'Geography';
  if (asset.id.startsWith('qazaq-peop-') || asset.folder === 'Culture & People') return 'Culture';
  if (asset.id.startsWith('qazaq-hist-') || asset.folder === 'Monuments & History') return 'History';
  if (asset.id.startsWith('qazaq-oyu-')) return 'Culture';
  return undefined;
}

export function enrichAssetWithCuratedMetadata<
  T extends Omit<SocialStudioAsset, 'createdAtMs' | 'updatedAtMs'>
>(asset: T): T {
  const curated = CURATED_BY_ASSET_ID.get(asset.id);
  const subjectCategory = curated?.category || resolveAssetCuratedCategory(asset);
  return {
    ...asset,
    ...(subjectCategory ? { subjectCategory } : {}),
    ...(curated
      ? {
          curatedSubjectId: curated.id,
          curatedSubjectLabel: curated.title,
        }
      : {}),
  };
}
