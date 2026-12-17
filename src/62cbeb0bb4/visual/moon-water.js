// 〈水中月〉。底圖是完整的靜湖，波紋從倒影 (790,780) 略偏右的地方開始。
// 光痕兩頭收筆，隔行向左右錯開。前景的光較寬，水中間讓出暗部。
const glints = [
  'M725 694Q790 687 880 691L817 693L842 695L772 694ZM636 699L718 698L683 701Z',
  'M662 717Q757 700 866 706L800 711L821 713Q753 711 662 717M845 713L946 711L873 716Z',
  'M696 731Q795 716 912 727Q849 723 783 733L804 729ZM642 736L752 734L694 739Z',
  'M588 749L752 740L852 743Q812 744 770 750L717 749L751 745ZM871 747L972 750L914 751ZM772 737L903 735L844 738Z',
  'M654 764Q729 751 880 757L843 761L865 762L759 764L778 759ZM893 770L980 769L935 772ZM604 760L685 757L635 761Z',
  'M600 780Q688 772 808 776L763 781L720 780ZM771 784Q841 774 921 779L836 785ZM930 781L980 778L968 781Z',
  'M700 792L803 790L915 796L851 797L879 800Q760 792 700 792M609 797L708 796L657 800ZM711 788L750 786L729 790Z',
  'M623 806Q758 814 850 808L797 815L835 817Q716 819 623 806M863 807L999 804L913 809ZM607 817L666 819L638 820Z',
  'M655 826Q749 832 883 825L855 831L881 833L771 834ZM885 839L1039 829L941 839ZM584 822L648 831L603 827ZM665 838L761 839L727 841Z',
  'M565 841L757 846L703 848ZM715 851Q822 846 963 846Q861 855 764 855L802 851Z',
  'M621 866L756 862L915 871L809 871L837 875L753 869ZM931 864L1090 858L996 866Z',
  'M562 889Q680 891 839 883L806 889L899 887Q712 897 562 889M894 881L1010 878L919 884Z',
];

// 波峰亮，波谷暗。留幾處斷筆，近側較厚。
const wave = `<path fill="#2c4350" d="M-470 3C-470 -91 -161 -131 66 -117C-171 -124 -454 -85 -470 3M466 23Q427 88 160 115Q415 81 466 23M-439 48Q-298 132 116 120Q-284 148 -439 48"/>
<path d="M-466 8C-475 -62 -279 -111 -97 -116C-309 -102 -464 -54 -466 8M35 -119Q364 -108 456 -30Q357 -102 35 -119M470 -4Q472 57 309 85Q470 49 470 -4M-318 85Q-108 143 231 101Q-101 155 -318 85M-438 39L-371 69L-404 59Z"/>`;

export const moonWaterLayer = `<svg class="moon-water" aria-hidden="true" focusable="false" viewBox="0 0 1600 900" fill="#fff5d2">
  <defs>
    <radialGradient id="moon-front">
      <stop offset=".8" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="moon-pool" x2="0" y2="1">
      <stop stop-color="#c6c6b1"/><stop offset=".29" stop-color="#a6ab9f"/>
      <stop offset=".73" stop-color="#89938a"/><stop offset="1" stop-color="#606d71"/>
    </linearGradient>
    <mask id="moon-soft">
      <ellipse cx="790" cy="780" rx="150" ry="121" fill="url(#moon-front)"/>
    </mask>
    <clipPath id="moon-shore"><rect y="655" width="1600" height="245"/></clipPath>
    <mask id="moon-ripple" maskUnits="userSpaceOnUse" x="240" y="655" width="1140" height="245">
      <g transform="translate(818 788)">
        <ellipse class="moon-water__front" rx="470" ry="120" fill="url(#moon-front)"/>
      </g>
    </mask>
  </defs>
  <g class="moon-water__wisp">
    <path d="M294 410Q481 386 552 396Q632 367 700 389Q869 401 990 366Q940 391 766 402Q517 400 294 410Z"/>
    <path opacity=".55" d="M487 408Q672 392 958 383L859 398L1005 390L793 411Z"/>
  </g>
  <g mask="url(#moon-ripple)">
    <rect x="558" y="660" width="464" height="240" fill="url(#moon-pool)" mask="url(#moon-soft)"/>
    ${glints.map((d, i) => `<g class="moon-water__glint" style="--drift:${(i % 2 ? -1 : 1) * (22 + i * 4)}px;--lag:${(Math.abs(i - 5.5) * .32).toFixed(2)}s">
      <path d="${d}" fill="#344c5a" opacity=".52" transform="translate(6 6)"/>
      <path d="${d}"/>
    </g>`).join('')}
  </g>
  <g clip-path="url(#moon-shore)">
    <g transform="translate(818 788)">
      <g class="moon-water__wave">${wave}</g>
      <g class="moon-water__wave moon-water__echo">${wave}</g>
      <g class="moon-water__wave moon-water__last">${wave}</g>
    </g>
  </g>
</svg>`;
