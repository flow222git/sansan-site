// 「念」的〈水中月〉。和 tools/moon-water.mjs 同一座標，月心 (790,300)，水面自 y=654 開始。
// 只疊薄墨與留白。每一段光分兩岸錯開移動，水滴落在倒影中段，前後兩圈。
const glints = [
  'M704 675L812 668L882 672L789 675ZM859 681L956 679L895 683ZM469 682L648 677L529 682Z',
  'M634 707L773 701L831 706L746 711ZM765 719L955 710L891 716ZM1030 703L1233 698L1131 705Z',
  'M657 742L796 728L890 733L817 736L859 739L768 744ZM849 751L1003 747L925 752ZM280 731L572 724L402 733Z',
  'M593 774L726 765L850 768L778 775L814 778L675 779ZM896 774L1037 776L950 780ZM443 787L631 784L561 790Z',
  'M677 814L827 805L935 811L760 819ZM864 823L1079 820L957 827ZM1196 809L1522 802L1301 812Z',
  'M641 852L832 841L992 849L839 854L778 858ZM246 855L551 852L461 858ZM1029 861L1123 855L1270 859Z',
  'M533 892L725 879L895 876L816 884L876 887L646 893ZM994 882L1257 875L1097 887Z',
];

const wave = `<path fill="#263e4b" d="M-318 0C-291 -48 51 -60 208 -37C22 -54 -280 -43 -318 0M316 3Q291 32 106 44Q309 28 316 3M-294 16Q-234 49 98 44Q-196 57 -294 16"/>
<path d="M-313 5C-326 -16 -269 -38 -88 -45C-211 -36 -305 -21 -313 5M-15 -49Q239 -48 302 -17Q202 -44 -15 -49M319 -3Q316 21 209 31Q313 18 319 -3M-227 30Q-47 55 180 34Q7 65 -227 30M-305 9L-259 23L-302 14Z"/>`;

export const moonWaterLayer = `<svg class="moon-water" aria-hidden="true" focusable="false" viewBox="0 0 1600 900" fill="#fff5d2">
  <g class="moon-water__wisp">
    <path d="M294 410Q481 386 552 396Q632 367 700 389Q869 401 990 366Q940 391 766 402Q517 400 294 410Z"/>
    <path opacity=".55" d="M487 408Q672 392 958 383L859 398L1005 390L793 411Z"/>
  </g>
  ${glints.map((d, i) => `<g class="moon-water__glint" style="--drift:${(i % 2 ? -1 : 1) * (16 + i * 6)}px;--lag:${(i * .69).toFixed(2)}s">
      <path d="${d}" fill="#324e5c" opacity=".6" transform="translate(7 7)"/>
      <path d="${d}"/>
    </g>`).join('')}
  <g transform="translate(790 782)">
    <g class="moon-water__wave">${wave}</g>
    <g class="moon-water__wave moon-water__echo">${wave}</g>
  </g>
</svg>`;
