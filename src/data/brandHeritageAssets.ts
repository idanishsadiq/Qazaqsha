import type { SocialStudioAsset } from '../types';

export type BuiltinHeritageAssetSpec = Omit<SocialStudioAsset, 'createdAtMs' | 'updatedAtMs'>;

function svgUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

function makeHeritageAsset(
  id: string,
  name: string,
  folder: string,
  width: number,
  height: number,
  notes: string,
  svg: string
): BuiltinHeritageAssetSpec {
  return {
    id,
    name,
    folder,
    category: 'background',
    mimeType: 'image/svg+xml',
    width,
    height,
    dataUrl: svgUrl(svg),
    notes,
  };
}

// =====================================================================
// MATHEMATICALLY PROJECTED KAZAKHSTAN CARTOGRAPHY
// 48 deg N equirectangular projection fitted to 1080 x 1350 vertical poster
// =====================================================================
const KZ_OUTLINE_PATH =
  'M 92 616 L 130 563 L 213 550 L 283 573 L 351 567 L 400 590 L 415 518 L 472 472 L 516 462 L 584 431 L 634 449 L 685 478 L 735 465 L 788 495 L 834 570 L 898 583 L 988 616 L 970 655 L 946 701 L 893 714 L 876 770 L 839 803 L 833 865 L 795 842 L 744 846 L 696 832 L 634 859 L 615 891 L 577 919 L 564 891 L 525 872 L 437 819 L 400 767 L 356 773 L 301 780 L 301 895 L 233 895 L 226 855 L 193 819 L 175 790 L 198 764 L 244 767 L 237 724 L 209 705 L 147 731 L 112 665 Z';

const BALKHASH_PATH =
  'M 689 764 L 694 734 L 724 721 L 766 718 L 803 734 L 799 750 L 762 731 L 722 737 L 698 773 Z';
const ARAL_PATH =
  'M 397 718 L 421 724 L 417 741 L 395 744 L 400 764 L 373 793 L 358 780 L 367 747 L 391 734 Z';
const ZAYSAN_PATH = 'M 902 672 L 926 675 L 933 688 L 907 685 Z';
const ALAKOL_PATH = 'M 856 731 L 871 734 L 874 744 L 858 741 Z';
const TENGIZ_PATH = 'M 582 590 L 597 590 L 595 600 L 580 600 Z';
const CASPIAN_SHELF_PATH =
  'M 44 665 L 112 665 L 147 731 L 209 705 L 237 724 L 244 767 L 198 764 L 175 790 L 193 819 L 226 855 L 233 895 L 301 895 L 235 965 L 44 965 Z';

const MAP_BORDER_TICKS = (color: string) => `
  <g stroke="${color}" stroke-opacity="0.45" stroke-width="2">
    ${Array.from({ length: 15 }, (_, i) => {
      const x = 96 + i * 63;
      return `<line x1="${x}" y1="44" x2="${x}" y2="58"/><line x1="${x}" y1="1292" x2="${x}" y2="1306"/>`;
    }).join('')}
    ${Array.from({ length: 19 }, (_, j) => {
      const y = 108 + j * 63;
      return `<line x1="44" y1="${y}" x2="58" y2="${y}"/><line x1="1022" y1="${y}" x2="1036" y2="${y}"/>`;
    }).join('')}
  </g>
`;

// =====================================================================
// 1. MORE KAZAKHSTAN LANDMARKS & PLACES (15 — 4:5 VERTICAL, ZERO TEXT)
// =====================================================================
const MORE_LANDMARK_ASSETS: BuiltinHeritageAssetSpec[] = [
  makeHeritageAsset(
    'qazaq-land-13',
    'Burabay (Borovoe) — Okzhetpes Cliff & Zhumbaktas Bay',
    'Kazakhstan Landmarks',
    1080,
    1350,
    'Stratified granite cliffs of Okzhetpes Peak above Lake Auliekol, sculptural Zhumbaktas Sphinx Island floating in the foreground bay, and Scots pines.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="buraSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0A1B38"/><stop offset="56%" stop-color="#173F35"/><stop offset="100%" stop-color="#C4A063"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#buraSky)"/>
      <circle cx="265" cy="285" r="74" fill="#F8ECCD" fill-opacity="0.92"/>
      <circle cx="265" cy="285" r="142" fill="#F8ECCD" fill-opacity="0.14"/>
      <!-- Kokshetau pine-clad granite mountain range -->
      <polygon points="0,860 175,640 330,730 500,455 695,710 895,585 1080,780 1080,860 0,860" fill="#102C25"/>
      <!-- Okzhetpes towering layered granite peak with sunlit & shadowed facets -->
      <path d="M 445 860 L 492 435 L 542 365 L 602 392 L 642 465 L 692 860 Z" fill="#1C493E" stroke="#E7D8BE" stroke-opacity="0.52" stroke-width="3"/>
      <polygon points="542,365 602,392 642,465 692,860 572,860" fill="#0D2620" fill-opacity="0.62"/>
      <g stroke="#E7D8BE" stroke-opacity="0.32" stroke-width="2.2">
        <line x1="490" y1="505" x2="646" y2="492"/><line x1="478" y1="598" x2="660" y2="582"/>
        <line x1="464" y1="692" x2="672" y2="675"/><line x1="452" y1="782" x2="684" y2="765"/>
      </g>
      <!-- Pine shoreline promontories & tiered Scots pines -->
      <path d="M 0 835 L 185 852 L 210 864 L 0 864 Z M 745 858 L 1080 830 L 1080 864 L 725 864 Z" fill="#071512"/>
      <g fill="#081713">
        ${[40, 82, 128, 172, 775, 825, 875, 925, 975, 1025].map((x, idx) => {
          const h = idx % 2 === 0 ? 142 : 108;
          return `<polygon points="${x - 24},858 ${x},${858 - h} ${x + 24},858"/>`;
        }).join('')}
      </g>
      <!-- Lake Burabay mirror surface -->
      <rect x="0" y="860" width="1080" height="490" fill="#093332"/>
      <line x1="0" y1="860" x2="1080" y2="860" stroke="#99F6E4" stroke-opacity="0.48" stroke-width="2.5"/>
      <path d="M 445 860 L 498 1190 L 575 1230 L 692 860 Z" fill="#102C25" fill-opacity="0.42"/>
      <!-- Iconic Zhumbaktas (Sphinx Rock) protruding cleanly out of the bay with boat-prow overhang -->
      <path d="M 195 1015 Q 250 1032 385 1015 Q 355 965 395 940 Q 438 920 402 895 Q 345 875 305 892 Q 268 855 245 882 Q 210 920 195 1015 Z" fill="#0B1F1A" stroke="#E7D8BE" stroke-opacity="0.45" stroke-width="2.5"/>
      <path d="M 195 1015 Q 290 1078 385 1015 Z" fill="#071310" fill-opacity="0.48"/>
      <g stroke="#99F6E4" stroke-opacity="0.42" stroke-width="2.2" fill="none">
        <ellipse cx="290" cy="1020" rx="145" ry="14"/><ellipse cx="290" cy="1024" rx="195" ry="20"/>
        <line x1="150" y1="1110" x2="930" y2="1110"/><line x1="220" y1="1195" x2="860" y2="1195"/>
        <line x1="275" y1="1275" x2="805" y2="1275"/>
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-land-14',
    'Mangystau — Boszhira Chalk Cliffs & Fangs',
    'Kazakhstan Landmarks',
    1080,
    1350,
    'Architectural limestone strata and twin chalk fangs rising from sculpted talus aprons on the Mangystau desert basin.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="bozSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#091832"/><stop offset="56%" stop-color="#1F4D5E"/><stop offset="100%" stop-color="#E7D8BE"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#bozSky)"/>
      <circle cx="775" cy="240" r="56" fill="#FFF9E2" fill-opacity="0.9"/>
      <circle cx="775" cy="240" r="102" fill="#FFF9E2" fill-opacity="0.12"/>
      <!-- Ustyurt flat tabletop plateau rims -->
      <polygon points="0,955 95,672 248,672 318,772 390,955" fill="#D5C8AE"/>
      <polygon points="730,955 820,728 928,648 1080,678 1080,955" fill="#CFC0A4"/>
      <g stroke="#B8A98B" stroke-opacity="0.58" stroke-width="2">
        <line x1="25" y1="735" x2="278" y2="735"/><line x1="785" y1="765" x2="1055" y2="765"/>
      </g>
      <!-- Twin Boszhira Limestone Fangs with crisp chiseled ridges & bedding strata -->
      <polygon points="315,965 442,302 496,325 552,965" fill="#FAF8F2"/>
      <polygon points="496,325 552,965 475,965 468,348" fill="#C9BC9E"/>
      <polygon points="552,965 620,382 676,412 748,965" fill="#F5F0E3"/>
      <polygon points="676,412 748,965 660,965 645,425" fill="#BFB092"/>
      <g stroke="#A6977A" stroke-opacity="0.52" stroke-width="2">
        <line x1="418" y1="455" x2="504" y2="455"/><line x1="395" y1="580" x2="516" y2="580"/><line x1="365" y1="710" x2="532" y2="710"/>
        <line x1="602" y1="505" x2="686" y2="505"/><line x1="582" y1="640" x2="706" y2="640"/><line x1="566" y1="775" x2="724" y2="775"/>
      </g>
      <!-- Eroded chalk talus cones wrapping cliff bases cleanly onto desert wash -->
      <path d="M 270 968 Q 375 880 548 965 Q 645 892 802 968 Z" fill="#C4B598"/>
      <path d="M 0 955 Q 280 915 540 965 T 1080 945 L 1080 1350 L 0 1350 Z" fill="#8A6734"/>
      <path d="M 0 1065 Q 420 995 780 1070 T 1080 1035 L 1080 1350 L 0 1350 Z" fill="#173F35"/>
      <path d="M 0 1195 Q 380 1135 760 1205 T 1080 1180 L 1080 1350 L 0 1350 Z" fill="#0B1F1A"/>
      <g fill="none" stroke="#E7D8BE" stroke-opacity="0.22" stroke-width="2">
        <path d="M 160 1035 Q 380 990 610 1035"/><path d="M 460 1140 Q 720 1105 940 1145"/>
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-land-15',
    'Almaty — Kok-Tobe TV Tower & Hilltop Station',
    'Kazakhstan Landmarks',
    1080,
    1350,
    'Monumental elevation of Almaty’s 371.5m Kok-Tobe TV Tower with ribbed conical base skirt rooted onto a terraced stone summit plaza and grounded gondola cableway.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="kokSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0E1B38"/><stop offset="54%" stop-color="#8A4431"/><stop offset="100%" stop-color="#ECC266"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#kokSky)"/>
      <circle cx="310" cy="480" r="145" fill="#FFF2CC" fill-opacity="0.38"/>
      <circle cx="310" cy="480" r="88" fill="#FFF9E2" fill-opacity="0.35"/>
      <!-- Zailiyskiy Alatau distant evening snow peaks -->
      <polygon points="0,900 225,610 485,810 805,565 1080,835 1080,1045 0,1045" fill="#173F35"/>
      <polygon points="805,565 895,695 805,655 718,698" fill="#F8ECCD" fill-opacity="0.65"/>
      <!-- Kok-Tobe summit hill grounding tower plaza & cableway -->
      <path d="M 0 1045 Q 245 920 445 875 L 635 875 Q 845 900 1080 1015 L 1080 1350 L 0 1350 Z" fill="#102C25"/>
      <!-- Stepped architectural summit retaining plaza & promenade lamps -->
      <polygon points="365,912 398,872 682,872 715,912" fill="#0B1F1A" stroke="#C4A063" stroke-width="2.5"/>
      <rect x="424" y="842" width="232" height="30" rx="4" fill="#173F35" stroke="#E7D8BE" stroke-width="2.5"/>
      <g stroke="#E7D8BE" stroke-width="2">
        <line x1="408" y1="872" x2="408" y2="838"/><circle cx="408" cy="834" r="4.5" fill="#FFF9E2"/>
        <line x1="672" y1="872" x2="672" y2="838"/><circle cx="672" cy="834" r="4.5" fill="#FFF9E2"/>
      </g>
      <!-- Authentic flared multi-ribbed conical concrete base skirt & collar -->
      <path d="M 450 842 Q 498 765 508 692 L 572 692 Q 582 765 630 842 Z" fill="#0E241E" stroke="#E7D8BE" stroke-width="3"/>
      <g stroke="#C4A063" stroke-opacity="0.6" stroke-width="2">
        <line x1="540" y1="842" x2="540" y2="692"/>
        <path d="M 495 842 Q 518 765 524 692" fill="none"/><path d="M 585 842 Q 562 765 556 692" fill="none"/>
      </g>
      <rect x="498" y="678" width="84" height="16" rx="3" fill="#C4A063" stroke="#0E241E" stroke-width="2"/>
      <!-- Slender tapered tubular tower shaft with structural fluting -->
      <polygon points="512,678 525,335 555,335 568,678" fill="#F5F5F0" stroke="#173F35" stroke-width="2.5"/>
      <line x1="533" y1="678" x2="536" y2="335" stroke="#CBD5E1" stroke-width="1.5"/>
      <line x1="547" y1="678" x2="544" y2="335" stroke="#CBD5E1" stroke-width="1.5"/>
      <!-- Twin cantilevered broadcasting pods with mullions -->
      <rect x="492" y="448" width="96" height="38" rx="10" fill="#0E241E" stroke="#C4A063" stroke-width="3"/>
      <g stroke="#FFF2CC" stroke-opacity="0.72" stroke-width="2">
        <line x1="508" y1="455" x2="508" y2="479"/><line x1="528" y1="455" x2="528" y2="479"/>
        <line x1="548" y1="455" x2="548" y2="479"/><line x1="568" y1="455" x2="568" y2="479"/>
      </g>
      <rect x="502" y="514" width="76" height="24" rx="7" fill="#173F35" stroke="#E7D8BE" stroke-width="2.5"/>
      <!-- Red & white aviation mast antenna needle & summit beacon -->
      <rect x="535" y="185" width="10" height="50" fill="#B64632"/>
      <rect x="535" y="235" width="10" height="50" fill="#FFFFFF"/>
      <rect x="535" y="285" width="10" height="50" fill="#B64632"/>
      <line x1="540" y1="185" x2="540" y2="122" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
      <circle cx="540" cy="122" r="5" fill="#F87171"/>
      <!-- Grounded Timber & Glass Summit Cableway Station (Right) & Slope Lattice Pylon (Left) -->
      <rect x="852" y="902" width="96" height="48" rx="6" fill="#0E241E" stroke="#C4A063" stroke-width="2.5"/>
      <polygon points="842,902 900,874 958,902" fill="#173F35" stroke="#E7D8BE" stroke-width="2.5"/>
      <path d="M 118 1002 L 138 912 L 158 1002 M 126 968 L 150 968 M 132 940 L 144 940" fill="none" stroke="#E7D8BE" stroke-width="3"/>
      <line x1="122" y1="912" x2="154" y2="912" stroke="#C4A063" stroke-width="3.5"/>
      <path d="M 138 912 Q 515 952 862 920" fill="none" stroke="#FFF2CC" stroke-opacity="0.76" stroke-width="2.5"/>
      <!-- Sleek red-and-gold glass cabin hanging cleanly from cable -->
      <line x1="735" y1="929" x2="735" y2="946" stroke="#E7D8BE" stroke-width="2.5"/>
      <rect x="716" y="946" width="38" height="27" rx="6" fill="#C4A063" stroke="#0E241E" stroke-width="2.5"/>
      <rect x="723" y="952" width="24" height="11" rx="2" fill="#FFF9E2" fill-opacity="0.8"/>
      <!-- Pine-lined hillside foreground -->
      <path d="M 0 1055 Q 540 975 1080 1065 L 1080 1350 L 0 1350 Z" fill="#0B1F1A"/>
      <g fill="#071410">
        ${[55, 110, 965, 1020].map((x, idx) => `<polygon points="${x - 22},1065 ${x},${idx % 2 === 0 ? 975 : 995} ${x + 22},1065"/>`).join('')}
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-land-16',
    'Lake Balkhash — Uzynaral Split-Color Waters',
    'Kazakhstan Landmarks',
    1080,
    1350,
    'Aerial coastal panorama of Lake Balkhash where western emerald-jade water swirls smoothly through Uzynaral Strait into eastern turquoise around an organic curved sandspit and reed coves.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="balSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0A1A36"/><stop offset="54%" stop-color="#173F35"/><stop offset="100%" stop-color="#286B5B"/>
        </linearGradient>
        <linearGradient id="balWaterSplit" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#146B5A"/>
          <stop offset="44%" stop-color="#158478"/>
          <stop offset="56%" stop-color="#0E9AA7"/>
          <stop offset="100%" stop-color="#096B84"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#balSky)"/>
      <circle cx="540" cy="290" r="82" fill="#F8ECCD" fill-opacity="0.92"/>
      <circle cx="540" cy="290" r="148" fill="#F8ECCD" fill-opacity="0.14"/>
      <circle cx="540" cy="290" r="220" fill="#5EEAD4" fill-opacity="0.06"/>
      <!-- Distant Bektau-Ata granite domes & northern shore hills -->
      <path d="M 0 555 Q 155 480 285 522 Q 410 478 525 538 Q 665 458 835 512 Q 960 475 1080 540 L 1080 612 L 0 612 Z" fill="#102C25"/>
      <path d="M 625 572 L 668 486 L 712 496 L 748 568 Z" fill="#173F35" stroke="#C4A063" stroke-opacity="0.32" stroke-width="2"/>
      <line x1="0" y1="610" x2="1080" y2="610" stroke="#99F6E4" stroke-opacity="0.35" stroke-width="2"/>
      <!-- Smoothly blended dual-basin Lake Balkhash surface -->
      <rect x="0" y="610" width="1080" height="740" fill="url(#balWaterSplit)"/>
      <!-- Sun reflection ribbon across the strait -->
      <g fill="#FFF9E2" fill-opacity="0.2">
        <rect x="475" y="628" width="130" height="5" rx="2.5"/><rect x="492" y="650" width="96" height="4" rx="2"/>
        <rect x="508" y="672" width="64" height="3" rx="1.5"/>
      </g>
      <!-- Soft organic shoal water contours swirling through Uzynaral Strait -->
      <path d="M 0 1212 Q 250 1178 470 1162 C 515 1042, 535 902, 558 758 C 572 682, 595 692, 615 778 C 645 932, 675 1082, 720 1172 Q 895 1185 1080 1208 L 1080 1350 L 0 1350 Z" fill="#5EEAD4" fill-opacity="0.28"/>
      <path d="M 0 1228 Q 255 1194 485 1180 C 522 1060, 542 922, 562 788 C 574 718, 592 728, 608 802 C 635 952, 665 1096, 702 1186 Q 890 1198 1080 1224 L 1080 1350 L 0 1350 Z" fill="#99F6E4" fill-opacity="0.24"/>
      <!-- Organic sinuous S-curved Uzynaral Sandspit grounded along Southern Steppe Shore -->
      <path d="M 0 1245 Q 260 1210 492 1196 C 525 1075, 545 945, 562 825 C 570 765, 586 765, 596 828 C 618 955, 648 1088, 688 1198 Q 885 1212 1080 1240 L 1080 1350 L 0 1350 Z" fill="#D4B072" stroke="#F8ECCD" stroke-width="2.5"/>
      <!-- Wind-sculpted spit ridge & coastal reed shoal grass -->
      <path d="M 578 805 C 568 925, 555 1065, 532 1195 M 586 855 C 602 975, 622 1090, 646 1200" fill="none" stroke="#9B7845" stroke-opacity="0.5" stroke-width="2.5"/>
      <path d="M 0 1285 Q 360 1248 640 1278 T 1080 1270 L 1080 1350 L 0 1350 Z" fill="#9B7845" fill-opacity="0.58"/>
      <g stroke="#102C25" stroke-width="3" stroke-linecap="round">
        ${[42, 65, 88, 124, 152, 922, 954, 986, 1020, 1044].map((rx, idx) =>
          `<path d="M ${rx} 1298 Q ${rx + (idx % 2 === 0 ? -8 : 8)} 1245 ${rx + (idx % 2 === 0 ? -14 : 12)} ${1205 + (idx % 3) * 14}" fill="none"/>`
        ).join('')}
      </g>
      <g stroke="#CCFBF1" stroke-opacity="0.34" stroke-width="2.2" fill="none">
        <path d="M 110 735 Q 290 726 475 735"/><path d="M 655 775 Q 815 768 985 775"/>
        <path d="M 145 910 Q 320 900 495 910"/><path d="M 665 955 Q 805 948 945 955"/>
        <path d="M 95 1075 Q 285 1066 475 1075"/><path d="M 685 1095 Q 830 1088 975 1095"/>
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-land-17',
    'Aktau — Caspian Rooftop Lighthouse & Cliff',
    'Kazakhstan Landmarks',
    1080,
    1350,
    'Aktau’s iconic apartment-rooftop maritime lighthouse anchored squarely on stratified Caspian limestone cliffs with rocky breakwater, coastal surf, and sweeping Fresnel rays.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="caspSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#091832"/><stop offset="62%" stop-color="#173F35"/><stop offset="100%" stop-color="#38988F"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#caspSky)"/>
      <g fill="#FFF9E2" fill-opacity="0.68">
        <circle cx="145" cy="185" r="2.5"/><circle cx="290" cy="125" r="2"/><circle cx="715" cy="155" r="2.5"/><circle cx="890" cy="195" r="2"/><circle cx="980" cy="115" r="2"/>
      </g>
      <!-- Sweeping lighthouse optical beam & Fresnel halo -->
      <polygon points="365,305 1080,105 1080,505" fill="#FFF9E2" fill-opacity="0.2"/>
      <polygon points="365,305 1080,210 1080,400" fill="#FFF9E2" fill-opacity="0.16"/>
      <circle cx="365" cy="305" r="68" fill="#FFF9E2" fill-opacity="0.24"/>
      <!-- Caspian Sea swells & distant tanker silhouette -->
      <rect x="0" y="905" width="1080" height="445" fill="#0A3744"/>
      <line x1="485" y1="905" x2="1080" y2="905" stroke="#5EEAD4" stroke-opacity="0.45" stroke-width="2"/>
      <polygon points="785,905 935,905 948,888 776,888" fill="#091832"/>
      <rect x="892" y="866" width="34" height="22" fill="#0E241E"/>
      <circle cx="912" cy="874" r="2.5" fill="#FFF9E2"/>
      <g stroke="#5EEAD4" stroke-opacity="0.38" stroke-width="2.5" fill="none">
        <path d="M 480 960 Q 640 942 800 960 T 1080 960"/>
        <path d="M 455 1045 Q 625 1024 795 1045 T 1080 1045"/>
        <path d="M 420 1140 Q 610 1118 800 1140 T 1080 1140"/>
        <path d="M 380 1245 Q 595 1222 810 1245 T 1080 1245"/>
      </g>
      <!-- Stratified Aktau limestone coastal cliff with sunlit & shadowed fissures -->
      <polygon points="0,1350 0,720 485,720 538,912 478,1120 420,1350" fill="#102C25" stroke="#C4A063" stroke-opacity="0.52" stroke-width="2.5"/>
      <polygon points="385,720 485,720 538,912 478,1120 420,1350 325,1350" fill="#0B201B" fill-opacity="0.58"/>
      <!-- Coastal limestone breakwater boulders & sea-foam surf line -->
      <path d="M 476 1120 L 538 912 L 598 925 L 558 1020 L 495 1135 Z" fill="#14362E" stroke="#C4A063" stroke-opacity="0.4" stroke-width="2"/>
      <path d="M 525 918 Q 595 928 648 915 M 482 1068 Q 545 1082 595 1070" fill="none" stroke="#99F6E4" stroke-opacity="0.72" stroke-width="4" stroke-linecap="round"/>
      <g stroke="#E7D8BE" stroke-opacity="0.28" stroke-width="2.2">
        <line x1="0" y1="775" x2="495" y2="775"/><line x1="0" y1="835" x2="514" y2="835"/>
        <line x1="0" y1="900" x2="532" y2="900"/><line x1="0" y1="985" x2="495" y2="985"/>
        <line x1="0" y1="1080" x2="465" y2="1080"/><line x1="0" y1="1185" x2="440" y2="1185"/>
      </g>
      <!-- Seawall concrete promenade plinth + cliffside railing & streetlamp -->
      <rect x="90" y="704" width="390" height="16" rx="3" fill="#C4A063"/>
      <line x1="115" y1="684" x2="475" y2="684" stroke="#E7D8BE" stroke-opacity="0.65" stroke-width="2"/>
      <line x1="455" y1="704" x2="455" y2="660" stroke="#E7D8BE" stroke-width="2.5"/>
      <circle cx="455" cy="656" r="5" fill="#FFF9E2"/>
      <!-- Aktau Microdistrict-4 seaside residential block with recessed balcony tiers -->
      <rect x="155" y="538" width="275" height="166" fill="#173F35" stroke="#E7D8BE" stroke-width="3"/>
      <rect x="145" y="526" width="295" height="12" fill="#E7D8BE"/>
      <g fill="#0E241E" stroke="#C4A063" stroke-opacity="0.45" stroke-width="1.5">
        ${[552, 598, 644].flatMap((wy) =>
          [178, 232, 286, 340, 394].map((wx) => `<rect x="${wx}" y="${wy}" width="26" height="30" rx="2"/><rect x="${wx + 3}" y="${wy + 3}" width="20" height="16" fill="#F8ECCD" fill-opacity="0.65" stroke="none"/>`)
        ).join('')}
      </g>
      <!-- Bolted Rooftop Lighthouse Penthouse & Striped Tower -->
      <rect x="305" y="498" width="120" height="28" fill="#0E241E" stroke="#C4A063" stroke-width="2.5"/>
      <polygon points="325,498 336,334 394,334 405,498" fill="#F5F5F0" stroke="#173F35" stroke-width="3.5"/>
      <polygon points="330,430 400,430 397,386 333,386" fill="#B64632"/>
      <circle cx="365" cy="462" r="7" fill="#0E241E" stroke="#C4A063" stroke-width="2"/>
      <circle cx="365" cy="362" r="7" fill="#0E241E" stroke="#C4A063" stroke-width="2"/>
      <!-- Cantilevered gallery balcony + railing + Fresnel lantern cupola -->
      <rect x="315" y="326" width="100" height="12" rx="3" fill="#0E241E" stroke="#C4A063" stroke-width="2"/>
      <rect x="336" y="282" width="58" height="44" fill="#FFF9E2" stroke="#173F35" stroke-width="3"/>
      <line x1="355" y1="282" x2="355" y2="326" stroke="#173F35" stroke-width="2"/>
      <line x1="375" y1="282" x2="375" y2="326" stroke="#173F35" stroke-width="2"/>
      <polygon points="320,282 365,238 410,282" fill="#0E241E" stroke="#C4A063" stroke-width="3"/>
      <line x1="365" y1="238" x2="365" y2="212" stroke="#FFF2CC" stroke-width="3"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-land-18',
    'Astana Grand Mosque & Esil River Reflection',
    'Kazakhstan Landmarks',
    1080,
    1350,
    'Soaring ribbed turquoise dome on windowed drum, grand limestone Pishtaq portal, multi-tiered minarets, and Esil mirror water reflection.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="mosqSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#081429"/><stop offset="65%" stop-color="#173F35"/><stop offset="100%" stop-color="#9B7845"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#mosqSky)"/>
      <!-- 4 Multi-tiered Octagonal Minarets with Sherefe balconies & Crescents -->
      <g fill="#F5F5F0" stroke="#C4A063" stroke-width="2">
        <rect x="155" y="305" width="26" height="635"/><rect x="148" y="455" width="40" height="12" rx="3" fill="#C4A063"/><polygon points="149,305 168,245 187,305" fill="#C4A063"/>
        <rect x="285" y="365" width="22" height="575"/><rect x="279" y="505" width="34" height="10" rx="3" fill="#C4A063"/><polygon points="279,365 296,312 313,365" fill="#C4A063"/>
        <rect x="773" y="365" width="22" height="575"/><rect x="767" y="505" width="34" height="10" rx="3" fill="#C4A063"/><polygon points="767,365 784,312 801,365" fill="#C4A063"/>
        <rect x="899" y="305" width="26" height="635"/><rect x="892" y="455" width="40" height="12" rx="3" fill="#C4A063"/><polygon points="893,305 912,245 931,305" fill="#C4A063"/>
      </g>
      <g stroke="#ECC266" stroke-width="3">
        <line x1="168" y1="245" x2="168" y2="218"/><line x1="296" y1="312" x2="296" y2="288"/>
        <line x1="784" y1="312" x2="784" y2="288"/><line x1="912" y1="245" x2="912" y2="218"/>
      </g>
      <!-- Secondary cascade turquoise domes -->
      <path d="M 305 650 Q 305 565 362 548 Q 418 565 418 650 Z" fill="#0B7B72" stroke="#E7D8BE" stroke-width="2.5"/>
      <path d="M 662 650 Q 662 565 718 548 Q 775 565 775 650 Z" fill="#0B7B72" stroke="#E7D8BE" stroke-width="2.5"/>
      <!-- Grand Fluted Turquoise Dome & Windowed Drum -->
      <path d="M 380 580 Q 380 390 540 345 Q 700 390 700 580 Z" fill="#0D9488" stroke="#E7D8BE" stroke-width="4"/>
      <g stroke="#5EEAD4" stroke-opacity="0.48" stroke-width="2" fill="none">
        <path d="M 540 345 L 540 580"/><path d="M 465 375 Q 438 470 438 580"/><path d="M 615 375 Q 642 470 642 580"/>
      </g>
      <rect x="380" y="580" width="320" height="70" fill="#173F35" stroke="#E7D8BE" stroke-width="2.5"/>
      <g fill="#5EEAD4" fill-opacity="0.55">
        ${Array.from({ length: 9 }, (_, i) => `<rect x="${404 + i * 32}" y="596" width="14" height="36" rx="7"/>`).join('')}
      </g>
      <line x1="540" y1="345" x2="540" y2="285" stroke="#ECC266" stroke-width="4"/>
      <circle cx="540" cy="278" r="10" fill="#ECC266"/>
      <!-- Marble prayer hall with Pishtaq portal & colonnade side arches -->
      <rect x="240" y="650" width="600" height="290" fill="#F8F5EE" stroke="#C4A063" stroke-width="3"/>
      <rect x="445" y="620" width="190" height="320" fill="#F4EFE4" stroke="#C4A063" stroke-width="3.5"/>
      <path d="M 468 940 L 468 755 Q 540 675 612 755 L 612 940 Z" fill="#173F35" stroke="#C4A063" stroke-width="3"/>
      <g fill="#0E241E" fill-opacity="0.72">
        <path d="M 275 940 L 275 815 Q 305 780 335 815 L 335 940 Z"/>
        <path d="M 365 940 L 365 815 Q 395 780 425 815 L 425 940 Z"/>
        <path d="M 655 940 L 655 815 Q 685 780 715 815 L 715 940 Z"/>
        <path d="M 745 940 L 745 815 Q 775 780 805 815 L 805 940 Z"/>
      </g>
      <!-- Stone embankment wall above Esil river reflection -->
      <rect x="0" y="940" width="1080" height="16" fill="#C4A063"/>
      <rect x="0" y="956" width="1080" height="394" fill="#0A1D24"/>
      <g fill-opacity="0.2">
        <rect x="240" y="956" width="600" height="120" fill="#F8F5EE"/>
        <path d="M 380 1076 Q 380 1245 540 1278 Q 700 1245 700 1076 Z" fill="#0D9488"/>
        <rect x="155" y="956" width="26" height="275" fill="#F5F5F0"/><rect x="285" y="956" width="22" height="230" fill="#F5F5F0"/>
        <rect x="773" y="956" width="22" height="230" fill="#F5F5F0"/><rect x="899" y="956" width="26" height="275" fill="#F5F5F0"/>
      </g>
      <g stroke="#5EEAD4" stroke-opacity="0.34" stroke-width="3">
        <line x1="160" y1="1015" x2="920" y2="1015"/><line x1="220" y1="1100" x2="860" y2="1100"/><line x1="280" y1="1185" x2="800" y2="1185"/>
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-land-19',
    'Almaty — Ascension Cathedral (Zenkov) Autumn Park',
    'Kazakhstan Landmarks',
    1080,
    1350,
    'Authentic Russian-Revival timber elevation of Almaty’s Zenkov Cathedral with buttercream clapboard walls, white carved trims, five golden onion domes, belfry, and autumn birches.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="zenSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0D231D"/><stop offset="68%" stop-color="#173F35"/><stop offset="100%" stop-color="#9B7845"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#zenSky)"/>
      <circle cx="810" cy="225" r="66" fill="#F8ECCD" fill-opacity="0.88"/>
      <!-- Soft distant Zailiyskiy Alatau alpine mist -->
      <polygon points="0,880 190,660 440,810 735,610 1080,835 1080,1040 0,1040" fill="#102C25" fill-opacity="0.68"/>
      <!-- Main Buttercream Timber Nave & Flanking Chapels -->
      <rect x="200" y="655" width="680" height="355" fill="#F2CB6B" stroke="#173F35" stroke-width="4"/>
      <g stroke="#B88E38" stroke-opacity="0.35" stroke-width="1.8">
        ${Array.from({ length: 12 }, (_, y) => `<line x1="204" y1="${682 + y * 28}" x2="876" y2="${682 + y * 28}"/>`).join('')}
      </g>
      <!-- Crisp White Timber Pilasters & Cornice Moldings -->
      <g fill="#FAF4E8" stroke="#173F35" stroke-width="2">
        <rect x="200" y="655" width="24" height="355"/><rect x="358" y="655" width="22" height="355"/>
        <rect x="700" y="655" width="22" height="355"/><rect x="856" y="655" width="24" height="355"/>
        <rect x="190" y="642" width="700" height="20" rx="3"/>
      </g>
      <!-- Carved Arched Nalichniki Cathedral Windows -->
      <g fill="#173F35" stroke="#FAF4E8" stroke-width="3.5">
        <path d="M 262 860 L 262 732 Q 290 698 318 732 L 318 860 Z"/>
        <path d="M 762 860 L 762 732 Q 790 698 818 732 L 818 860 Z"/>
      </g>
      <g stroke="#FAF4E8" stroke-opacity="0.55" stroke-width="2">
        <line x1="290" y1="716" x2="290" y2="860"/><line x1="262" y1="785" x2="318" y2="785"/>
        <line x1="790" y1="716" x2="790" y2="860"/><line x1="762" y1="785" x2="818" y2="785"/>
      </g>
      <!-- Flanking Emerald Gabled Chapels + Onion Domes + Filigree Crosses -->
      <polygon points="212,642 290,542 368,642" fill="#1E5144" stroke="#FAF4E8" stroke-width="3"/>
      <rect x="266" y="492" width="48" height="52" fill="#FAF4E8" stroke="#173F35" stroke-width="2.5"/>
      <path d="M 260 492 Q 248 452 290 416 Q 332 452 320 492 Z" fill="#ECC266" stroke="#173F35" stroke-width="2.5"/>
      <path d="M 290 416 L 290 378 M 278 394 L 302 394" stroke="#FFF9E2" stroke-width="3" stroke-linecap="round"/>
      <polygon points="712,642 790,542 868,642" fill="#1E5144" stroke="#FAF4E8" stroke-width="3"/>
      <rect x="766" y="492" width="48" height="52" fill="#FAF4E8" stroke="#173F35" stroke-width="2.5"/>
      <path d="M 760 492 Q 748 452 790 416 Q 832 452 820 492 Z" fill="#ECC266" stroke="#173F35" stroke-width="2.5"/>
      <path d="M 790 416 L 790 378 M 778 394 L 802 394" stroke="#FFF9E2" stroke-width="3" stroke-linecap="round"/>
      <!-- Central High Nave Belfry Tier with Bells & Great Golden Onion Dome -->
      <rect x="442" y="445" width="196" height="205" fill="#F4D37C" stroke="#173F35" stroke-width="4"/>
      <rect x="432" y="436" width="216" height="18" fill="#FAF4E8" stroke="#173F35" stroke-width="2"/>
      <path d="M 484 592 L 484 492 Q 508 472 532 492 L 532 592 Z" fill="#173F35" stroke="#FAF4E8" stroke-width="2.5"/>
      <path d="M 548 592 L 548 492 Q 572 472 596 492 L 596 592 Z" fill="#173F35" stroke="#FAF4E8" stroke-width="2.5"/>
      <path d="M 498 532 L 518 532 L 522 558 L 494 558 Z M 562 532 L 582 532 L 586 558 L 558 558 Z" fill="#C4A063"/>
      <polygon points="436,436 540,316 644,436" fill="#1E5144" stroke="#FAF4E8" stroke-width="3.5"/>
      <rect x="504" y="264" width="72" height="55" fill="#FAF4E8" stroke="#173F35" stroke-width="3"/>
      <path d="M 496 264 Q 482 210 540 168 Q 598 210 584 264 Z" fill="#ECC266" stroke="#FFF9E2" stroke-width="3"/>
      <path d="M 540 168 L 540 116 M 522 136 L 558 136" stroke="#FFF9E2" stroke-width="3.5" stroke-linecap="round"/>
      <!-- Grounded Vaulted Entrance Portico (Kryltso) with Columns & Steps -->
      <rect x="452" y="695" width="176" height="315" fill="#E9BA56" stroke="#173F35" stroke-width="3.5"/>
      <polygon points="438,695 540,622 642,695" fill="#1E5144" stroke="#FAF4E8" stroke-width="3.5"/>
      <rect x="466" y="705" width="18" height="305" fill="#FAF4E8" stroke="#173F35" stroke-width="2"/>
      <rect x="596" y="705" width="18" height="305" fill="#FAF4E8" stroke="#173F35" stroke-width="2"/>
      <path d="M 494 1010 L 494 835 Q 540 785 586 835 L 586 1010 Z" fill="#8C2F20" stroke="#FAF4E8" stroke-width="4"/>
      <rect x="130" y="1010" width="820" height="22" rx="4" fill="#E7D8BE" stroke="#173F35" stroke-width="2"/>
      <!-- Panfilov Park White-Barked Birch & Autumn Oak Trees -->
      <g>
        <path d="M 115 1032 L 115 885 M 115 950 L 75 900 M 115 925 L 155 885" stroke="#FAF4E8" stroke-width="8" stroke-linecap="round"/>
        <circle cx="115" cy="860" r="78" fill="#B64632" fill-opacity="0.88"/>
        <circle cx="72" cy="895" r="56" fill="#D99B52" fill-opacity="0.85"/>
        <circle cx="152" cy="895" r="54" fill="#9B4D32" fill-opacity="0.85"/>
        <path d="M 965 1032 L 965 885 M 965 950 L 925 900 M 965 925 L 1005 885" stroke="#FAF4E8" stroke-width="8" stroke-linecap="round"/>
        <circle cx="965" cy="860" r="78" fill="#D4B072" fill-opacity="0.88"/>
        <circle cx="922" cy="895" r="56" fill="#9B7845" fill-opacity="0.85"/>
        <circle cx="1002" cy="895" r="54" fill="#B64632" fill-opacity="0.85"/>
      </g>
      <rect x="0" y="1032" width="1080" height="318" fill="#0B1F1A"/>
      <polygon points="415,1032 665,1032 760,1350 320,1350" fill="#173F35" stroke="#C4A063" stroke-opacity="0.38" stroke-width="2"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-land-20',
    'Big Almaty Lake (BAO) — Glacial Mountain Bowl',
    'Kazakhstan Landmarks',
    1080,
    1350,
    'High-altitude glacial basin of Big Almaty Lake ringed by snow-faceted Peak Sovetov ridges, hanging glaciers, Tien Shan spruces, and mirrored turquoise water.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="baoSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#091834"/><stop offset="100%" stop-color="#1E5144"/>
        </linearGradient>
        <linearGradient id="baoWater" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#14AEA4"/><stop offset="56%" stop-color="#0B6D6B"/><stop offset="100%" stop-color="#052426"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#baoSky)"/>
      <circle cx="235" cy="230" r="52" fill="#FFF9E2" fill-opacity="0.88"/>
      <!-- Faceted Alpine Peaks (Sovetov, Ozerny, Turist) with crisp glacial couloirs -->
      <polygon points="0,785 185,425 390,615 565,310 785,600 950,380 1080,575 1080,825 0,825" fill="#102C25"/>
      <polygon points="565,310 785,600 565,815" fill="#0B1E1A" fill-opacity="0.6"/>
      <polygon points="185,425 390,615 185,785" fill="#0B1E1A" fill-opacity="0.56"/>
      <polygon points="565,310 648,452 565,418 565,510 492,462" fill="#FFFFFF"/>
      <polygon points="185,425 248,528 185,500 128,538" fill="#E2E8F0"/>
      <polygon points="950,380 1018,492 950,470 888,506" fill="#F8FAFC"/>
      <!-- Intersecting pine-forested canyon slopes framing the turquoise basin -->
      <polygon points="0,715 360,820 0,875" fill="#0D2620"/>
      <polygon points="1080,695 720,820 1080,875" fill="#0B1F1A"/>
      <!-- Glacial Turquoise Lake & Mirrored Snow-Pyramid Reflection -->
      <path d="M 0 805 Q 540 765 1080 805 L 1080 1350 L 0 1350 Z" fill="url(#baoWater)"/>
      <polygon points="185,805 245,980 390,895 565,1125 785,905 950,1045 1080,885 1080,805 0,805" fill="#0A2B29" fill-opacity="0.34"/>
      <g stroke="#99F6E4" stroke-opacity="0.45" stroke-width="2.5">
        <line x1="120" y1="865" x2="960" y2="865"/><line x1="190" y1="955" x2="890" y2="955"/>
        <line x1="250" y1="1055" x2="830" y2="1055"/>
      </g>
      <!-- Foreground moraine boulders & lush shoreline Tien Shan pines -->
      <path d="M 0 1205 Q 245 1135 510 1230 Q 790 1120 1080 1210 L 1080 1350 L 0 1350 Z" fill="#071614"/>
      <g fill="#0A1D18">
        ${[55, 115, 185, 250, 835, 902, 968, 1025].map((x, idx) => {
          const h = idx % 2 === 0 ? 185 : 140;
          return `<polygon points="${x - 32},1240 ${x},${1240 - h} ${x + 32},1240"/>`;
        }).join('')}
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-land-21',
    'Katon-Karagay & Belukha Peak — East Altai',
    'Kazakhstan Landmarks',
    1080,
    1350,
    'Twin-horned snow peak of Belukha above three receding Altai cedar taiga ridges, winding Bukhtarma river, and grounded Altai timber cabin.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="altSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0D2042"/><stop offset="56%" stop-color="#1F4D5E"/><stop offset="100%" stop-color="#E7D8BE"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#altSky)"/>
      <circle cx="810" cy="235" r="68" fill="#FFF9E2" fill-opacity="0.88"/>
      <!-- Twin Belukha Peaks (Western & Eastern Horns) with glacial arêtes -->
      <polygon points="0,840 185,590 360,670 485,330 555,445 622,306 808,635 1080,545 1080,880 0,880" fill="#173F35"/>
      <polygon points="485,330 555,445 485,780 390,780" fill="#0E241E" fill-opacity="0.54"/>
      <polygon points="622,306 808,635 622,790" fill="#0E241E" fill-opacity="0.54"/>
      <polygon points="485,330 545,455 475,445 418,495" fill="#FFFFFF"/>
      <polygon points="622,306 698,468 622,445 555,468" fill="#F8FAFC"/>
      <!-- Midground misty cedar valley slope -->
      <path d="M 0 770 Q 285 695 560 775 T 1080 735 L 1080 880 L 0 880 Z" fill="#12322A"/>
      <!-- Foreground Altai Valley & Serpentine Bukhtarma River -->
      <path d="M 0 855 Q 540 785 1080 865 L 1080 1350 L 0 1350 Z" fill="#0E241E"/>
      <path d="M 485 855 Q 615 965 460 1090 Q 345 1205 535 1350 L 725 1350 Q 545 1210 645 1090 Q 745 965 555 855 Z" fill="#38988F"/>
      <path d="M 520 870 Q 645 970 515 1090 Q 435 1205 615 1350" fill="none" stroke="#99F6E4" stroke-opacity="0.48" stroke-width="2.5"/>
      <!-- Grounded Altai timber log cabin (izba) with smoke, eaves & golden window -->
      <path d="M 804 912 Q 790 875 815 842" fill="none" stroke="#FFF2CC" stroke-opacity="0.42" stroke-width="4" stroke-linecap="round"/>
      <rect x="798" y="914" width="12" height="24" fill="#475569"/>
      <rect x="742" y="955" width="84" height="44" fill="#6E4E24" stroke="#E7D8BE" stroke-width="2"/>
      <polygon points="730,955 784,918 838,955" fill="#8C2F20" stroke="#E7D8BE" stroke-width="2.5"/>
      <rect x="768" y="968" width="18" height="18" fill="#FFF2CC" stroke="#3D2912" stroke-width="1.5"/>
      <!-- Dense Layered Siberian Cedar Taiga -->
      <g fill="#081713">
        ${[45, 95, 148, 202, 255, 855, 905, 955, 1005, 1045].map((x, idx) => {
          const h = idx % 2 === 0 ? 195 : 155;
          return `<polygon points="${x - 30},1065 ${x},${1065 - h} ${x + 30},1065"/>`;
        }).join('')}
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-land-22',
    'Aktau Striped Chalk Mountains — Altyn-Emel',
    'Kazakhstan Landmarks',
    1080,
    1350,
    'Geological badland amphitheater of Altyn-Emel with curved sedimentary white, rose, terracotta, and ochre ribbons, faceted shadow flutes, and dry wadi fans.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="aktSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#142E5C"/><stop offset="60%" stop-color="#38988F"/><stop offset="100%" stop-color="#FAF4E8"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#aktSky)"/>
      <circle cx="810" cy="235" r="56" fill="#FFF9E2" fill-opacity="0.88"/>
      <!-- Primary Sculpted Chalk Ridge Silhouette -->
      <path d="M 0 885 L 180 540 L 340 690 L 540 430 L 755 660 L 920 510 L 1080 790 L 1080 1350 L 0 1350 Z" fill="#F4EFE4"/>
      <!-- Smooth Curved Sedimentary Strata Bands wrapping the Chalk Badlands -->
      <path d="M 92 708 Q 320 620 540 562 Q 760 620 985 696 L 1080 845 L 0 875 Z" fill="#D99B52" fill-opacity="0.64"/>
      <path d="M 0 835 Q 260 725 540 760 Q 820 795 1080 770 L 1080 995 L 0 995 Z" fill="#B64632" fill-opacity="0.72"/>
      <!-- Faceted Eastern Shadow Flutes giving 3D sculpted volume -->
      <polygon points="540,430 755,660 635,980 520,980" fill="#6E4E24" fill-opacity="0.28"/>
      <polygon points="180,540 340,690 250,980 155,980" fill="#6E4E24" fill-opacity="0.24"/>
      <polygon points="920,510 1080,790 980,980 885,980" fill="#6E4E24" fill-opacity="0.26"/>
      <!-- Branching rainwater erosion rill linework -->
      <g stroke="#6E4E24" stroke-opacity="0.36" stroke-width="2.2" fill="none">
        <path d="M 540 430 Q 490 680 430 960"/><path d="M 540 430 Q 590 680 650 960"/>
        <path d="M 180 540 Q 140 740 95 960"/><path d="M 920 510 Q 875 725 835 960"/>
      </g>
      <!-- Foreground dry alluvial desert wash -->
      <path d="M 0 975 Q 360 890 720 985 T 1080 950 L 1080 1350 L 0 1350 Z" fill="#8A6734"/>
      <path d="M 0 1125 Q 410 1045 780 1135 T 1080 1095 L 1080 1350 L 0 1350 Z" fill="#173F35"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-land-23',
    'Astana Nurzhol Axis — Ak Orda, Baiterek & Khan Shatyr',
    'Kazakhstan Landmarks',
    1080,
    1350,
    'Architectural skyline uniting Khan Shatyr diagrid tent, Baiterek lattice, and Ak Orda palace portico anchored along the Esil embankment.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="axisSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#091832"/><stop offset="68%" stop-color="#173F35"/><stop offset="100%" stop-color="#C4A063"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#axisSky)"/>
      <circle cx="540" cy="400" r="245" fill="#F8ECCD" fill-opacity="0.1"/>
      <circle cx="540" cy="400" r="155" fill="#F8ECCD" fill-opacity="0.08"/>
      <!-- Khan Shatyr (Left) with radial cables & rings -->
      <path d="M 88 945 Q 165 820 250 562 L 266 568 Q 306 795 368 945 Z" fill="#E7D8BE" fill-opacity="0.24" stroke="#F8ECCD" stroke-width="3.5"/>
      <line x1="258" y1="565" x2="278" y2="492" stroke="#FFF2CC" stroke-width="3.5"/>
      <path d="M 162 945 Q 208 785 256 565 M 298 945 Q 285 785 262 567 M 155 825 Q 250 845 335 825" fill="none" stroke="#E7D8BE" stroke-opacity="0.45" stroke-width="1.8"/>
      <!-- Baiterek Tower (Centerpiece) with hyperboloid steel lattice -->
      <path d="M 505 945 L 520 475 C 508 425, 482 395, 474 362 L 508 380 L 540 328 L 572 380 L 606 362 C 598 395, 572 425, 560 475 L 575 945 Z" fill="#F5F5F0" fill-opacity="0.14" stroke="#FFFFFF" stroke-width="3.5"/>
      <path d="M 524 945 L 532 475 M 556 945 L 548 475 M 512 720 L 568 720 M 516 590 L 564 590" fill="none" stroke="#F8ECCD" stroke-opacity="0.52" stroke-width="1.8"/>
      <circle cx="540" cy="400" r="52" fill="#ECC266" stroke="#FFF2CC" stroke-width="3"/>
      <!-- Ak Orda Presidential Palace (Right) -->
      <rect x="690" y="750" width="295" height="195" fill="#F8F5EE" stroke="#C4A063" stroke-width="3"/>
      <rect x="752" y="708" width="170" height="42" fill="#E7D8BE" stroke="#C4A063" stroke-width="2.5"/>
      <path d="M 775 708 Q 775 585 837 548 Q 899 585 899 708 Z" fill="#0D9488" stroke="#E7D8BE" stroke-width="3.5"/>
      <line x1="837" y1="548" x2="837" y2="472" stroke="#ECC266" stroke-width="4"/>
      <g fill="#173F35" fill-opacity="0.58">
        ${Array.from({ length: 6 }, (_, i) => `<rect x="${712 + i * 44}" y="775" width="16" height="145"/>`).join('')}
      </g>
      <!-- Esil Granite Embankment Wall & Mirror Reflection -->
      <rect x="0" y="945" width="1080" height="16" fill="#C4A063"/>
      <rect x="0" y="961" width="1080" height="389" fill="#0A1A15"/>
      <g fill-opacity="0.22">
        <path d="M 508 961 L 522 1210 L 558 1210 L 572 961 Z" fill="#F8ECCD"/>
        <circle cx="540" cy="1235" r="42" fill="#ECC266"/>
        <rect x="690" y="961" width="295" height="125" fill="#F8F5EE"/>
        <path d="M 775 1086 Q 775 1185 837 1210 Q 899 1185 899 1086 Z" fill="#0D9488"/>
      </g>
      <g stroke="#5EEAD4" stroke-opacity="0.28" stroke-width="2.5">
        <line x1="160" y1="1030" x2="920" y2="1030"/><line x1="240" y1="1125" x2="840" y2="1125"/><line x1="300" y1="1220" x2="780" y2="1220"/>
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-land-24',
    'Korgalzhyn Wetlands — Northernmost Flamingos',
    'Kazakhstan Landmarks',
    1080,
    1350,
    'Anatomically sculpted pink flamingos wading and flying across golden-hour steppe reeds in Lake Tengiz Reserve with cattail silhouettes.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="flamSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#16213D"/><stop offset="56%" stop-color="#A84A54"/><stop offset="100%" stop-color="#ECC266"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#flamSky)"/>
      <circle cx="540" cy="525" r="205" fill="#FFF2CC" fill-opacity="0.45"/>
      <!-- Distant banking flamingo silhouette across steppe sunset disk -->
      <path d="M 485 450 Q 525 438 565 446 Q 605 408 655 415 Q 618 440 578 455 Q 545 478 518 485 L 472 480 Z" fill="#0E241E" fill-opacity="0.72"/>
      <rect x="0" y="795" width="1080" height="555" fill="#0E241E"/>
      <rect x="0" y="795" width="1080" height="140" fill="#8C4854" fill-opacity="0.34"/>
      <!-- Left Wading Flamingo with curved wing coverts, ankle joint & S-neck -->
      <ellipse cx="415" cy="795" rx="48" ry="25" fill="#F4A4A4"/>
      <path d="M 380 792 Q 415 776 448 795" fill="none" stroke="#D97078" stroke-width="3"/>
      <path d="M 455 792 C 505 765, 490 645, 455 642 C 440 642, 434 654, 434 654" fill="none" stroke="#F4A4A4" stroke-width="11" stroke-linecap="round"/>
      <path d="M 434 652 L 420 666 L 434 662 Z" fill="#0A1A15"/>
      <path d="M 408 818 L 408 955 M 424 818 L 444 872 L 415 902" fill="none" stroke="#173F35" stroke-width="4.5" stroke-linecap="round"/>
      <!-- Right Wading Flamingo -->
      <ellipse cx="685" cy="832" rx="42" ry="21" fill="#F4A4A4"/>
      <path d="M 652 829 Q 685 815 714 832" fill="none" stroke="#D97078" stroke-width="2.5"/>
      <path d="M 650 829 C 605 805, 620 700, 650 698 C 664 698, 670 708, 670 708" fill="none" stroke="#F4A4A4" stroke-width="10" stroke-linecap="round"/>
      <path d="M 670 706 L 684 720 L 670 716 Z" fill="#0A1A15"/>
      <path d="M 678 852 L 678 975 M 694 852 L 694 975" fill="none" stroke="#173F35" stroke-width="4.5" stroke-linecap="round"/>
      <!-- Water reflection ripples around ankles -->
      <g stroke="#FFF2CC" stroke-opacity="0.38" stroke-width="2.5" fill="none">
        <ellipse cx="408" cy="958" rx="46" ry="8"/><ellipse cx="686" cy="978" rx="48" ry="8"/>
      </g>
      <!-- Foreground reeds & botanical cattails -->
      <g stroke="#081713" stroke-width="5" stroke-linecap="round">
        <line x1="125" y1="1350" x2="170" y2="910"/><line x1="165" y1="1350" x2="215" y2="975"/>
        <line x1="920" y1="1350" x2="875" y2="925"/><line x1="960" y1="1350" x2="915" y2="990"/>
      </g>
      <rect x="155" y="925" width="14" height="58" rx="7" transform="rotate(6 162 954)" fill="#3B2518"/>
      <rect x="874" y="942" width="14" height="58" rx="7" transform="rotate(-6 881 971)" fill="#3B2518"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-land-25',
    'Sairam-Ugam Gorge — Limestone Canyon & Waterfall',
    'Kazakhstan Landmarks',
    1080,
    1350,
    'Architectural landscape line-art of southern Kazakhstan’s Sairam-Ugam limestone canyon, alpine cascade waterfall, and juniper cliffs.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="sairSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#091834"/><stop offset="65%" stop-color="#173F35"/><stop offset="100%" stop-color="#C4A063"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#sairSky)"/>
      <circle cx="540" cy="295" r="68" fill="#F8ECCD" fill-opacity="0.88"/>
      <!-- High limestone peak behind gorge -->
      <polygon points="145,765 540,335 935,765" fill="#1E5144" stroke="#E7D8BE" stroke-opacity="0.38" stroke-width="2.5"/>
      <polygon points="540,335 628,470 540,442 458,475" fill="#F8FAFC"/>
      <!-- Flanking canyon cliffs with faceted shadows & juniper crowns -->
      <polygon points="0,415 435,595 360,1040 0,1080" fill="#102C25" stroke="#C4A063" stroke-opacity="0.45" stroke-width="2.5"/>
      <polygon points="1080,435 645,595 720,1040 1080,1080" fill="#0B1F1A" stroke="#C4A063" stroke-opacity="0.45" stroke-width="2.5"/>
      <g fill="#081713">
        <polygon points="115,505 145,420 175,505"/><polygon points="895,525 925,440 955,525"/>
      </g>
      <!-- Cascading Sairam waterfall plunging cleanly into turquoise pool -->
      <polygon points="492,695 588,695 628,1045 452,1045" fill="#99F6E4" fill-opacity="0.74"/>
      <g stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="3">
        <line x1="510" y1="715" x2="495" y2="1030"/><line x1="540" y1="705" x2="540" y2="1035"/><line x1="570" y1="715" x2="585" y2="1030"/>
      </g>
      <rect x="0" y="1035" width="1080" height="315" fill="#0A3433"/>
      <ellipse cx="540" cy="1050" rx="210" ry="26" fill="#CCFBF1" fill-opacity="0.48"/>
      <ellipse cx="540" cy="1050" rx="280" ry="34" fill="none" stroke="#5EEAD4" stroke-opacity="0.48" stroke-width="2.5"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-land-26',
    'Karkaraly — Shaitankol Granite Basin & Pines',
    'Kazakhstan Landmarks',
    1080,
    1350,
    'Minimalist vector illustration of Karkaraly’s legendary mountain tarn Shaitankol framed by stacked cushion-weathered granite tors and pines.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#173F35"/>
      <circle cx="540" cy="340" r="175" fill="#F8ECCD" fill-opacity="0.16"/>
      <circle cx="540" cy="340" r="95" fill="#F8ECCD" fill-opacity="0.88"/>
      <!-- Stacked cushion-weathered Karkaraly granite boulders framing basin -->
      <path d="M 0 885 L 0 580 Q 130 515 245 585 Q 350 615 415 785 L 415 885 Z" fill="#475569" stroke="#E7D8BE" stroke-opacity="0.42" stroke-width="2.5"/>
      <path d="M 1080 885 L 1080 560 Q 930 500 815 580 Q 715 620 665 785 L 665 885 Z" fill="#334155" stroke="#E7D8BE" stroke-opacity="0.42" stroke-width="2.5"/>
      <g stroke="#CBD5E1" stroke-opacity="0.28" stroke-width="2" fill="none">
        <path d="M 35 660 Q 185 635 320 675"/><path d="M 745 655 Q 895 625 1045 665"/>
      </g>
      <g fill="#081713">
        <polygon points="85,610 120,455 155,610"/><polygon points="165,615 205,435 245,615"/>
        <polygon points="845,610 885,440 925,610"/><polygon points="935,595 970,465 1005,595"/>
      </g>
      <!-- Glassy high-altitude Shaitankol forest lake -->
      <rect x="0" y="885" width="1080" height="465" fill="#0B3B48"/>
      <line x1="0" y1="885" x2="1080" y2="885" stroke="#99F6E4" stroke-opacity="0.4" stroke-width="2"/>
      <ellipse cx="540" cy="1080" rx="340" ry="44" fill="#0D9488" fill-opacity="0.42"/>
      <g stroke="#99F6E4" stroke-opacity="0.34" stroke-width="2.5">
        <line x1="160" y1="955" x2="920" y2="955"/><line x1="220" y1="1045" x2="860" y2="1045"/><line x1="180" y1="1145" x2="900" y2="1145"/>
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-land-27',
    'Almaty Hotel Kazakhstan — Golden Crown Modernist Tower',
    'Kazakhstan Landmarks',
    1080,
    1350,
    'Architectural elevation of Almaty’s landmark 1977 Hotel Kazakhstan skyscraper with chamfered wings and scalloped golden Kazakh finial against Tien Shan peaks.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="hkSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#091834"/><stop offset="68%" stop-color="#173F35"/><stop offset="100%" stop-color="#9B7845"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#hkSky)"/>
      <polygon points="0,955 245,660 515,825 815,595 1080,820 1080,1045 0,1045" fill="#102C25"/>
      <polygon points="815,595 885,685 815,660 745,695" fill="#F8FAFC" fill-opacity="0.72"/>
      <!-- Stepped modernist podium & cantilevered entry canopy -->
      <rect x="280" y="965" width="520" height="80" fill="#173F35" stroke="#E7D8BE" stroke-width="3"/>
      <polygon points="365,965 395,932 685,932 715,965" fill="#C4A063"/>
      <!-- Chamfered side wings & prominent curved central bay of Hotel Kazakhstan -->
      <rect x="392" y="346" width="296" height="586" fill="#C4B699" stroke="#173F35" stroke-width="3.5"/>
      <rect x="430" y="335" width="220" height="597" fill="#FAF4E8" stroke="#173F35" stroke-width="3.5"/>
      <!-- Vertical modernist fin piers & crisp horizontal spandrel bands -->
      <g stroke="#173F35" stroke-width="2.5">
        ${Array.from({ length: 7 }, (_, c) => `<line x1="${446 + c * 31}" y1="335" x2="${446 + c * 31}" y2="932"/>`).join('')}
        ${Array.from({ length: 18 }, (_, r) => `<line x1="400" y1="${370 + r * 30}" x2="680" y2="${370 + r * 30}"/>`).join('')}
      </g>
      <!-- Scalloped Golden Kazakh Crown at Tower Summit -->
      <path d="M 382 335 L 382 254 L 420 290 L 462 230 L 502 282 L 540 204 L 578 282 L 618 230 L 660 290 L 698 254 L 698 335 Z" fill="#ECC266" stroke="#FFF9E2" stroke-width="3"/>
      <rect x="0" y="1045" width="1080" height="305" fill="#091612"/>
      <line x1="0" y1="1045" x2="1080" y2="1045" stroke="#C4A063" stroke-width="3"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-land-28',
    'Astana Opera House — Neoclassical Colonnade',
    'Kazakhstan Landmarks',
    1080,
    1350,
    'Architectural elevation of the Astana Opera House with fluted Corinthian portico, classical pediment, golden quadriga sculpture, and stepped esplanade.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="opSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#091834"/><stop offset="68%" stop-color="#173F35"/><stop offset="100%" stop-color="#C4A063"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#opSky)"/>
      <circle cx="540" cy="395" r="245" fill="#F8ECCD" fill-opacity="0.1"/>
      <!-- Stepped sandstone classical facade wings -->
      <rect x="135" y="705" width="810" height="290" fill="#EAE2D0" stroke="#9B7845" stroke-width="3"/>
      <rect x="295" y="595" width="490" height="400" fill="#F5F0E3" stroke="#9B7845" stroke-width="3"/>
      <!-- Classical Attic & Golden Apollo Quadriga Crest -->
      <rect x="335" y="540" width="410" height="55" fill="#FAF4E8" stroke="#9B7845" stroke-width="2.5"/>
      <path d="M 465 540 L 495 492 L 540 478 L 585 492 L 615 540 Z" fill="#ECC266" stroke="#FFF9E2" stroke-width="2"/>
      <!-- Sculpted Triangular Classical Pediment & Portico -->
      <polygon points="275,665 540,545 805,665" fill="#FAF4E8" stroke="#9B7845" stroke-width="3.5"/>
      <polygon points="335,652 540,568 745,652" fill="#DFD5BE" stroke="#C4A063" stroke-width="2"/>
      <!-- 6 Fluted Portico Columns -->
      <g fill="#FFFDF8" stroke="#9B7845" stroke-width="2.5">
        ${Array.from({ length: 6 }, (_, idx) => `<rect x="${342 + idx * 72}" y="665" width="34" height="330"/>`).join('')}
      </g>
      <!-- Recessed Dark Foyer & Tall Arched Opera Windows -->
      <g fill="#0E241E" stroke="#C4A063" stroke-width="2">
        <path d="M 185 955 L 185 780 Q 212 750 238 780 L 238 955 Z"/>
        <path d="M 842 955 L 842 780 Q 868 750 895 780 L 895 955 Z"/>
      </g>
      <!-- Stepped Esplanade Stairs -->
      <rect x="195" y="995" width="690" height="22" fill="#DFD5BE" stroke="#9B7845" stroke-width="2"/>
      <rect x="145" y="1017" width="790" height="24" fill="#C4A063"/>
      <rect x="0" y="1041" width="1080" height="309" fill="#0A1A15"/>
    </svg>`
  ),
];

// =====================================================================
// 2. MONUMENTS & HISTORY (11 — 4:5 VERTICAL MINIMALIST VECTOR, ZERO TEXT)
// =====================================================================
const MONUMENT_HISTORY_ASSETS: BuiltinHeritageAssetSpec[] = [
  makeHeritageAsset(
    'qazaq-hist-01',
    'Mausoleum of Khoja Ahmed Yasawi — Turkistan',
    'Monuments & History',
    1080,
    1350,
    'Minimalist Timurid architectural poster of the Mausoleum of Khoja Ahmed Yasawi featuring ribbed turquoise dome, 3-tier muqarnas vault, carved timber doors, and girih tile frieze.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="yasSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#09172E"/><stop offset="64%" stop-color="#173F35"/><stop offset="100%" stop-color="#C4A063"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#yasSky)"/>
      <circle cx="845" cy="215" r="46" fill="#F8ECCD"/><circle cx="863" cy="204" r="39" fill="#09172E"/>
      <circle cx="540" cy="495" r="335" fill="#F8ECCD" fill-opacity="0.06" stroke="#C4A063" stroke-opacity="0.24" stroke-width="2"/>
      <!-- Fluted turquoise Timurid main dome & cylindrical glazed drum -->
      <path d="M 385 435 C 385 270, 465 205, 540 190 C 615 205, 695 270, 695 435 Z" fill="#0D9488" stroke="#E7D8BE" stroke-width="4"/>
      <path d="M 540 190 C 615 205, 695 270, 695 435 L 540 435 Z" fill="#091E1A" fill-opacity="0.22"/>
      <g stroke="#5EEAD4" stroke-opacity="0.6" stroke-width="2" fill="none">
        <path d="M 540 190 L 540 435"/>
        <path d="M 465 225 Q 435 325 435 435"/><path d="M 615 225 Q 645 325 645 435"/>
        <path d="M 505 202 Q 492 315 492 435"/><path d="M 575 202 Q 588 315 588 435"/>
        <path d="M 426 268 Q 408 345 408 435"/><path d="M 654 268 Q 672 345 672 435"/>
      </g>
      <line x1="540" y1="190" x2="540" y2="128" stroke="#ECC266" stroke-width="4.5"/>
      <circle cx="540" cy="144" r="9" fill="#ECC266"/><circle cx="540" cy="168" r="12" fill="#ECC266"/>
      <rect x="372" y="435" width="336" height="82" fill="#173F35" stroke="#5EEAD4" stroke-width="3"/>
      <g stroke="#C4A063" stroke-width="2" fill="none">
        ${Array.from({ length: 8 }, (_, idx) => `<polygon points="${400 + idx * 40},452 ${416 + idx * 40},476 ${400 + idx * 40},500 ${384 + idx * 40},476"/><circle cx="${400 + idx * 40}" cy="476" r="4"/>`).join('')}
      </g>
      <!-- Flanking sandstone walls, shadow plane, & corner guldasta turrets -->
      <rect x="165" y="590" width="750" height="430" fill="#C4875A" stroke="#E7D8BE" stroke-width="3.5"/>
      <rect x="540" y="590" width="375" height="430" fill="#0B1F1A" fill-opacity="0.16"/>
      <rect x="145" y="545" width="52" height="475" rx="18" fill="#A5693E" stroke="#F8ECCD" stroke-width="3.5"/>
      <rect x="883" y="545" width="52" height="475" rx="18" fill="#8A5430" stroke="#F8ECCD" stroke-width="3.5"/>
      <path d="M 145 545 Q 171 505 197 545 Z" fill="#0D9488" stroke="#F8ECCD" stroke-width="2.5"/>
      <path d="M 883 545 Q 909 505 935 545 Z" fill="#0D9488" stroke="#F8ECCD" stroke-width="2.5"/>
      <path d="M 730 590 Q 730 505 795 485 Q 860 505 860 590 Z" fill="#0D9488" stroke="#F8ECCD" stroke-width="3"/>
      <rect x="197" y="590" width="686" height="48" fill="#0D9488" fill-opacity="0.78" stroke="#E7D8BE" stroke-width="2.5"/>
      <!-- Recessed pointed brick niches on side wings -->
      <path d="M 235 965 L 235 760 Q 270 715 305 760 L 305 965 Z" fill="#8A5430" fill-opacity="0.45" stroke="#E7D8BE" stroke-width="2"/>
      <path d="M 775 965 L 775 760 Q 810 715 845 760 L 845 965 Z" fill="#6E4022" fill-opacity="0.52" stroke="#E7D8BE" stroke-width="2"/>
      <!-- Monumental Pishtaq portal facade with 3-tier muqarnas stalactite ribs & carved doors -->
      <rect x="330" y="510" width="420" height="510" fill="#D49A6A" stroke="#F8ECCD" stroke-width="4.5"/>
      <rect x="352" y="534" width="376" height="486" fill="none" stroke="#0D9488" stroke-width="10"/>
      <rect x="366" y="548" width="348" height="472" fill="none" stroke="#F8ECCD" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="10 8"/>
      <path d="M 412 1020 L 412 720 C 412 620, 480 578, 540 562 C 600 578, 668 620, 668 720 L 668 1020 Z" fill="#0E241E" stroke="#F8ECCD" stroke-width="4"/>
      <g fill="none" stroke="#C4A063" stroke-opacity="0.58" stroke-width="2">
        <path d="M 432 745 Q 486 635 540 585 Q 594 635 648 745"/>
        <path d="M 452 752 Q 496 665 540 622 Q 584 665 628 752"/>
        <path d="M 472 762 Q 506 695 540 662 Q 574 695 608 762"/>
      </g>
      <path d="M 472 1020 L 472 820 Q 540 755 608 820 L 608 1020 Z" fill="#4A2D18" stroke="#C4A063" stroke-width="3"/>
      <line x1="540" y1="788" x2="540" y2="1020" stroke="#C4A063" stroke-width="2.5"/>
      <circle cx="520" cy="918" r="5" fill="#ECC266"/><circle cx="560" cy="918" r="5" fill="#ECC266"/>
      <!-- Grounded courtyard plinth & perspective flagstones -->
      <rect x="0" y="1020" width="1080" height="330" fill="#0B1F1A"/>
      <rect x="115" y="1020" width="850" height="24" fill="#C4A063"/>
      <g stroke="#C4A063" stroke-opacity="0.28" stroke-width="2">
        <line x1="220" y1="1125" x2="860" y2="1125"/><line x1="160" y1="1215" x2="920" y2="1215"/>
        <line x1="420" y1="1044" x2="290" y2="1350"/><line x1="660" y1="1044" x2="790" y2="1350"/>
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-hist-02',
    'Kazakh Eli Monument & Peace Pyramid — Astana',
    'Monuments & History',
    1080,
    1350,
    'White marble Kazakh Eli obelisk with bas-relief plinth and sculpted Samruk wings beside the glass-apex Palace of Peace Pyramid.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#0E241E"/>
      <circle cx="345" cy="240" r="155" fill="#F8ECCD" fill-opacity="0.09"/>
      <circle cx="345" cy="240" r="240" fill="none" stroke="#C4A063" stroke-opacity="0.18" stroke-width="1.5" stroke-dasharray="8 8"/>
      <!-- Palace of Peace & Reconciliation Pyramid with illuminated interior glow & steel diagrid -->
      <polygon points="560,1045 790,565 1020,1045" fill="#1E5144" stroke="#5EEAD4" stroke-width="4"/>
      <polygon points="790,565 1020,1045 790,1045" fill="#0A1A15" fill-opacity="0.24"/>
      <polygon points="725,700 790,565 855,700" fill="#5EEAD4" fill-opacity="0.38"/>
      <ellipse cx="790" cy="885" rx="68" ry="42" fill="#ECC266" fill-opacity="0.22"/>
      <g stroke="#C4A063" stroke-opacity="0.52" stroke-width="2">
        <line x1="790" y1="565" x2="790" y2="1045"/>
        <line x1="675" y1="805" x2="905" y2="805"/><line x1="618" y1="925" x2="962" y2="925"/>
        <line x1="790" y1="805" x2="675" y2="1045"/><line x1="790" y1="805" x2="905" y2="1045"/>
        <line x1="725" y1="700" x2="855" y2="700"/>
      </g>
      <!-- Kazakh Eli Obelisk & Bas-relief Stepped Plinth -->
      <polygon points="210,1045 245,965 445,965 480,1045" fill="#DFD5BE" stroke="#C4A063" stroke-width="3"/>
      <rect x="278" y="910" width="134" height="55" fill="#C4A063" fill-opacity="0.45" stroke="#E7D8BE" stroke-width="2"/>
      <g stroke="#FAF4E8" stroke-opacity="0.5" stroke-width="2">
        <line x1="305" y1="920" x2="305" y2="955"/><line x1="345" y1="920" x2="345" y2="955"/><line x1="385" y1="920" x2="385" y2="955"/>
      </g>
      <polygon points="308,910 330,255 360,255 382,910" fill="#FAF8F2" stroke="#C4A063" stroke-width="3"/>
      <polygon points="345,255 360,255 382,910 345,910" fill="#CBD5E1" fill-opacity="0.35"/>
      <line x1="345" y1="255" x2="345" y2="910" stroke="#94A3B8" stroke-width="2"/>
      <!-- Sculpted Golden Samruk Wing Feathers -->
      <path d="M 278 214 Q 345 148 412 214 L 345 242 Z" fill="#ECC266" stroke="#FFF2CC" stroke-width="2.5"/>
      <path d="M 294 212 Q 345 170 396 212" fill="none" stroke="#8A6734" stroke-width="2"/>
      <circle cx="345" cy="245" r="14" fill="#C4A063" stroke="#FFF2CC" stroke-width="2"/>
      <!-- Grounded Independence Square Granite Esplanade -->
      <rect x="0" y="1045" width="1080" height="305" fill="#091612"/>
      <rect x="95" y="1045" width="935" height="16" fill="#C4A063" fill-opacity="0.72"/>
      <g stroke="#C4A063" stroke-opacity="0.2" stroke-width="2">
        <line x1="180" y1="1145" x2="900" y2="1145"/><line x1="120" y1="1245" x2="960" y2="1245"/>
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-hist-03',
    'Aisha Bibi Terracotta Mausoleum — Taraz',
    'Monuments & History',
    1080,
    1350,
    '12th-century Karakhanid carved terracotta mausoleum with authentic dense star-and-cross relief pattern, corner columns, and flat parapet.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#F4EFE4"/>
      <rect x="64" y="64" width="952" height="1222" rx="28" fill="#173F35"/>
      <rect x="265" y="410" width="550" height="580" fill="#C4875A" stroke="#F8ECCD" stroke-width="4"/>
      <rect x="252" y="388" width="576" height="32" fill="#A5693E" stroke="#F8ECCD" stroke-width="3"/>
      <!-- Carved terracotta geometric cross-and-star lattice across wall panels -->
      <g stroke="#F8ECCD" stroke-opacity="0.34" stroke-width="1.8" fill="none">
        ${Array.from({ length: 6 }, (_, r) =>
          `<line x1="301" y1="${485 + r * 84}" x2="779" y2="${485 + r * 84}"/>`
        ).join('')}
        ${Array.from({ length: 5 }, (_, r) =>
          [348, 732].map((cx) => `<polygon points="${cx},${502 + r * 84} ${cx + 22},${528 + r * 84} ${cx},${554 + r * 84} ${cx - 22},${528 + r * 84}"/>`).join('')
        ).join('')}
      </g>
      <rect x="225" y="420" width="76" height="570" rx="16" fill="#A5693E" stroke="#F8ECCD" stroke-width="3.5"/>
      <polygon points="225,420 263,365 301,420" fill="#8A5430" stroke="#F8ECCD" stroke-width="3"/>
      <rect x="779" y="420" width="76" height="570" rx="16" fill="#8A5430" stroke="#F8ECCD" stroke-width="3.5"/>
      <polygon points="779,420 817,365 855,420" fill="#6E4022" stroke="#F8ECCD" stroke-width="3"/>
      <g stroke="#F8ECCD" stroke-opacity="0.45" stroke-width="2">
        <line x1="234" y1="535" x2="292" y2="535"/><line x1="234" y1="675" x2="292" y2="675"/><line x1="234" y1="815" x2="292" y2="815"/>
        <line x1="788" y1="535" x2="846" y2="535"/><line x1="788" y1="675" x2="846" y2="675"/><line x1="788" y1="815" x2="846" y2="815"/>
      </g>
      <!-- Recessed pointed doorway arch with inner terracotta frame -->
      <path d="M 392 990 L 392 610 Q 392 465 540 432 Q 688 465 688 610 L 688 990 Z" fill="none" stroke="#F8ECCD" stroke-opacity="0.65" stroke-width="3"/>
      <path d="M 415 990 L 415 620 Q 415 490 540 460 Q 665 490 665 620 L 665 990 Z" fill="#0E241E" stroke="#F8ECCD" stroke-width="4.5"/>
      <path d="M 442 990 L 442 645 Q 540 555 638 645 L 638 990 Z" fill="#081411"/>
      <rect x="135" y="990" width="810" height="22" fill="#C4A063"/>
      <rect x="175" y="1012" width="730" height="16" fill="#9B7845"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-hist-04',
    'Tamgaly Gorge — Sun-Headed Deity & Ibex Petroglyphs',
    'Monuments & History',
    1080,
    1350,
    'Bronze-Age UNESCO rock engravings depicting the sun-headed deity, sacred halo, and curling mountain ibexes on fissured canyon slate.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#231914"/>
      <polygon points="105,155 480,105 935,145 985,680 940,1175 510,1225 110,1160 80,620" fill="#3B2B21" stroke="#9B7845" stroke-width="4"/>
      <!-- Natural slate fracture seams & mineral patina shading -->
      <g stroke="#231914" stroke-opacity="0.48" stroke-width="3" fill="none">
        <path d="M 105 425 L 340 390 L 510 215"/><path d="M 960 510 L 760 545 L 640 725"/>
        <path d="M 120 980 L 420 960 L 620 1060 L 940 1020"/>
      </g>
      <g stroke="#E7D8BE" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="540" cy="365" r="24" stroke-width="3.5" stroke-opacity="0.65"/>
        <circle cx="540" cy="365" r="54" stroke-width="6"/>
        <circle cx="540" cy="365" r="88" stroke-width="4" stroke-dasharray="6 14"/>
        <circle cx="540" cy="365" r="118" stroke-width="8" stroke-dasharray="4 20"/>
        <path d="M 540 420 L 540 620 M 435 500 L 645 500 M 540 620 L 470 765 M 540 620 L 610 765" stroke-width="7"/>
      </g>
      <g fill="#E7D8BE">
        <path d="M 245 835 Q 295 815 355 835 L 372 795 L 395 790 L 375 820 L 368 855 L 385 940 L 365 942 L 348 872 L 265 872 L 245 942 L 225 940 L 242 860 Z"/>
        <path d="M 835 845 Q 785 825 725 845 L 708 805 L 685 800 L 705 830 L 712 865 L 695 950 L 715 952 L 732 882 L 815 882 L 835 952 L 855 950 L 838 870 Z"/>
      </g>
      <g fill="none" stroke="#E7D8BE" stroke-width="6" stroke-linecap="round">
        <path d="M 368 795 Q 345 705 225 725"/>
        <path d="M 358 802 Q 332 730 245 744" stroke-width="3.5" stroke-opacity="0.65"/>
        <path d="M 712 805 Q 735 715 855 735"/>
        <path d="M 722 812 Q 748 740 835 754" stroke-width="3.5" stroke-opacity="0.65"/>
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-hist-05',
    'Altyn Adam — Golden Man Saka Crown',
    'Monuments & History',
    1080,
    1350,
    'Ceremonial tall golden kulakh headdress with twin feathered horse wings, argali finial, and layered Saka scale collar armor.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#0B1F1A"/>
      <circle cx="540" cy="610" r="365" fill="none" stroke="#C4A063" stroke-opacity="0.32" stroke-width="3"/>
      <circle cx="540" cy="610" r="325" fill="none" stroke="#E7D8BE" stroke-opacity="0.18" stroke-width="2" stroke-dasharray="10 10"/>
      <path d="M 290 1060 Q 340 890 540 880 Q 740 890 790 1060 Z" fill="#9B7845" stroke="#F8ECCD" stroke-width="4"/>
      <g fill="none" stroke="#FFF2CC" stroke-opacity="0.4" stroke-width="2">
        <path d="M 335 955 Q 540 932 745 955"/><path d="M 312 1005 Q 540 980 768 1005"/>
      </g>
      <path d="M 410 885 L 448 450 L 540 215 L 632 450 L 670 885 Z" fill="#C4A063" stroke="#FFF2CC" stroke-width="4"/>
      <path d="M 540 215 L 632 450 L 670 885 L 540 885 Z" fill="#8A6734" fill-opacity="0.28"/>
      <path d="M 425 560 Q 245 450 205 310 Q 335 390 445 485 Z" fill="#E7B95D" stroke="#FFF2CC" stroke-width="2.5"/>
      <path d="M 655 560 Q 835 450 875 310 Q 745 390 635 485 Z" fill="#E7B95D" stroke="#FFF2CC" stroke-width="2.5"/>
      <g stroke="#8A6734" stroke-opacity="0.55" stroke-width="2">
        <line x1="265" y1="365" x2="438" y2="505"/><line x1="815" y1="365" x2="642" y2="505"/>
      </g>
      <line x1="540" y1="185" x2="540" y2="855" stroke="#FFF9E2" stroke-width="6"/>
      <polygon points="540,155 565,220 515,220" fill="#FFF9E2"/>
      <g fill="none" stroke="#FFF2CC" stroke-opacity="0.52" stroke-width="2.5">
        <path d="M 442 635 Q 540 618 638 635"/><path d="M 432 710 Q 540 690 648 710"/><path d="M 422 795 Q 540 772 658 795"/>
      </g>
      <circle cx="540" cy="795" r="14" fill="#FFF2CC" fill-opacity="0.6" stroke="#8A6734" stroke-width="2.5"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-hist-06',
    'Otyrar Citadel & Great Silk Road Caravan',
    'Monuments & History',
    1080,
    1350,
    'Sun-baked crenellated mudbrick walls of medieval Otyrar rising behind a loaded Silk Road camel caravan crossing desert dusk.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="otyrSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#192542"/><stop offset="56%" stop-color="#8B4D32"/><stop offset="100%" stop-color="#E7B95D"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#otyrSky)"/>
      <circle cx="540" cy="420" r="145" fill="#FFF2CC" fill-opacity="0.45"/>
      <path d="M 0 885 Q 240 830 540 860 Q 820 825 1080 875 L 1080 960 L 0 960 Z" fill="#3B2316" fill-opacity="0.48"/>
      <polygon points="80,960 120,655 270,655 290,740 435,740 460,575 620,575 645,740 795,740 815,645 960,645 1000,960" fill="#6E4427" stroke="#E7B95D" stroke-opacity="0.45" stroke-width="2.5"/>
      <polygon points="540,575 620,575 645,740 795,740 815,645 960,645 1000,960 540,960" fill="#2A170B" fill-opacity="0.22"/>
      <!-- Mudbrick crenellated battlement notches -->
      <g fill="#4A2D18">
        ${Array.from({ length: 5 }, (_, i) => `<rect x="${475 + i * 30}" y="562" width="14" height="15"/>`).join('')}
      </g>
      <path d="M 475 960 L 475 765 Q 540 680 605 765 L 605 960 Z" fill="#2A170B" stroke="#C4A063" stroke-opacity="0.55" stroke-width="2.5"/>
      <path d="M 0 960 Q 540 890 1080 960 L 1080 1350 L 0 1350 Z" fill="#173F35"/>
      <g fill="#0A1A15">
        ${[195, 425, 655].map((x) => `
          <path d="M ${x} 955 L ${x + 12} 895 Q ${x + 30} 855 ${x + 48} 892 Q ${x + 68} 855 ${x + 86} 895 L ${x + 112} 875 Q ${x + 128} 845 ${x + 138} 855 L ${x + 126} 875 L ${x + 102} 920 L ${x + 96} 962 L ${x + 84} 962 L ${x + 84} 926 L ${x + 40} 926 L ${x + 36} 962 L ${x + 24} 962 L ${x + 24} 922 Z"/>
        `).join('')}
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-hist-07',
    'Kultegin Ancient Turkic Runic Stele',
    'Monuments & History',
    1080,
    1350,
    'Carved weathered limestone Orkhon-Turkic monument stele grounded onto its traditional sculpted hexagonal stone tortoise pedestal.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#0F2447"/>
      <circle cx="540" cy="480" r="245" fill="#C4A063" fill-opacity="0.2"/>
      <!-- Carved Stone Tortoise Base Pedestal grounded onto steppe meadow -->
      <path d="M 295 1055 Q 355 965 540 965 Q 725 965 785 1055 Z" fill="#475569" stroke="#C4A063" stroke-width="3"/>
      <path d="M 380 1015 Q 540 985 700 1015" fill="none" stroke="#94A3B8" stroke-opacity="0.5" stroke-width="2"/>
      <ellipse cx="275" cy="1025" rx="34" ry="22" fill="#475569" stroke="#C4A063" stroke-width="2.5"/>
      <path d="M 415 975 L 430 330 Q 540 245 650 330 L 665 975 Z" fill="#CBD5E1" stroke="#1E293B" stroke-width="4"/>
      <path d="M 605 305 L 650 330 L 665 975 L 620 975 Z" fill="#94A3B8" fill-opacity="0.45"/>
      <path d="M 480 390 Q 540 345 600 390 Q 540 435 480 390 Z" fill="none" stroke="#173F35" stroke-width="4"/>
      <g stroke="#334155" stroke-width="3.8" stroke-linecap="round">
        <line x1="475" y1="475" x2="475" y2="910"/><line x1="540" y1="475" x2="540" y2="910"/><line x1="605" y1="475" x2="605" y2="910"/>
        <path d="M 462 520 L 488 538 M 526 565 L 554 548 M 592 615 L 618 632 M 462 675 L 488 655 M 526 735 L 554 755 M 592 815 L 618 795 M 462 855 L 488 842 M 526 882 L 554 868"/>
      </g>
      <rect x="0" y="1055" width="1080" height="295" fill="#173F35"/>
      <line x1="0" y1="1055" x2="1080" y2="1055" stroke="#C4A063" stroke-opacity="0.45" stroke-width="2.5"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-hist-08',
    'Almaty — Palace of the Republic & Colonnade',
    'Monuments & History',
    1080,
    1350,
    'Modernist architectural elevation of Almaty’s Palace of the Republic featuring ribbed golden roof canopy, glazed curtain wall, colonnade, and Abai plaza.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#102C25"/>
      <polygon points="0,780 280,520 560,710 850,480 1080,690 1080,820 0,820" fill="#0B1F1A"/>
      <polygon points="850,480 910,545 850,528 800,552" fill="#F8FAFC" fill-opacity="0.55"/>
      <!-- Stepped Abai Plaza Terrace -->
      <polygon points="95,1020 135,988 945,988 985,1020" fill="#DFD5BE" stroke="#C4A063" stroke-width="2.5"/>
      <!-- Glazed Modernist Lobby & White Stone Colonnade Piers -->
      <rect x="200" y="715" width="680" height="273" fill="#0E241E" stroke="#E7D8BE" stroke-width="3"/>
      <g stroke="#5EEAD4" stroke-opacity="0.28" stroke-width="2">
        ${Array.from({ length: 14 }, (_, m) => `<line x1="${235 + m * 46}" y1="715" x2="${235 + m * 46}" y2="988"/>`).join('')}
        <line x1="200" y1="815" x2="880" y2="815"/><line x1="200" y1="905" x2="880" y2="905"/>
      </g>
      <g fill="#F8ECCD">
        ${Array.from({ length: 7 }, (_, i) => `<rect x="${228 + i * 98}" y="715" width="22" height="273"/><rect x="${222 + i * 98}" y="715" width="34" height="14" fill="#C4A063"/>`).join('')}
      </g>
      <!-- Sculpted Undulating Ribbed Golden Roof Canopy -->
      <path d="M 110 730 Q 320 695 540 722 Q 760 695 970 730 L 925 650 Q 720 672 540 648 Q 360 672 155 650 Z" fill="#C4A063" stroke="#F8ECCD" stroke-width="3.5"/>
      <path d="M 145 692 Q 340 665 540 688 Q 740 665 935 692" fill="none" stroke="#FFF9E2" stroke-opacity="0.45" stroke-width="2"/>
      <rect x="0" y="1020" width="1080" height="330" fill="#0A1A15"/>
      <line x1="180" y1="1085" x2="900" y2="1085" stroke="#5EEAD4" stroke-opacity="0.2" stroke-width="2"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-hist-09',
    'Beket-Ata Underground Sanctuary — Mangystau Cliff',
    'Monuments & History',
    1080,
    1350,
    'Cliff-carved winding trail, wooden handrails, glowing sanctuary portal, and limestone terraces descending into Beket-Ata in the Oglandy canyon.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="bekSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0B1B36"/><stop offset="100%" stop-color="#1E5144"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#bekSky)"/>
      <circle cx="820" cy="240" r="46" fill="#F8ECCD"/><circle cx="838" cy="230" r="39" fill="#0B1B36"/>
      <path d="M 0 435 L 495 435 L 590 545 L 740 545 L 820 710 L 1080 710 L 1080 1350 L 0 1350 Z" fill="#D9CEB7"/>
      <path d="M 0 680 L 420 680 L 580 860 L 1080 860 L 1080 1350 L 0 1350 Z" fill="#B5A68A"/>
      <path d="M 275 860 L 275 635 Q 345 555 415 635 L 415 860 Z" fill="#173F35" stroke="#FAF4E8" stroke-width="5"/>
      <path d="M 308 860 L 308 695 Q 345 645 382 695 L 382 860 Z" fill="#ECC266" fill-opacity="0.32"/>
      <!-- Stepped rock stairs & wooden balustrade descending into lower canyon valley -->
      <polygon points="485,860 660,1180 845,1180 650,860" fill="#FAF4E8" fill-opacity="0.58"/>
      <path d="M 650 860 L 845 1180" fill="none" stroke="#8A6734" stroke-width="4"/>
      <g stroke="#8A6734" stroke-width="2.5">
        <line x1="515" y1="910" x2="675" y2="910"/><line x1="548" y1="965" x2="712" y2="965"/>
        <line x1="580" y1="1020" x2="748" y2="1020"/><line x1="612" y1="1075" x2="785" y2="1075"/>
      </g>
      <path d="M 0 1090 Q 540 1030 1080 1105 L 1080 1350 L 0 1350 Z" fill="#173F35"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-hist-10',
    'Babaji Khatun Pleated Dome Mausoleum — Taraz',
    'Monuments & History',
    1080,
    1350,
    'Authentic 11th-century Karakhanid mausoleum featuring alternating shadow pleats on its 16-faceted conical brick dome and recessed blind niches.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#173F35"/>
      <circle cx="540" cy="540" r="325" fill="#0E241E" stroke="#C4A063" stroke-width="4"/>
      <polygon points="340,460 540,210 740,460" fill="#B57B4D" stroke="#F8ECCD" stroke-width="4"/>
      <polygon points="540,210 540,460 740,460" fill="#6E4022" fill-opacity="0.35"/>
      <g stroke="#593E1E" stroke-width="3">
        <line x1="540" y1="210" x2="395" y2="460"/><line x1="540" y1="210" x2="455" y2="460"/>
        <line x1="540" y1="210" x2="540" y2="460"/><line x1="540" y1="210" x2="625" y2="460"/>
        <line x1="540" y1="210" x2="685" y2="460"/>
      </g>
      <rect x="335" y="460" width="410" height="65" fill="#9A6238" stroke="#F8ECCD" stroke-width="3.5"/>
      <rect x="300" y="525" width="480" height="445" fill="#C4875A" stroke="#F8ECCD" stroke-width="4"/>
      <!-- Recessed blind side niches -->
      <path d="M 335 910 L 335 715 Q 370 675 405 715 L 405 910 Z" fill="#8A5430" fill-opacity="0.5" stroke="#F8ECCD" stroke-width="2"/>
      <path d="M 675 910 L 675 715 Q 710 675 745 715 L 745 910 Z" fill="#6E4022" fill-opacity="0.58" stroke="#F8ECCD" stroke-width="2"/>
      <path d="M 455 970 L 455 690 Q 540 605 625 690 L 625 970 Z" fill="#0A1A15" stroke="#F8ECCD" stroke-width="4"/>
      <rect x="190" y="970" width="700" height="24" fill="#C4A063"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-hist-11',
    'Astana Sky Disk — Cantilevered Library Landmark',
    'Monuments & History',
    1080,
    1350,
    'Minimalist architectural line-art study of Astana’s floating louvered steel-and-glass circular library dome perched over landscaped parkland.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="skyDisk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#09152E"/><stop offset="68%" stop-color="#173F35"/><stop offset="100%" stop-color="#C4A063"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#skyDisk)"/>
      <circle cx="540" cy="545" r="245" fill="#5EEAD4" fill-opacity="0.1"/>
      <!-- Stepped landscaped parkland plinth anchored cleanly -->
      <rect x="140" y="965" width="800" height="65" fill="#102C25" stroke="#C4A063" stroke-width="3"/>
      <rect x="260" y="885" width="560" height="80" fill="#0E241E" stroke="#E7D8BE" stroke-width="3"/>
      <!-- Central architectural steel core piers & truss bracing -->
      <polygon points="365,885 415,610 665,610 715,885" fill="#F5F5F0" fill-opacity="0.16" stroke="#E7D8BE" stroke-width="3"/>
      <g stroke="#5EEAD4" stroke-opacity="0.35" stroke-width="2">
        <line x1="415" y1="610" x2="690" y2="885"/><line x1="665" y1="610" x2="390" y2="885"/>
      </g>
      <!-- Iconic Floating Circular Disk Roof -->
      <ellipse cx="540" cy="545" rx="345" ry="95" fill="#F8F5EE" stroke="#C4A063" stroke-width="4.5"/>
      <ellipse cx="540" cy="530" rx="285" ry="68" fill="#0D9488" fill-opacity="0.82" stroke="#E7D8BE" stroke-width="2.5"/>
      <g stroke="#5EEAD4" stroke-opacity="0.45" stroke-width="2">
        <line x1="275" y1="530" x2="805" y2="530"/><line x1="540" y1="462" x2="540" y2="598"/>
        <ellipse cx="540" cy="530" rx="145" ry="34" fill="none"/>
      </g>
      <rect x="0" y="1030" width="1080" height="320" fill="#091612"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-hist-12',
    'Sauran Medieval Wall Towers — Silk Road Bastions',
    'Monuments & History',
    1080,
    1350,
    'Restored crenellated mudbrick bastion towers and weathered defensive ramparts of ancient Sauran rising over sunlit steppe earth.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="sauSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0B1B36"/><stop offset="62%" stop-color="#8B4D32"/><stop offset="100%" stop-color="#ECC266"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#sauSky)"/>
      <circle cx="540" cy="440" r="185" fill="#FFF2CC" fill-opacity="0.34"/>
      <path d="M 110 960 L 145 735 L 935 735 L 970 960 Z" fill="#A5693E" stroke="#F8ECCD" stroke-width="3"/>
      <!-- Twin cylindrical corner towers & central gate bastion -->
      <rect x="195" y="610" width="125" height="350" rx="22" fill="#8A5430" stroke="#F8ECCD" stroke-width="3.5"/>
      <rect x="465" y="565" width="150" height="395" rx="24" fill="#9A6238" stroke="#F8ECCD" stroke-width="3.5"/>
      <rect x="760" y="610" width="125" height="350" rx="22" fill="#6E4022" stroke="#F8ECCD" stroke-width="3.5"/>
      <path d="M 505 960 L 505 790 Q 540 725 575 790 L 575 960 Z" fill="#173F35" stroke="#C4A063" stroke-width="3"/>
      <g fill="#593E1E" stroke="#F8ECCD" stroke-width="2">
        ${Array.from({ length: 6 }, (_, i) => `<rect x="${205 + i * 20}" y="592" width="12" height="18"/>`).join('')}
        ${Array.from({ length: 7 }, (_, i) => `<rect x="${474 + i * 20}" y="547" width="12" height="18"/>`).join('')}
        ${Array.from({ length: 6 }, (_, i) => `<rect x="${770 + i * 20}" y="592" width="12" height="18"/>`).join('')}
      </g>
      <rect x="0" y="960" width="1080" height="390" fill="#173F35"/>
      <line x1="0" y1="960" x2="1080" y2="960" stroke="#ECC266" stroke-width="3"/>
    </svg>`
  ),
];

// =====================================================================
// 3. KAZAKH CULTURE & PEOPLE (14 — ALL 4:5 VERTICAL MINIMALIST VECTOR, ZERO TEXT)
// =====================================================================
const CULTURE_PEOPLE_ASSETS: BuiltinHeritageAssetSpec[] = [
  makeHeritageAsset(
    'qazaq-peop-01',
    'Berkutchi — Kazakh Eagle Hunter on Horseback',
    'Culture & People',
    1080,
    1350,
    'Minimalist dusk poster of a Kazakh berkutchi eagle hunter on horseback wearing tymak with fur ear-flaps while launching his golden eagle.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="berkSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0B1E3D"/><stop offset="60%" stop-color="#173F35"/><stop offset="100%" stop-color="#C4A063"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#berkSky)"/>
      <circle cx="540" cy="495" r="245" fill="#FFF2CC" fill-opacity="0.22"/>
      <circle cx="540" cy="495" r="195" fill="#F8ECCD" fill-opacity="0.86"/>
      <polygon points="0,955 215,730 435,845 725,675 960,825 1080,760 1080,985 0,985" fill="#102C25"/>
      <g fill="#0A1A15">
        <path d="M 332 765 C 282 775, 255 835, 265 900 C 292 872, 315 820, 342 795 Z"/>
        <path d="M 330 765 C 405 735, 515 745, 595 745 C 638 690, 665 620, 712 612 L 732 588 L 742 614 L 785 654 L 766 672 L 718 655 C 698 700, 675 758, 650 802 C 578 830, 425 830, 348 815 Z"/>
        <path d="M 358 805 L 332 985 L 354 985 L 385 812 Z"/>
        <path d="M 402 810 L 420 985 L 440 985 L 425 810 Z"/>
        <path d="M 605 795 L 595 985 L 617 985 L 630 795 Z"/>
        <path d="M 632 790 L 688 975 L 708 975 L 652 785 Z"/>
        <path d="M 442 752 C 455 660, 488 575, 530 572 C 568 572, 578 645, 565 752 Z"/>
        <circle cx="515" cy="532" r="27"/>
        <!-- Traditional Tymak fox-fur hat crown & ear flaps -->
        <path d="M 476 542 L 495 486 L 538 486 L 556 544 L 542 572 L 525 552 L 498 552 L 484 574 Z"/>
        <path d="M 552 605 L 688 525 L 700 542 L 560 632 Z"/>
      </g>
      <!-- Quilted chapan belt, silver horse breastplate & bridle rein -->
      <path d="M 758 665 Q 645 690 562 632" fill="none" stroke="#C4A063" stroke-opacity="0.65" stroke-width="2.5"/>
      <path d="M 600 748 Q 645 772 678 756" fill="none" stroke="#ECC266" stroke-opacity="0.65" stroke-width="2.5"/>
      <path d="M 440 755 L 555 755 L 542 792 L 452 792 Z" fill="#9B7845" fill-opacity="0.52"/>
      <!-- Spread-Wing Golden Eagle perched cleanly at gauntlet with layered primary contour -->
      <g fill="#0A1A15">
        <path d="M 680 515 C 668 482, 692 455, 716 462 L 734 468 L 722 480 L 708 476 C 708 500, 704 522, 692 532 Z"/>
        <path d="M 684 486 C 625 408, 565 362, 482 372 C 510 395, 558 430, 615 478 L 672 505 Z"/>
        <path d="M 702 486 C 760 400, 825 352, 912 365 C 885 390, 835 428, 774 478 L 714 505 Z"/>
        <path d="M 678 528 L 642 588 L 674 592 L 694 534 Z"/>
      </g>
      <g fill="none" stroke="#C4A063" stroke-opacity="0.45" stroke-width="1.8">
        <path d="M 522 385 Q 595 428 655 480"/><path d="M 872 378 Q 798 424 736 480"/>
      </g>
      <circle cx="705" cy="472" r="2.5" fill="#ECC266"/>
      <path d="M 0 980 Q 540 935 1080 980 L 1080 1350 L 0 1350 Z" fill="#081612"/>
      <line x1="90" y1="1065" x2="990" y2="1065" stroke="#C4A063" stroke-opacity="0.22" stroke-width="2"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-peop-02',
    'Kazakh Bride — Heritage Säukele Headdress',
    'Culture & People',
    1080,
    1350,
    'Minimalist vector portrait medallion of a Kazakh bride wearing the conical säukele crown, gossamer zhelek veil, üki plume, and silver tumarsha jewelry.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#FAF4E8"/>
      <rect x="64" y="64" width="952" height="1222" rx="34" fill="#FFFDF8" stroke="#9B7845" stroke-width="5"/>
      <path d="M 190 1190 L 190 540 Q 190 190 540 165 Q 890 190 890 540 L 890 1190 Z" fill="#173F35" stroke="#C4A063" stroke-width="5"/>
      <path d="M 218 1162 L 218 548 Q 218 228 540 202 Q 862 228 862 548 L 862 1162 Z" fill="none" stroke="#E7D8BE" stroke-opacity="0.4" stroke-width="2.5" stroke-dasharray="10 10"/>
      <!-- Gossamer zhelek veil with sheer pleat lines -->
      <path d="M 465 340 Q 345 480 315 840 L 420 840 L 445 565 L 635 565 L 660 840 L 765 840 Q 735 480 615 340 Z" fill="#FAF9F5" fill-opacity="0.22" stroke="#F8ECCD" stroke-opacity="0.55" stroke-width="2.5"/>
      <g stroke="#FAF9F5" stroke-opacity="0.32" stroke-width="1.5" fill="none">
        <path d="M 442 420 Q 380 560 355 835"/><path d="M 638 420 Q 700 560 725 835"/>
      </g>
      <!-- Embroidered Velvet Kamzol Vest & Dress -->
      <path d="M 335 1190 Q 375 885 475 835 L 605 835 Q 705 885 745 1190 Z" fill="#8C2F20" stroke="#E7D8BE" stroke-width="4"/>
      <path d="M 440 850 L 540 1015 L 640 850 Z" fill="#FFF9E2" stroke="#C4A063" stroke-width="3"/>
      <polygon points="485,890 595,890 540,955" fill="#C4A063" stroke="#FFF9E2" stroke-width="3"/>
      <circle cx="540" cy="914" r="11" fill="#0D9488" stroke="#FFF9E2" stroke-width="2"/>
      <!-- Delicate serene minimalist facial linework -->
      <rect x="514" y="765" width="52" height="75" rx="16" fill="#F4DFC8"/>
      <ellipse cx="540" cy="705" rx="68" ry="86" fill="#F8E7D4" stroke="#E7D8BE" stroke-width="2"/>
      <path d="M 480 675 Q 540 645 600 675" fill="none" stroke="#173F35" stroke-width="3.5" stroke-linecap="round"/>
      <g fill="none" stroke="#593E1E" stroke-width="2" stroke-linecap="round">
        <path d="M 498 696 Q 512 688 526 696"/><path d="M 554 696 Q 568 688 582 696"/>
        <path d="M 502 706 Q 512 710 522 706"/><path d="M 558 706 Q 568 710 578 706"/>
        <path d="M 526 752 Q 540 760 554 752" stroke="#9B4D32"/>
      </g>
      <!-- Conical Säukele with gold tiers & coral medallions -->
      <path d="M 455 655 L 495 335 Q 540 318 585 335 L 625 655 Q 540 622 455 655 Z" fill="#8C2F20" stroke="#ECC266" stroke-width="4.5"/>
      <path d="M 465 595 Q 540 572 615 595 M 478 515 Q 540 496 602 515 M 488 435 Q 540 420 592 435" fill="none" stroke="#ECC266" stroke-width="5"/>
      <circle cx="540" cy="610" r="12" fill="#0D9488" stroke="#FFF2CC" stroke-width="3"/>
      <circle cx="540" cy="532" r="10" fill="#0D9488" stroke="#FFF2CC" stroke-width="2.5"/>
      <circle cx="540" cy="452" r="8" fill="#0D9488" stroke="#FFF2CC" stroke-width="2.5"/>
      <g fill="#F8ECCD" stroke="#C4A063" stroke-width="1.5">
        <line x1="468" y1="650" x2="455" y2="790" stroke="#ECC266" stroke-width="3"/>
        <circle cx="464" cy="685" r="6"/><circle cx="460" cy="725" r="6"/><circle cx="456" cy="765" r="7"/>
        <line x1="612" y1="650" x2="625" y2="790" stroke="#ECC266" stroke-width="3"/>
        <circle cx="616" cy="685" r="6"/><circle cx="620" cy="725" r="6"/><circle cx="624" cy="765" r="7"/>
      </g>
      <g fill="none" stroke="#FFFDF8" stroke-linecap="round">
        <path d="M 540 324 Q 510 260 475 235" stroke-width="4"/><path d="M 540 324 L 540 218" stroke-width="5"/><path d="M 540 324 Q 570 260 605 235" stroke-width="4"/>
      </g>
      <circle cx="540" cy="328" r="12" fill="#ECC266" stroke="#FFF9E2" stroke-width="2.5"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-peop-03',
    'Küy Musicians — Qobyz, Bow & Dombra Ensemble',
    'Culture & People',
    1080,
    1350,
    'Traditional Kazakh bowed qobyz with open sound cavity, brass jingles, and bow paired with a fretted two-string dombra.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#FAF4E8"/>
      <rect x="64" y="64" width="952" height="1222" rx="34" fill="#FFFDF8" stroke="#173F35" stroke-width="5"/>
      <circle cx="540" cy="675" r="320" fill="#173F35"/>
      <circle cx="540" cy="675" r="355" fill="none" stroke="#C4A063" stroke-opacity="0.4" stroke-width="3" stroke-dasharray="10 10"/>
      <path d="M 380 875 Q 325 745 385 635 Q 420 570 420 420 L 450 420 Q 450 570 485 635 Q 545 745 490 875 Z" fill="#C4A063" stroke="#F8ECCD" stroke-width="3"/>
      <ellipse cx="435" cy="705" rx="46" ry="70" fill="#593E1E" stroke="#F8ECCD" stroke-width="2"/>
      <circle cx="435" cy="675" r="22" fill="#E7D8BE" fill-opacity="0.55"/>
      <circle cx="435" cy="405" r="14" fill="#ECC266" stroke="#F8ECCD" stroke-width="2"/>
      <line x1="429" y1="425" x2="429" y2="855" stroke="#FFF9E2" stroke-width="2"/>
      <line x1="441" y1="425" x2="441" y2="855" stroke="#FFF9E2" stroke-width="2"/>
      <path d="M 275 740 L 580 680" stroke="#F8ECCD" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M 285 748 Q 435 725 572 688" fill="none" stroke="#FFF9E2" stroke-opacity="0.65" stroke-width="1.5"/>
      <path d="M 685 600 C 745 600, 800 685, 790 785 C 782 860, 738 910, 685 910 C 632 910, 588 860, 580 785 C 570 685, 625 600, 685 600 Z" fill="#E7D8BE" stroke="#9B7845" stroke-width="4"/>
      <rect x="671" y="340" width="28" height="265" fill="#9B7845"/>
      <g stroke="#173F35" stroke-width="2">
        ${Array.from({ length: 10 }, (_, k) => `<line x1="671" y1="${364 + k * 23}" x2="699" y2="${364 + k * 23}"/>`).join('')}
      </g>
      <circle cx="685" cy="725" r="26" fill="none" stroke="#9B7845" stroke-width="2.5"/>
      <circle cx="685" cy="725" r="17" fill="#173F35"/>
      <line x1="680" y1="340" x2="680" y2="860" stroke="#173F35" stroke-opacity="0.7" stroke-width="1.8"/>
      <line x1="690" y1="340" x2="690" y2="860" stroke="#173F35" stroke-opacity="0.7" stroke-width="1.8"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-peop-04',
    'Bäige — Galloping Kazakh Steppe Horseman',
    'Culture & People',
    1080,
    1350,
    'Fluid sculpted silhouette of a galloping racehorse with 4 distinct articulated legs, leaning Kazakh rider with qamshy whip, and trailing steppe dust.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="baiSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#142240"/><stop offset="65%" stop-color="#9B4D32"/><stop offset="100%" stop-color="#ECC266"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#baiSky)"/>
      <circle cx="540" cy="540" r="235" fill="#FFF2CC" fill-opacity="0.46"/>
      <g fill="#0E241E">
        <path d="M 308 775 C 245 775, 195 810, 175 865 C 215 845, 265 820, 315 805 Z"/>
        <path d="M 305 785 C 385 745, 520 755, 625 765 C 675 710, 710 645, 760 630 L 782 605 L 792 630 L 845 660 L 828 682 L 770 672 C 745 715, 715 775, 690 818 C 605 845, 435 845, 345 835 Z"/>
        <path d="M 345 820 L 245 940 L 210 950 L 222 925 L 315 805 Z"/>
        <path d="M 390 825 L 335 948 L 312 965 L 308 942 L 360 825 Z"/>
        <path d="M 655 810 L 795 905 L 822 895 L 812 922 L 635 825 Z"/>
        <path d="M 675 795 L 735 875 L 690 935 L 672 920 L 705 875 L 650 815 Z"/>
        <path d="M 455 765 C 475 685, 525 635, 585 645 C 615 650, 625 685, 585 745 L 555 775 Z"/>
        <circle cx="595" cy="608" r="28"/>
        <path d="M 565 595 L 622 595 L 608 570 L 578 570 Z"/>
      </g>
      <path d="M 495 660 L 420 605" stroke="#0E241E" stroke-width="5" stroke-linecap="round"/>
      <path d="M 758 668 Q 675 665 592 645" fill="none" stroke="#ECC266" stroke-opacity="0.6" stroke-width="2.5"/>
      <g fill="none" stroke="#FFF2CC" stroke-opacity="0.35" stroke-width="3" stroke-linecap="round">
        <path d="M 145 935 Q 245 918 335 938"/><path d="M 185 955 Q 290 942 385 958"/>
      </g>
      <rect x="0" y="965" width="1080" height="385" fill="#0B1F1A"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-peop-05',
    'Dastarqan — Brass Samovar & Hospitality Table',
    'Culture & People',
    1080,
    1350,
    'Vertical poster framing the ceremonial brass samovar with teapot crown seated over a low carved dastarqan table resting squarely on a Kazakh körpe.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#173F35"/>
      <rect x="64" y="64" width="952" height="1222" rx="34" fill="#102C25" stroke="#C4A063" stroke-width="5"/>
      <circle cx="540" cy="675" r="365" fill="#0E241E" stroke="#C4A063" stroke-width="5"/>
      <circle cx="540" cy="675" r="392" fill="none" stroke="#E7D8BE" stroke-opacity="0.35" stroke-width="2.5" stroke-dasharray="10 10"/>
      <!-- Grounded Kazakh Tekemet Felt Rug & Körpe Floor Cushions -->
      <rect x="195" y="902" width="690" height="28" rx="14" fill="#B64632" stroke="#E7D8BE" stroke-width="2.5"/>
      <g stroke="#ECC266" stroke-opacity="0.5" stroke-width="2" fill="none">
        ${Array.from({ length: 8 }, (_, k) => `<polygon points="${255 + k * 80},908 ${275 + k * 80},916 ${255 + k * 80},924 ${235 + k * 80},916"/>`).join('')}
      </g>
      <!-- Carved low Dastarqan legs seated squarely ON the körpe floor mat (y=902) -->
      <rect x="295" y="795" width="24" height="107" rx="4" fill="#8A6734" stroke="#F8ECCD" stroke-width="2"/>
      <rect x="761" y="795" width="24" height="107" rx="4" fill="#8A6734" stroke="#F8ECCD" stroke-width="2"/>
      <!-- Low Dastarqan tabletop -->
      <ellipse cx="540" cy="785" rx="285" ry="38" fill="#C4A063" stroke="#F8ECCD" stroke-width="3"/>
      <!-- Samovar brass tray + Samovar + Teapot crown (Konforka) + Steam -->
      <path d="M 540 315 Q 525 270 550 235" fill="none" stroke="#E7D8BE" stroke-opacity="0.6" stroke-width="4" stroke-linecap="round"/>
      <path d="M 560 320 Q 575 282 558 250" fill="none" stroke="#E7D8BE" stroke-opacity="0.4" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="540" cy="764" rx="108" ry="16" fill="#F8ECCD" stroke="#9B7845" stroke-width="2"/>
      <rect x="465" y="705" width="150" height="58" fill="#9B7845" stroke="#F8ECCD" stroke-width="3"/>
      <rect x="445" y="430" width="190" height="275" rx="48" fill="#D4B072" stroke="#F8ECCD" stroke-width="4"/>
      <rect x="540" y="430" width="95" height="275" rx="24" fill="#8A6734" fill-opacity="0.24"/>
      <ellipse cx="540" cy="385" rx="52" ry="38" fill="#E7B95D" stroke="#F8ECCD" stroke-width="3"/>
      <rect x="520" y="338" width="40" height="18" rx="6" fill="#C4A063"/>
      <path d="M 445 505 Q 385 545 445 600 M 635 505 Q 695 545 635 600" fill="none" stroke="#F8ECCD" stroke-width="8" stroke-linecap="round"/>
      <path d="M 540 635 L 540 675 L 565 675" fill="none" stroke="#0E241E" stroke-width="8" stroke-linecap="round"/>
      <!-- Perspective Piala bowls nested cleanly on tabletop -->
      <path d="M 325 760 L 395 760 Q 388 792 360 794 Q 332 792 325 760 Z" fill="#173F35" stroke="#F8ECCD" stroke-width="2.5"/>
      <ellipse cx="360" cy="760" rx="35" ry="7" fill="#E7D8BE"/>
      <path d="M 685 760 L 755 760 Q 748 792 720 794 Q 692 792 685 760 Z" fill="#173F35" stroke="#F8ECCD" stroke-width="2.5"/>
      <ellipse cx="720" cy="760" rx="35" ry="7" fill="#E7D8BE"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-peop-06',
    'Asyq Atu — Traditional Steppe Game Bones',
    'Culture & People',
    1080,
    1350,
    'Anatomical scalloped silhouettes and contour ridges of traditional painted Kazakh asyq bones arranged over a vertical diamond felt mat.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#F5F5F0"/>
      <rect x="64" y="64" width="952" height="1222" rx="34" fill="#FFFDF8" stroke="#9B7845" stroke-width="5"/>
      <polygon points="540,220 915,675 540,1130 165,675" fill="#F4EFE4" stroke="#DFD5BE" stroke-width="4.5"/>
      <polygon points="540,275 865,675 540,1075 215,675" fill="none" stroke="#C4A063" stroke-opacity="0.35" stroke-width="2.5" stroke-dasharray="10 10"/>
      <g stroke="#0E241E" stroke-width="4">
        <path d="M 305 565 C 285 565, 275 620, 295 660 C 310 690, 285 740, 315 760 C 345 780, 365 730, 390 730 C 415 730, 435 780, 465 760 C 495 740, 470 690, 485 660 C 505 620, 495 565, 475 565 C 445 565, 420 600, 390 600 C 360 600, 335 565, 305 565 Z" fill="#173F35"/>
        <path d="M 595 565 C 575 565, 565 620, 585 660 C 600 690, 575 740, 605 760 C 635 780, 655 730, 680 730 C 705 730, 725 780, 755 760 C 785 740, 760 690, 775 660 C 795 620, 785 565, 765 565 C 735 565, 710 600, 680 600 C 650 600, 625 565, 595 565 Z" fill="#C4A063"/>
      </g>
      <path d="M 465 795 C 445 795, 438 845, 455 877 C 468 903, 448 943, 472 960 C 498 977, 515 937, 540 937 C 565 937, 582 977, 608 960 C 632 943, 612 903, 625 877 C 642 845, 635 795, 615 795 C 588 795, 565 825, 540 825 C 515 825, 492 795, 465 795 Z" fill="#B64632" stroke="#0E241E" stroke-width="4"/>
      <g fill="none" stroke="#FFF9E2" stroke-opacity="0.38" stroke-width="2.5">
        <path d="M 355 628 Q 390 660 425 628"/><path d="M 645 628 Q 680 660 715 628"/><path d="M 510 852 Q 540 882 570 852"/>
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-peop-07',
    'Altybakan — Six-Pole Moonlight Kazakh Swing',
    'Culture & People',
    1080,
    1350,
    'Authentic six-pole twin-tripod altybakan wooden swing with beam lashings seated firmly on a steppe meadow beneath a Kazakh harvest moon.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#0B1E3D"/>
      <circle cx="540" cy="480" r="240" fill="#F8ECCD" fill-opacity="0.92"/>
      <g stroke="#0E241E" stroke-width="13" stroke-linecap="round">
        <line x1="275" y1="300" x2="805" y2="300"/>
        <line x1="295" y1="300" x2="155" y2="1062"/><line x1="295" y1="300" x2="275" y2="1062"/><line x1="295" y1="300" x2="395" y2="1062"/>
        <line x1="785" y1="300" x2="685" y2="1062"/><line x1="785" y1="300" x2="805" y2="1062"/><line x1="785" y1="300" x2="925" y2="1062"/>
      </g>
      <circle cx="295" cy="300" r="14" fill="#9B7845" stroke="#0E241E" stroke-width="4"/>
      <circle cx="785" cy="300" r="14" fill="#9B7845" stroke="#0E241E" stroke-width="4"/>
      <g stroke="#173F35" stroke-width="6">
        <line x1="450" y1="300" x2="430" y2="790"/><line x1="630" y1="300" x2="650" y2="790"/>
      </g>
      <rect x="410" y="785" width="260" height="22" rx="8" fill="#0E241E" stroke="#C4A063" stroke-width="3"/>
      <rect x="0" y="1060" width="1080" height="290" fill="#091612"/>
      <line x1="0" y1="1060" x2="1080" y2="1060" stroke="#C4A063" stroke-opacity="0.45" stroke-width="2.5"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-peop-08',
    'Syrmaq Felt Mosaic — Heritage Geometric Craft',
    'Culture & People',
    1080,
    1350,
    'Vertical Kazakh syrmaq felt carpet composition pairing emerald, terracotta, and gold horn scrollwork with corner rosettes.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#173F35"/>
      <rect x="72" y="72" width="936" height="1206" rx="28" fill="#FAF4E8" stroke="#C4A063" stroke-width="8"/>
      <rect x="110" y="110" width="860" height="1130" rx="18" fill="none" stroke="#173F35" stroke-width="4" stroke-dasharray="14 10"/>
      <polygon points="540,195 925,675 540,1155 155,675" fill="#B64632" stroke="#173F35" stroke-width="8"/>
      <polygon points="540,335 805,675 540,1015 275,675" fill="#173F35" stroke="#F8ECCD" stroke-width="6"/>
      <g fill="none" stroke="#E7D8BE" stroke-width="10" stroke-linecap="round">
        <path d="M 540 675 C 485 570, 385 580, 405 660 C 415 695, 455 690, 450 660"/>
        <path d="M 540 675 C 595 570, 695 580, 675 660 C 665 695, 625 690, 630 660"/>
        <path d="M 540 675 C 485 780, 385 770, 405 690"/>
        <path d="M 540 675 C 595 780, 695 770, 675 690"/>
        <path d="M 540 335 C 495 405, 585 405, 540 465"/>
        <path d="M 540 1015 C 495 945, 585 945, 540 885"/>
      </g>
      <g fill="#C4A063" stroke="#173F35" stroke-width="3">
        <circle cx="195" cy="195" r="22"/><circle cx="885" cy="195" r="22"/><circle cx="195" cy="1155" r="22"/><circle cx="885" cy="1155" r="22"/>
      </g>
      <circle cx="540" cy="675" r="26" fill="#C4A063"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-peop-09',
    'Kazakh Tazy Sighthound — Steppe Companion',
    'Culture & People',
    1080,
    1350,
    'Vertical archival poster with the Kazakh Tazy feathered sighthound in full double-suspension stride.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#FAF9F5"/>
      <rect x="64" y="64" width="952" height="1222" rx="34" fill="#FFFDF8" stroke="#9B7845" stroke-width="5"/>
      <circle cx="540" cy="660" r="365" fill="#173F35"/>
      <circle cx="540" cy="660" r="395" fill="none" stroke="#C4A063" stroke-width="4" stroke-dasharray="12 10"/>
      <g fill="#F8ECCD">
        <path d="M 325 645 C 265 635, 225 680, 240 718 C 258 705, 285 668, 330 660 Z"/>
        <path d="M 325 645 C 395 610, 485 620, 565 625 C 605 580, 635 530, 675 525 L 745 545 L 732 562 L 680 556 C 655 592, 632 645, 610 675 C 555 708, 485 705, 445 678 C 405 675, 365 685, 335 675 Z"/>
        <path d="M 672 532 C 645 555, 642 595, 660 602 C 674 585, 682 555, 682 535 Z" fill="#C4A063"/>
        <path d="M 345 668 L 265 775 L 250 778 L 255 760 L 325 655 Z"/>
        <path d="M 380 672 L 320 788 L 304 788 L 308 772 L 358 665 Z"/>
        <path d="M 595 670 L 725 765 L 742 762 L 734 748 L 610 655 Z"/>
        <path d="M 580 678 L 668 788 L 684 788 L 678 772 L 598 668 Z"/>
      </g>
      <path d="M 642 572 L 668 594" stroke="#C4A063" stroke-width="5" stroke-linecap="round"/>
      <line x1="255" y1="815" x2="785" y2="815" stroke="#5EEAD4" stroke-opacity="0.3" stroke-width="2.5"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-peop-10',
    'Nauryz Köje Bowl & Spring Blossom Heritage',
    'Culture & People',
    1080,
    1350,
    'Carved wooden Nauryz bowl with concentric wood-grain lines, seven symbolic garnish motifs, and blooming apricot twigs.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#102C25"/>
      <rect x="64" y="64" width="952" height="1222" rx="34" fill="#173F35" stroke="#C4A063" stroke-width="5"/>
      <circle cx="540" cy="675" r="380" fill="#F4EFE4" stroke="#C4A063" stroke-width="5"/>
      <g stroke="#593E1E" stroke-width="7" stroke-linecap="round" fill="none">
        <path d="M 355 645 Q 335 530 405 455"/><path d="M 725 645 Q 745 530 675 455"/><path d="M 540 635 L 540 390"/>
      </g>
      <g fill="#F4A4A4" stroke="#B64632" stroke-width="2">
        <circle cx="540" cy="375" r="24"/><circle cx="405" cy="445" r="21"/><circle cx="675" cy="445" r="21"/>
        <circle cx="350" cy="535" r="16"/><circle cx="730" cy="535" r="16"/>
      </g>
      <g fill="#FFF2CC">
        <circle cx="540" cy="375" r="5"/><circle cx="405" cy="445" r="4"/><circle cx="675" cy="445" r="4"/>
      </g>
      <rect x="445" y="908" width="190" height="22" rx="8" fill="#593E1E"/>
      <path d="M 305 645 L 775 645 Q 745 900 540 915 Q 335 900 305 645 Z" fill="#8A6734" stroke="#173F35" stroke-width="6"/>
      <ellipse cx="540" cy="645" rx="235" ry="38" fill="#FFF9E2" stroke="#8A6734" stroke-width="5"/>
      <ellipse cx="540" cy="649" rx="205" ry="26" fill="#E7D8BE"/>
      <g fill="#B64632">
        ${Array.from({ length: 7 }, (_, i) => `<circle cx="${414 + i * 42}" cy="${649 + (i % 2 === 0 ? -5 : 6)}" r="7"/>`).join('')}
      </g>
      <path d="M 340 730 Q 540 770 740 730" fill="none" stroke="#F8ECCD" stroke-width="4" stroke-dasharray="14 10"/>
      <path d="M 380 815 Q 540 845 700 815" fill="none" stroke="#C4A063" stroke-opacity="0.5" stroke-width="2.5"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-peop-11',
    'Aitys — Two Improvising Kazakh Aqyn Poets',
    'Culture & People',
    1080,
    1350,
    'Vertical poster featuring seated Kazakh aqyn poets strumming dombras across an embroidered stage carpet beneath concentric acoustic waves.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#0E241E"/>
      <rect x="64" y="64" width="952" height="1222" rx="34" fill="#102C25" stroke="#C4A063" stroke-width="5"/>
      <circle cx="540" cy="615" r="345" fill="#173F35" stroke="#C4A063" stroke-width="4"/>
      <circle cx="540" cy="615" r="270" fill="#C4A063" fill-opacity="0.14"/>
      <circle cx="540" cy="615" r="185" fill="none" stroke="#ECC266" stroke-opacity="0.28" stroke-width="2" stroke-dasharray="8 8"/>
      <g fill="#F8ECCD">
        <circle cx="325" cy="545" r="33"/>
        <path d="M 292 522 L 358 522 L 348 496 L 302 496 Z"/>
        <path d="M 275 605 C 310 590, 350 595, 380 620 L 405 800 L 440 865 L 225 865 L 257 785 Z"/>
        <ellipse cx="380" cy="745" rx="46" ry="32" transform="rotate(-18 380 745)" fill="#9B7845" stroke="#F8ECCD" stroke-width="3"/>
        <line x1="395" y1="735" x2="495" y2="688" stroke="#9B7845" stroke-width="9" stroke-linecap="round"/>
      </g>
      <g fill="#F8ECCD">
        <circle cx="755" cy="545" r="32"/>
        <path d="M 715 535 Q 755 455 795 535 L 807 630 L 705 630 Z" fill="#FAF4E8"/>
        <path d="M 700 620 C 730 595, 770 590, 805 605 L 823 785 L 855 865 L 640 865 L 675 800 Z"/>
        <ellipse cx="700" cy="745" rx="46" ry="32" transform="rotate(18 700 745)" fill="#9B7845" stroke="#F8ECCD" stroke-width="3"/>
        <line x1="685" y1="735" x2="585" y2="688" stroke="#9B7845" stroke-width="9" stroke-linecap="round"/>
      </g>
      <rect x="64" y="865" width="952" height="421" fill="#091612"/>
      <rect x="175" y="865" width="730" height="28" rx="6" fill="#B64632" stroke="#C4A063" stroke-width="3"/>
      <g stroke="#F8ECCD" stroke-opacity="0.45" stroke-width="2" fill="none">
        ${Array.from({ length: 8 }, (_, i) => `<polygon points="${240 + i * 85},872 ${256 + i * 85},879 ${240 + i * 85},886 ${224 + i * 85},879"/>`).join('')}
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-peop-12',
    'Tüs Kiiz — Embroidered Kazakh Wall Tapestry',
    'Culture & People',
    1080,
    1350,
    'Richly framed vertical velvet tüs kiiz wall hanging featuring emerald, gold, and turquoise medallions with lower woven tassels.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#173F35"/>
      <rect x="115" y="105" width="850" height="1040" rx="22" fill="#8C2F20" stroke="#E7D8BE" stroke-width="8"/>
      <rect x="165" y="155" width="750" height="940" rx="14" fill="#173F35" stroke="#C4A063" stroke-width="5"/>
      <g fill="none" stroke="#F8ECCD" stroke-width="6">
        <circle cx="540" cy="625" r="185" stroke="#ECC266"/>
        <circle cx="540" cy="625" r="120"/>
        <circle cx="540" cy="300" r="88" stroke="#5EEAD4"/>
        <circle cx="540" cy="950" r="88" stroke="#5EEAD4"/>
      </g>
      <g fill="none" stroke="#ECC266" stroke-opacity="0.55" stroke-width="3">
        <path d="M 225 225 C 270 225 280 270 245 275"/><path d="M 855 225 C 810 225 800 270 835 275"/>
        <path d="M 225 1025 C 270 1025 280 980 245 975"/><path d="M 855 1025 C 810 1025 800 980 835 975"/>
      </g>
      <polygon points="540,485 680,625 540,765 400,625" fill="#C4A063" fill-opacity="0.28" stroke="#FFF2CC" stroke-width="4"/>
      <g stroke="#E7D8BE" stroke-width="3">
        ${Array.from({ length: 22 }, (_, idx) => `<line x1="${150 + idx * 37}" y1="1145" x2="${150 + idx * 37}" y2="1220"/>`).join('')}
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-peop-13',
    'Kokpar — Equestrian Steppe Riders Heritage',
    'Culture & People',
    1080,
    1350,
    'Dynamic minimalist dusk line-art poster of two Kazakh riders galloping abreast over the steppe turf.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="kokpSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0B1E3D"/><stop offset="60%" stop-color="#8C4835"/><stop offset="100%" stop-color="#ECC266"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#kokpSky)"/>
      <circle cx="540" cy="495" r="225" fill="#FFF2CC" fill-opacity="0.45"/>
      <!-- Lead Rider & Galloping Steed -->
      <g fill="#0A1A15">
        <path d="M 205 795 C 285 755, 420 765, 515 775 C 565 720, 600 660, 645 645 L 668 622 L 678 645 L 725 675 L 708 696 L 652 686 C 628 730, 598 785, 574 826 C 495 852, 335 852, 245 842 Z"/>
        <path d="M 245 828 L 155 950 L 122 960 L 134 935 L 222 815 Z"/>
        <path d="M 290 832 L 238 958 L 218 972 L 214 950 L 265 832 Z"/>
        <path d="M 545 818 L 675 912 L 700 904 L 690 928 L 525 832 Z"/>
        <path d="M 565 805 L 620 882 L 578 942 L 560 928 L 592 882 L 540 822 Z"/>
        <path d="M 355 775 C 375 695, 422 650, 480 658 C 508 662, 518 695, 480 755 L 452 785 Z"/>
        <circle cx="490" cy="624" r="25"/>
      </g>
      <path d="M 412 668 Q 345 648 292 670" fill="none" stroke="#C4A063" stroke-width="5" stroke-linecap="round"/>
      <!-- Companion Rider slightly behind -->
      <g fill="#173F35" fill-opacity="0.88">
        <path d="M 545 815 C 615 780, 725 790, 810 800 C 855 752, 888 702, 928 688 L 948 668 L 956 688 L 998 712 L 982 730 L 932 722 C 912 762, 885 810, 862 848 C 792 872, 650 872, 575 862 Z"/>
        <path d="M 575 848 L 495 960 L 470 968 L 480 946 L 555 836 Z"/>
        <path d="M 835 840 L 950 925 L 972 918 L 964 940 L 818 852 Z"/>
        <circle cx="778" cy="672" r="23"/>
        <path d="M 672 798 C 690 726, 730 688, 780 695 C 805 698, 812 726, 780 780 L 755 805 Z"/>
      </g>
      <g fill="none" stroke="#FFF2CC" stroke-opacity="0.32" stroke-width="3" stroke-linecap="round">
        <path d="M 110 940 Q 250 924 385 944"/><path d="M 455 952 Q 615 936 775 954"/>
      </g>
      <rect x="0" y="965" width="1080" height="385" fill="#0B1F1A"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-peop-14',
    'Qazaqsha Quraq Körpe — Patchwork Quilt Geometry',
    'Culture & People',
    1080,
    1350,
    'Architectural geometric tapestry celebrating traditional Kazakh quraq körpe patchwork patterns with fine seam stitch lines.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#173F35"/>
      <rect x="64" y="64" width="952" height="1222" rx="28" fill="#FAF4E8" stroke="#C4A063" stroke-width="6"/>
      ${Array.from({ length: 4 }, (_, row) =>
        Array.from({ length: 3 }, (_, col) => {
          const x = 135 + col * 270;
          const y = 135 + row * 270;
          return `
            <rect x="${x}" y="${y}" width="250" height="250" fill="${(row + col) % 2 === 0 ? '#173F35' : '#8C2F20'}" stroke="#C4A063" stroke-width="3"/>
            <polygon points="${x + 125},${y + 20} ${x + 230},${y + 125} ${x + 125},${y + 230} ${x + 20},${y + 125}" fill="#F4EFE4" stroke="#C4A063" stroke-width="3"/>
            <polygon points="${x + 125},${y + 62} ${x + 188},${y + 125} ${x + 125},${y + 188} ${x + 62},${y + 125}" fill="${(row + col) % 2 === 0 ? '#0D9488' : '#C4A063'}"/>
            <circle cx="${x + 125}" cy="${y + 125}" r="14" fill="#FAF4E8" fill-opacity="0.6"/>
          `;
        }).join('')
      ).join('')}
    </svg>`
  ),
];

// =====================================================================
// 4. PRECISION MAPS & KAZAKHSTAN GEOGRAPHY (8 — 4:5 VERTICAL, MATHEMATICALLY PROJECTED, ZERO TEXT)
// =====================================================================
const MAP_GEOGRAPHY_ASSETS: BuiltinHeritageAssetSpec[] = [
  makeHeritageAsset(
    'qazaq-map-01',
    'Kazakhstan Cartographic Map — Coastline, Lakes & Major Cities',
    'Maps & Geography',
    1080,
    1350,
    'Mathematically projected vertical poster map of Kazakhstan showing Caspian bathymetry contours, river traces, Aral, Balkhash, Zaysan, Alakol, and double-ring city markers.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#0E241E"/>
      <rect x="44" y="44" width="992" height="1262" rx="28" fill="#102C25" stroke="#C4A063" stroke-width="4"/>
      <rect x="58" y="58" width="964" height="1234" rx="20" fill="none" stroke="#C4A063" stroke-opacity="0.28" stroke-width="1.5"/>
      ${MAP_BORDER_TICKS('#C4A063')}
      <!-- Curved cartographic graticule grid -->
      <g stroke="#E7D8BE" stroke-opacity="0.12" stroke-width="1.5" fill="none">
        <line x1="220" y1="44" x2="220" y2="1306"/><line x1="435" y1="44" x2="435" y2="1306"/>
        <line x1="650" y1="44" x2="650" y2="1306"/><line x1="865" y1="44" x2="865" y2="1306"/>
        <path d="M 44 375 Q 540 345 1036 375"/><path d="M 44 685 Q 540 652 1036 685"/><path d="M 44 995 Q 540 965 1036 995"/>
      </g>
      <path d="${CASPIAN_SHELF_PATH}" fill="#0B3B48" fill-opacity="0.72" stroke="#5EEAD4" stroke-opacity="0.32" stroke-width="1.8"/>
      <path d="M 44 745 L 122 745 L 158 790 L 152 848 L 195 890 L 210 965 L 44 965 Z" fill="#072B35" fill-opacity="0.65"/>
      <path d="${KZ_OUTLINE_PATH}" fill="#1E5144" stroke="#E7D8BE" stroke-width="4.5" stroke-linejoin="round"/>
      <!-- Subtle hydrographic river veins -->
      <g fill="none" stroke="#5EEAD4" stroke-opacity="0.32" stroke-width="2.2" stroke-linecap="round">
        <path d="M 257 554 L 200 570 L 209 639 L 211 705"/>
        <path d="M 678 586 L 641 570 L 573 554 L 538 504 L 590 449"/>
        <path d="M 937 688 L 885 613 L 832 596 L 762 534 L 731 481"/>
        <path d="M 564 891 L 566 829 L 509 780 L 435 747 L 415 737"/>
        <path d="M 834 806 L 764 809 L 729 777 L 698 760"/>
      </g>
      <path d="${ARAL_PATH}" fill="#0D9488" stroke="#5EEAD4" stroke-opacity="0.4" stroke-width="1.5"/>
      <path d="${BALKHASH_PATH}" fill="#5EEAD4"/>
      <path d="${ZAYSAN_PATH}" fill="#5EEAD4"/>
      <path d="${ALAKOL_PATH}" fill="#5EEAD4"/>
      <path d="${TENGIZ_PATH}" fill="#5EEAD4"/>
      <circle cx="640" cy="571" r="24" fill="none" stroke="#ECC266" stroke-opacity="0.52" stroke-width="2"/>
      <circle cx="640" cy="571" r="12" fill="#C4A063" stroke="#FFFFFF" stroke-width="3.5"/>
      <circle cx="760" cy="831" r="17" fill="none" stroke="#5EEAD4" stroke-opacity="0.45" stroke-width="1.8"/>
      <g fill="#5EEAD4" stroke="#0E241E" stroke-width="2">
        <circle cx="760" cy="831" r="9.5"/><circle cx="599" cy="861" r="8"/><circle cx="570" cy="829" r="7.5"/>
        <circle cx="676" cy="616" r="7.5"/><circle cx="194" cy="818" r="7.5"/><circle cx="211" cy="704" r="7.5"/>
        <circle cx="199" cy="569" r="7.5"/><circle cx="885" cy="611" r="7.5"/><circle cx="590" cy="449" r="7.5"/>
      </g>
      <g transform="translate(915,1120)" stroke="#C4A063" fill="none" stroke-width="2">
        <circle cx="0" cy="0" r="46" stroke-opacity="0.5"/><circle cx="0" cy="0" r="30" stroke-opacity="0.3" stroke-dasharray="4 4"/>
        <polygon points="0,-38 8,0 0,38 -8,0" fill="#E7D8BE" stroke="none"/>
        <polygon points="-38,0 0,-8 38,0 0,8" fill="#C4A063" stroke="none"/>
      </g>
      <line x1="115" y1="1120" x2="365" y2="1120" stroke="#C4A063" stroke-opacity="0.65" stroke-width="3"/>
      <line x1="115" y1="1106" x2="115" y2="1134" stroke="#C4A063" stroke-opacity="0.65" stroke-width="3"/>
      <line x1="177" y1="1113" x2="177" y2="1127" stroke="#C4A063" stroke-opacity="0.45" stroke-width="2"/>
      <line x1="240" y1="1106" x2="240" y2="1134" stroke="#C4A063" stroke-opacity="0.65" stroke-width="3"/>
      <line x1="302" y1="1113" x2="302" y2="1127" stroke="#C4A063" stroke-opacity="0.45" stroke-width="2"/>
      <line x1="365" y1="1106" x2="365" y2="1134" stroke="#C4A063" stroke-opacity="0.65" stroke-width="3"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-map-02',
    'Kazakhstan Topographic Relief & Mountain Arc',
    'Maps & Geography',
    1080,
    1350,
    'Clipped vertical relief map highlighting multi-tier Saryarka upland contours, Mangystau plateau ridges, and sunlit/shadowed East Altai and Tien Shan mountain arcs.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <clipPath id="kzRelClip"><path d="${KZ_OUTLINE_PATH}"/></clipPath>
      </defs>
      <rect width="1080" height="1350" fill="#FAF4E8"/>
      <rect x="44" y="44" width="992" height="1262" rx="28" fill="#FFFDF8" stroke="#9B7845" stroke-width="5"/>
      <rect x="58" y="58" width="964" height="1234" rx="20" fill="none" stroke="#9B7845" stroke-opacity="0.3" stroke-width="1.5"/>
      ${MAP_BORDER_TICKS('#9B7845')}
      <path d="${CASPIAN_SHELF_PATH}" fill="#0D9488" fill-opacity="0.22" stroke="#0D9488" stroke-opacity="0.32" stroke-width="1.5"/>
      <path d="${KZ_OUTLINE_PATH}" fill="#E7DFCD"/>
      <g clip-path="url(#kzRelClip)">
        <!-- Multi-tier hypsometric contour rings for Saryarka Kazakh Uplands -->
        <ellipse cx="628" cy="628" rx="185" ry="90" fill="#DCD0B7" fill-opacity="0.58"/>
        <ellipse cx="628" cy="628" rx="142" ry="66" fill="#CFC0A1" fill-opacity="0.65"/>
        <ellipse cx="628" cy="628" rx="102" ry="44" fill="none" stroke="#9B7845" stroke-opacity="0.52" stroke-width="2" stroke-dasharray="8 6"/>
        <!-- Mugodzhar Hills & Mangystau plateau ridge marks -->
        <path d="M 308 585 Q 326 625 322 668" fill="none" stroke="#9B7845" stroke-opacity="0.52" stroke-width="4" stroke-linecap="round"/>
        <path d="M 205 785 L 235 815 M 215 772 L 245 802" stroke="#9B7845" stroke-opacity="0.48" stroke-width="3" stroke-linecap="round"/>
        <!-- Tien Shan, Dzungarian Alatau, and Kazakh Altai massifs -->
        <g fill="#173F35">
          <polygon points="645,862 695,808 742,854"/><polygon points="675,860 720,805 765,852"/>
          <polygon points="742,846 788,785 832,842"/><polygon points="798,818 848,748 892,808"/>
          <polygon points="828,660 882,585 930,652"/><polygon points="892,645 942,580 985,640"/>
        </g>
        <g fill="#FAF4E8" fill-opacity="0.82">
          <polygon points="720,805 734,826 720,819 706,826"/><polygon points="788,785 802,806 788,799 774,806"/>
          <polygon points="848,748 860,768 848,761 836,768"/>
          <polygon points="882,585 896,608 882,601 868,608"/><polygon points="942,580 956,602 942,595 928,602"/>
        </g>
      </g>
      <path d="${KZ_OUTLINE_PATH}" fill="none" stroke="#173F35" stroke-width="5" stroke-linejoin="round"/>
      <path d="${BALKHASH_PATH}" fill="#0D9488"/>
      <path d="${ARAL_PATH}" fill="#0D9488"/>
      <path d="${ZAYSAN_PATH}" fill="#0D9488"/>
      <path d="${ALAKOL_PATH}" fill="#0D9488"/>
      <path d="${TENGIZ_PATH}" fill="#0D9488"/>
      <g transform="translate(540,1115)" fill="none" stroke="#9B7845" stroke-opacity="0.65" stroke-width="3">
        <circle cx="0" cy="0" r="46"/><circle cx="0" cy="0" r="32" stroke-opacity="0.35"/><polygon points="0,-28 24,18 -24,18"/>
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-map-03',
    'Five Geographic Regions of Kazakhstan Map',
    'Maps & Geography',
    1080,
    1350,
    'Accurate regional partition of Kazakhstan highlighting West, North, Central, South, and East zones with Caspian Sea shelf context and crisp archival border seams.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <clipPath id="kzRegClip"><path d="${KZ_OUTLINE_PATH}"/></clipPath>
      </defs>
      <rect width="1080" height="1350" fill="#0F2447"/>
      <rect x="44" y="44" width="992" height="1262" rx="28" fill="#0A1A15" stroke="#C4A063" stroke-width="4"/>
      <rect x="58" y="58" width="964" height="1234" rx="20" fill="none" stroke="#C4A063" stroke-opacity="0.26" stroke-width="1.5"/>
      ${MAP_BORDER_TICKS('#C4A063')}
      <path d="${CASPIAN_SHELF_PATH}" fill="#0B3B48" fill-opacity="0.58" stroke="#5EEAD4" stroke-opacity="0.28" stroke-width="1.5"/>
      <g clip-path="url(#kzRegClip)">
        <rect x="85" y="540" width="320" height="385" fill="#1E5144"/>
        <polygon points="405,420 795,420 790,592 405,592" fill="#173F35"/>
        <polygon points="405,592 790,592 775,738 405,738" fill="#9B7845"/>
        <polygon points="385,738 890,715 890,930 385,930" fill="#0D9488"/>
        <polygon points="788,480 1005,480 1005,735 775,738" fill="#163464"/>
        <g stroke="#FAF4E8" stroke-opacity="0.45" stroke-width="2.5" fill="none">
          <line x1="405" y1="420" x2="405" y2="738"/><line x1="405" y1="592" x2="790" y2="592"/>
          <line x1="385" y1="738" x2="775" y2="738"/><line x1="790" y1="480" x2="775" y2="738"/>
        </g>
      </g>
      <path d="${KZ_OUTLINE_PATH}" fill="none" stroke="#F8ECCD" stroke-width="5" stroke-linejoin="round"/>
      <path d="${BALKHASH_PATH}" fill="#09292E" fill-opacity="0.72" stroke="#5EEAD4" stroke-opacity="0.45" stroke-width="1.2"/>
      <path d="${ARAL_PATH}" fill="#09292E" fill-opacity="0.72" stroke="#5EEAD4" stroke-opacity="0.45" stroke-width="1.2"/>
      <circle cx="640" cy="571" r="20" fill="none" stroke="#FFF2CC" stroke-opacity="0.48" stroke-width="2"/>
      <circle cx="640" cy="571" r="10" fill="#FFF2CC" stroke="#0E241E" stroke-width="3"/>
      <g transform="translate(540,1115)">
        <rect x="-150" y="-12" width="44" height="24" rx="4" fill="#1E5144" stroke="#E7D8BE" stroke-width="2"/>
        <rect x="-86" y="-12" width="44" height="24" rx="4" fill="#173F35" stroke="#E7D8BE" stroke-width="2"/>
        <rect x="-22" y="-12" width="44" height="24" rx="4" fill="#9B7845" stroke="#E7D8BE" stroke-width="2"/>
        <rect x="42" y="-12" width="44" height="24" rx="4" fill="#0D9488" stroke="#E7D8BE" stroke-width="2"/>
        <rect x="106" y="-12" width="44" height="24" rx="4" fill="#163464" stroke="#E7D8BE" stroke-width="2"/>
      </g>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-map-04',
    'Great Silk Road Through Kazakhstan Route Map',
    'Maps & Geography',
    1080,
    1350,
    'Parchment-gold vertical Kazakhstan cartography tracing the southern Silk Road oasis corridor plus northern Saryarka caravan spur and major oasis fortresses.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#F4EFE4"/>
      <rect x="44" y="44" width="992" height="1262" rx="28" fill="#FFFDF8" stroke="#9B7845" stroke-width="5"/>
      <rect x="58" y="58" width="964" height="1234" rx="20" fill="none" stroke="#9B7845" stroke-opacity="0.3" stroke-width="1.5"/>
      ${MAP_BORDER_TICKS('#9B7845')}
      <path d="${CASPIAN_SHELF_PATH}" fill="#0D9488" fill-opacity="0.16" stroke="#0D9488" stroke-opacity="0.25" stroke-width="1.5"/>
      <path d="${KZ_OUTLINE_PATH}" fill="#F4EFE4" stroke="#173F35" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="${BALKHASH_PATH}" fill="#0D9488" fill-opacity="0.68"/>
      <path d="${ARAL_PATH}" fill="#0D9488" fill-opacity="0.68"/>
      <path d="${ZAYSAN_PATH}" fill="#0D9488" fill-opacity="0.65"/>
      <!-- Main Southern Silk Road trunk + Northern Saryarka branch -->
      <path d="M 211 704 Q 385 765 509 778 Q 550 818 570 829 L 599 861 L 638 842 Q 705 836 760 831 L 834 806" fill="none" stroke="#B64632" stroke-width="5.5" stroke-dasharray="14 12" stroke-linecap="round"/>
      <path d="M 570 829 Q 598 730 622 652 Q 690 658 764 736" fill="none" stroke="#9B7845" stroke-width="3.5" stroke-dasharray="8 8" stroke-linecap="round"/>
      <g fill="#B64632" stroke="#FFFDF8" stroke-width="3">
        <circle cx="211" cy="704" r="9"/><circle cx="509" cy="778" r="9"/><circle cx="570" cy="829" r="11"/>
        <circle cx="599" cy="861" r="9.5"/><circle cx="638" cy="842" r="9.5"/><circle cx="760" cy="831" r="11"/>
        <circle cx="834" cy="806" r="8"/>
      </g>
      <circle cx="570" cy="829" r="20" fill="none" stroke="#B64632" stroke-opacity="0.45" stroke-width="2"/>
      <circle cx="760" cy="831" r="20" fill="none" stroke="#B64632" stroke-opacity="0.45" stroke-width="2"/>
      <path d="M 320 1120 L 760 1120" stroke="#B64632" stroke-opacity="0.55" stroke-width="4" stroke-dasharray="14 12"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-map-05',
    'Caspian to Altai River & Lake Hydrography Map',
    'Maps & Geography',
    1080,
    1350,
    'Vertical hydrographic map plotting the Ural, Ishim, Tobol, Irtysh, Syr Darya, Chu, and Ili rivers flowing into Kazakhstan’s major lakes.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#0A1A15"/>
      <rect x="44" y="44" width="992" height="1262" rx="28" fill="#0E241E" stroke="#5EEAD4" stroke-opacity="0.48" stroke-width="4"/>
      <rect x="58" y="58" width="964" height="1234" rx="20" fill="none" stroke="#5EEAD4" stroke-opacity="0.22" stroke-width="1.5"/>
      ${MAP_BORDER_TICKS('#5EEAD4')}
      <path d="${CASPIAN_SHELF_PATH}" fill="#0B3B48" fill-opacity="0.68" stroke="#5EEAD4" stroke-opacity="0.3" stroke-width="1.5"/>
      <path d="${KZ_OUTLINE_PATH}" fill="#14332C" stroke="#E7D8BE" stroke-opacity="0.72" stroke-width="4" stroke-linejoin="round"/>
      <g fill="none" stroke="#5EEAD4" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
        <!-- Ural River -->
        <path d="M 257 554 L 200 570 L 209 639 L 211 705"/>
        <!-- Tobol & Ishim Rivers -->
        <path d="M 432 518 L 468 476 L 512 452" stroke-width="3"/>
        <path d="M 678 586 L 641 570 L 573 554 L 538 504 L 590 449"/>
        <!-- Irtysh River -->
        <path d="M 937 688 L 885 613 L 832 596 L 762 534 L 731 481"/>
        <!-- Syr Darya & Chu Rivers -->
        <path d="M 564 891 L 566 829 L 509 780 L 435 747 L 415 737"/>
        <path d="M 676 854 L 625 832 L 585 794" stroke-width="3" stroke-opacity="0.75"/>
        <!-- Ili River to Balkhash -->
        <path d="M 834 806 L 764 809 L 732 775 L 716 742"/>
      </g>
      <path d="${BALKHASH_PATH}" fill="#5EEAD4"/>
      <path d="${ARAL_PATH}" fill="#5EEAD4"/>
      <path d="${ZAYSAN_PATH}" fill="#5EEAD4"/>
      <path d="${ALAKOL_PATH}" fill="#5EEAD4"/>
      <path d="${TENGIZ_PATH}" fill="#5EEAD4"/>
      <path d="M 330 1110 Q 435 1090 540 1110 T 750 1110" fill="none" stroke="#5EEAD4" stroke-opacity="0.52" stroke-width="3.5"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-map-06',
    'Astana–Almaty–Turkistan Golden Triangle Map',
    'Maps & Geography',
    1080,
    1350,
    'Minimalist vertical heritage transit map connecting Astana, Almaty, and Turkistan at exact geographic coordinates with hydrographic context.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#173F35"/>
      <rect x="44" y="44" width="992" height="1262" rx="28" fill="#102C25" stroke="#C4A063" stroke-width="4"/>
      <rect x="58" y="58" width="964" height="1234" rx="20" fill="none" stroke="#C4A063" stroke-opacity="0.28" stroke-width="1.5"/>
      ${MAP_BORDER_TICKS('#C4A063')}
      <path d="${CASPIAN_SHELF_PATH}" fill="#0B3B48" fill-opacity="0.52"/>
      <path d="${KZ_OUTLINE_PATH}" fill="#173F35" stroke="#C4A063" stroke-width="4" stroke-linejoin="round"/>
      <path d="${BALKHASH_PATH}" fill="#0D9488" fill-opacity="0.52"/>
      <path d="${ARAL_PATH}" fill="#0D9488" fill-opacity="0.45"/>
      <path d="M 640 571 Q 726 694 760 831 Q 665 852 570 829 Q 590 698 640 571 Z" fill="#C4A063" fill-opacity="0.18" stroke="#ECC266" stroke-width="4.5" stroke-dasharray="10 8"/>
      <circle cx="640" cy="571" r="26" fill="none" stroke="#ECC266" stroke-opacity="0.48" stroke-width="2"/>
      <circle cx="640" cy="571" r="14" fill="#ECC266" stroke="#FFFFFF" stroke-width="3.5"/>
      <circle cx="760" cy="831" r="22" fill="none" stroke="#5EEAD4" stroke-opacity="0.48" stroke-width="2"/>
      <circle cx="760" cy="831" r="12" fill="#5EEAD4" stroke="#FFFFFF" stroke-width="3.5"/>
      <circle cx="570" cy="829" r="22" fill="none" stroke="#F8ECCD" stroke-opacity="0.48" stroke-width="2"/>
      <circle cx="570" cy="829" r="12" fill="#F8ECCD" stroke="#FFFFFF" stroke-width="3.5"/>
      <circle cx="540" cy="1120" r="26" fill="none" stroke="#C4A063" stroke-opacity="0.5" stroke-width="2.5"/>
      <polygon points="540,1090 564,1135 516,1135" fill="none" stroke="#ECC266" stroke-opacity="0.7" stroke-width="2.5"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-map-07',
    '17 Regions & 3 Republican Cities Network Map',
    'Maps & Geography',
    1080,
    1350,
    'Vertical geodesic hub-and-spoke network plotting Astana, Almaty, Shymkent, and all 17 regional centers with Caspian and Balkhash geography.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#0B1B36"/>
      <rect x="44" y="44" width="992" height="1262" rx="28" fill="#0E241E" stroke="#C4A063" stroke-width="4"/>
      <rect x="58" y="58" width="964" height="1234" rx="20" fill="none" stroke="#C4A063" stroke-opacity="0.28" stroke-width="1.5"/>
      ${MAP_BORDER_TICKS('#C4A063')}
      <path d="${CASPIAN_SHELF_PATH}" fill="#0B3B48" fill-opacity="0.6"/>
      <path d="${KZ_OUTLINE_PATH}" fill="#173F35" stroke="#E7D8BE" stroke-width="4" stroke-linejoin="round"/>
      <path d="${BALKHASH_PATH}" fill="#0D9488" fill-opacity="0.42"/>
      <path d="${ARAL_PATH}" fill="#0D9488" fill-opacity="0.42"/>
      <g fill="none" stroke="#C4A063" stroke-opacity="0.48" stroke-width="2">
        <path d="M 640 571 Q 410 672 194 818"/><path d="M 640 571 Q 418 552 199 569"/>
        <path d="M 640 571 Q 422 630 211 704"/><path d="M 640 571 Q 485 578 326 600"/>
        <path d="M 640 571 Q 542 528 468 504"/><path d="M 640 571 Q 702 538 761 535"/>
        <path d="M 640 571 Q 765 576 885 611"/><path d="M 640 571 Q 715 692 760 831"/>
        <path d="M 640 571 Q 618 718 599 861"/><path d="M 640 571 Q 595 626 559 682"/>
        <path d="M 640 571 Q 570 678 509 778"/><path d="M 640 571 Q 722 668 792 773"/>
      </g>
      <g fill="#5EEAD4" stroke="#0E241E" stroke-width="2">
        <circle cx="199" cy="569" r="6.5"/><circle cx="211" cy="704" r="6.5"/><circle cx="194" cy="818" r="7"/>
        <circle cx="326" cy="600" r="6.5"/><circle cx="468" cy="504" r="6.5"/><circle cx="590" cy="449" r="6.5"/>
        <circle cx="595" cy="502" r="6.5"/><circle cx="761" cy="535" r="6.5"/><circle cx="676" cy="616" r="7"/>
        <circle cx="559" cy="682" r="6.5"/><circle cx="509" cy="778" r="6.5"/><circle cx="570" cy="829" r="6.5"/>
        <circle cx="638" cy="842" r="6.5"/><circle cx="792" cy="773" r="6.5"/><circle cx="833" cy="596" r="6.5"/>
        <circle cx="885" cy="611" r="7"/><circle cx="763" cy="810" r="6.5"/>
      </g>
      <circle cx="640" cy="571" r="24" fill="none" stroke="#ECC266" stroke-opacity="0.45" stroke-width="2"/>
      <circle cx="640" cy="571" r="13" fill="#ECC266" stroke="#FFFFFF" stroke-width="3.5"/>
      <circle cx="760" cy="831" r="16" fill="none" stroke="#F8ECCD" stroke-opacity="0.4" stroke-width="1.8"/>
      <circle cx="760" cy="831" r="10" fill="#F8ECCD" stroke="#0E241E" stroke-width="2.5"/>
      <circle cx="599" cy="861" r="16" fill="none" stroke="#F8ECCD" stroke-opacity="0.4" stroke-width="1.8"/>
      <circle cx="599" cy="861" r="10" fill="#F8ECCD" stroke="#0E241E" stroke-width="2.5"/>
    </svg>`
  ),
  makeHeritageAsset(
    'qazaq-map-08',
    'Kazakhstan Ecological Biomes Belt Map',
    'Maps & Geography',
    1080,
    1350,
    'Curved ecological biome zones—forest-steppe, steppe, semi-desert, desert, and alpine mountains—clipped to Kazakhstan’s exact perimeter with water bodies.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <clipPath id="kzBioClip"><path d="${KZ_OUTLINE_PATH}"/></clipPath>
      </defs>
      <rect width="1080" height="1350" fill="#FAF9F5"/>
      <rect x="44" y="44" width="992" height="1262" rx="28" fill="#FFFDF8" stroke="#9B7845" stroke-width="5"/>
      <rect x="58" y="58" width="964" height="1234" rx="20" fill="none" stroke="#9B7845" stroke-opacity="0.3" stroke-width="1.5"/>
      ${MAP_BORDER_TICKS('#9B7845')}
      <path d="${CASPIAN_SHELF_PATH}" fill="#0D9488" fill-opacity="0.22"/>
      <g clip-path="url(#kzBioClip)">
        <!-- Base desert floor -->
        <rect x="85" y="420" width="910" height="515" fill="#D99B52"/>
        <!-- Organic curved Semi-Desert, Steppe, and Northern Forest-Steppe belts -->
        <path d="M 85 420 L 995 420 L 995 755 Q 695 735 480 785 Q 260 765 85 785 Z" fill="#C4A063"/>
        <path d="M 85 420 L 995 420 L 995 628 Q 710 668 485 655 Q 250 672 85 635 Z" fill="#2E705D"/>
        <path d="M 85 420 L 995 420 L 995 512 Q 705 538 495 524 Q 260 544 85 520 Z" fill="#173F35"/>
        <!-- Alpine Altai & Tien Shan zone -->
        <path d="M 650 885 Q 745 815 840 778 Q 925 692 995 605 L 995 568 Q 885 575 818 710 Q 742 785 630 855 Z" fill="#0D9488"/>
        <g fill="none" stroke="#FAF9F5" stroke-opacity="0.32" stroke-width="2">
          <path d="M 85 520 Q 260 544 495 524 Q 705 538 995 512"/>
          <path d="M 85 635 Q 250 672 485 655 Q 710 668 995 628"/>
          <path d="M 85 785 Q 260 765 480 785 Q 695 735 995 755"/>
        </g>
      </g>
      <path d="${KZ_OUTLINE_PATH}" fill="none" stroke="#0E241E" stroke-width="5" stroke-linejoin="round"/>
      <path d="${BALKHASH_PATH}" fill="#0B5F63"/>
      <path d="${ARAL_PATH}" fill="#0B5F63"/>
      <path d="${ZAYSAN_PATH}" fill="#0B5F63"/>
      <g transform="translate(540,1115)">
        <rect x="-150" y="-12" width="44" height="24" rx="4" fill="#173F35"/>
        <rect x="-86" y="-12" width="44" height="24" rx="4" fill="#2E705D"/>
        <rect x="-22" y="-12" width="44" height="24" rx="4" fill="#C4A063"/>
        <rect x="42" y="-12" width="44" height="24" rx="4" fill="#D99B52"/>
        <rect x="106" y="-12" width="44" height="24" rx="4" fill="#0D9488"/>
      </g>
    </svg>`
  ),
];

export const EXTRA_HERITAGE_BRAND_ASSETS: BuiltinHeritageAssetSpec[] = [
  ...MORE_LANDMARK_ASSETS,
  ...MONUMENT_HISTORY_ASSETS,
  ...CULTURE_PEOPLE_ASSETS,
  ...MAP_GEOGRAPHY_ASSETS,
];
