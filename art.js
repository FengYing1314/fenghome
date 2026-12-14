const names = ['客厅', '主卧', '次卧', '餐厅', '厨房', '洗手间']
const tones = ['#89718a', '#7d70a1', '#5a77ab', '#ae683e', '#91713d', '#617fa1']
export function scene(name, on = false) {
  const n = names.indexOf(name)
  if (n < 0) return ''
  const rect = (x, y, w, h, r, c) =>
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" rx="' +
    r +
    '" fill="' +
    c +
    '"/>'
  const path = (d, c) => '<path d="' + d + '" fill="' + c + '"/>'
  const circle = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'
  const ink = tones[n],
    white = '#fff9e9',
    gold = on ? '#ffe092' : '#dfae70',
    wood = '#a47157',
    green = '#61776c',
    leaf = '#99a886'
  const plant =
    '<g transform="translate(24 88)">' +
    path('M0 20 Q-28 -14 -5 0 Q-11 -31 4 -11 Q15 -24 11 -5 Q34 -9 2 20', green) +
    path('M0 21 Q-1 -9 16 -4 Q16 8 0 21', leaf) +
    path('M-10 14H12L8 38H-5Z', wood) +
    '</g>'
  const lamp =
    rect(158, 0, 2, 39, 1, ink) +
    (on ? circle(159, 42, 28, '#fff4bb77') : '') +
    circle(159, 44, 6, gold) +
    path('M141 43Q159 11 177 43Z', ink)
  const foot = rect(46, 112, 7, 15, 2, wood) + rect(148, 112, 7, 15, 2, wood)
  const art =
    rect(54, 18, 43, 34, 1, white) +
    circle(81, 30, 7, gold) +
    path('M57 48L69 33L78 43L85 38L95 48Z', ink)
  let item = [
    art +
      foot +
      rect(45, 65, 110, 47, 13, ink) +
      rect(50, 72, 47, 30, 8, '#ffffff44') +
      rect(102, 72, 47, 30, 8, '#ffffff44') +
      rect(61, 84, 21, 20, 5, gold) +
      rect(44, 96, 114, 20, 7, white) +
      rect(37, 88, 18, 30, 6, ink) +
      rect(143, 88, 18, 30, 6, ink) +
      rect(47, 110, 104, 9, 3, ink),
    ...[1, 2].map(
      (i) =>
        (i == 1 ? art : circle(73, 36, 17, white) + path('M72 23V36L82 40H77L70 37V23Z', ink)) +
        foot +
        rect(47, 60, 106, 49, 10, ink) +
        rect(55, 71, 42, 22, 6, white) +
        rect(103, 71, 42, 22, 6, white) +
        rect(41, 88, 118, 31, 8, white) +
        rect(46, 87, 108, 24, 5, ink) +
        rect(121, 87, 14, 33, 2, gold) +
        rect(36, 106, 127, 13, 4, ink),
    ),
    art +
      rect(39, 72, 26, 40, 10, ink) +
      rect(135, 72, 26, 40, 10, ink) +
      foot +
      rect(92, 95, 16, 31, 3, wood) +
      rect(59, 90, 82, 8, 4, wood) +
      rect(65, 85, 70, 5, 2, white) +
      circle(94, 79, 7, gold) +
      circle(105, 79, 7, '#cb7655') +
      path('M84 79H116L109 88H91Z', ink),
    rect(41, 30, 85, 7, 2, wood) +
      rect(50, 16, 14, 14, 3, ink) +
      rect(70, 10, 14, 20, 3, white) +
      rect(93, 16, 18, 14, 3, gold) +
      rect(44, 80, 117, 45, 3, ink) +
      rect(41, 76, 122, 7, 3, wood) +
      rect(52, 88, 49, 30, 2, '#233849') +
      rect(58, 94, 37, 18, 1, '#778997') +
      rect(119, 90, 23, 3, 1, white) +
      rect(57, 58, 36, 18, 6, white) +
      rect(53, 57, 44, 4, 2, gold) +
      path('M129 76V60Q129 42 143 47L143 51Q134 47 134 60V76Z', ink),
    circle(87, 42, 26, ink) +
      circle(87, 42, 22, white) +
      path('M72 47L91 27L97 30L77 52Z', '#ccd9ef') +
      foot +
      rect(46, 89, 111, 30, 5, ink) +
      rect(42, 84, 120, 7, 3, wood) +
      path('M58 70H115Q110 87 86 86Q64 86 58 70', white) +
      rect(129, 66, 14, 18, 3, gold) +
      rect(133, 59, 6, 9, 1, ink) +
      rect(119, 94, 27, 27, 3, white),
  ][n]
  return (
    '<svg aria-hidden="true" viewBox="0 0 192 140">' +
    circle(102, 90, 76, ink + '20') +
    '<ellipse cx="99" cy="126" rx="91" ry="6" fill="' +
    ink +
    '29"/>' +
    lamp +
    plant +
    item +
    '</svg>'
  )
}

// 横幅随明暗主题切换，不需要摄像头或外部图床。
export function landscape() {
  const pine = (x, y, s) =>
    `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-2 0v-49h4V0zM0-120l-16 45 8-3-17 33 12-5-20 35 28-8h12l26 8-21-35 13 5-18-33 9 3Z"/></g>`
  return `<svg class="landscape" viewBox="0 0 820 300" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
 <defs>
 <linearGradient id="dusk" x2="0" y2="1"><stop stop-color="var(--sky)"/><stop offset=".62" stop-color="var(--horizon)"/><stop offset="1" stop-color="#7684a1"/></linearGradient>
 <linearGradient id="lake" x2=".25" y2="1"><stop stop-color="#e5c295"/><stop offset=".45" stop-color="#99a9c1"/><stop offset="1" stop-color="#526287"/></linearGradient>
 <linearGradient id="glass" x2="0" y2="1"><stop stop-color="#ffcc80"/><stop offset="1" stop-color="#fff0bc"/></linearGradient>
 <pattern id="wood" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#815345"/><rect width="2" height="6" fill="#644432"/></pattern>
 </defs>
 <rect width="820" height="300" fill="url(#dusk)"/>
 <g fill="#fff4cf"><circle cx="510" cy="92" r="93" opacity=".07"/><circle cx="510" cy="92" r="68" opacity=".12"/><circle cx="510" cy="92" r="42"/></g>
 <g fill="#fff1cd" opacity=".45"><path d="M210 84q90-9 149-5l69 5zm198 14q60-4 80-2l52 2zm188-28 84-7 108 7z"/></g>
 <g fill="#fff" class="stars">${Array.from({ length: 25 }, (_, i) => `<circle cx="${150 + ((i * i * 37 + i * 107) % 655)}" cy="${7 + ((i * 39 + i * i * 13) % 83)}" r="${i % 4 === 0 ? 1.6 : 0.95}"/>`).join('')}</g>
 <path fill="#6c8092" opacity=".55" d="M0 121L149 70l114 77 98-45 75 30 29-13 97 32 126-77 132 35v100H0Z"/>
 <path fill="#4e597c" opacity=".6" d="M0 133L138 89l165 66 58-22 93 31 99-37 55 19 128-58 84 40v82H0Z"/>
 <path fill="#3b4667" d="M0 168l222-39 93 25 75 27 172-20 124-20 134-36v109H0Z"/>
 <path fill="url(#lake)" d="M0 190H820V300H0Z"/>
 <path stroke="#fbe2b6" opacity=".5" stroke-width="2" d="M300 205h135m9-8h91m-153 19h53m-89 11h95m-38 12h65m-103 13h52m-96 9h82m-19 16h118"/>
 <g fill="#34405d">${Array.from({ length: 21 }, (_, i) => pine(569 + 13 * i, 180, 0.26 + ((i * 7) % 11) / 17)).join('')}</g>
 <path fill="#28314c" d="M360 300l27-31 57-19-19-8 46-23 218-19 131-31v131z"/>
 <g fill="#212840">${[
   [477, 227, 0.68],
   [449, 231, 0.95],
   [776, 209, 1.7],
   [808, 217, 1.02],
   [733, 208, 1.16],
 ]
   .map((a) => pine(...a))
   .join('')}</g>
 <g transform="translate(468 98)">
 <path fill="#171c2f" d="M0 124h256v10H0zM31 134h6v18h-6zm166 0h7v15h-7z"/>
 <path fill="#b87a50" d="M-9 119h278l-13 6H1z"/>
 <path fill="url(#wood)" d="M106 113V43l51-35 52 36v72z"/>
 <path fill="#263c47" d="M157 2h46l60 42h-57z"/>
 <path fill="#f4cca0" d="M106 44l51-36 52 36v6l-52-36-51 36z"/>
 <path fill="#252c40" d="M94 46l63-47 63 47h-11l-52-38-51 38zm125-16v-27h10v36z"/>
 <path fill="url(#glass)" d="M120 49l37-27 37 27v24h-74z"/>
 <path stroke="#593b31" stroke-width="4" d="M157 21v55m-20-39v37m40-37v37m-57-23h74"/>
 <path fill="#1c253a" d="M20 70h212v49H20z"/><path fill="url(#glass)" d="M31 77h71v37H31zm91 0h90v37h-90z"/>
 <path fill="#8a6250" d="M39 105h37v9H39zm149-6h9v15h-9zm-9 0 5-7h16l6 7z"/>
 <path stroke="#4d3830" stroke-width="4" d="M53 77v38m24-38v38m70-38v38m32-38v38"/>
 <path fill="url(#wood)" d="M217 74h26v45h-26Z"/><path fill="#293943" d="M4 63h241l9 10H4Z"/>
 <path fill="#dfaa70" d="M4 73h250v3H4Z"/>
 <path fill="#b3bab2" d="M92 133h51v4H92zm-6 6h52v4H86zm-7 6h52v4H79z"/>
 </g>
 <path fill="#1f273f" d="M0 232l161-18 63 22 98 46 108-1 120-12 95 3 175-45v73H0Z"/>
 <g fill="#161d32">${[
   [332, 304, 0.83],
   [305, 304, 1.12],
   [256, 292, 1.54],
   [722, 305, 0.42],
   [770, 290, 0.8],
   [806, 305, 1.4],
 ]
   .map((a) => pine(...a))
   .join('')}</g>
 </svg>`
}

// 以屏幕数量选择构图。显示器亮灭由外层状态统一控制。
export function displayArt(count) {
  const layouts = {
    1: [[38, 8, 84, 49]],
    2: [
      [5, 14, 73, 43],
      [82, 14, 73, 43],
    ],
    3: [
      [5, 5, 29, 52],
      [38, 14, 66, 43],
      [108, 25, 47, 32],
    ],
  }
  const screens = layouts[count] || layouts[1]
  return `<svg viewBox="0 0 160 76" aria-hidden="true" fill="none">
 <path d="M4 69H156" stroke="currentColor" stroke-width="2" opacity=".34" stroke-linecap="round"/>
 ${screens
   .map(
     ([x, y, w, h], i) => `<g transform="translate(${x} ${y})">
 <path d="M${w / 2} ${h}v9m-9 1h18" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>
 <rect width="${w}" height="${h}" rx="4.5" fill="currentColor"/>
 <svg x="3" y="3" width="${w - 6}" height="${h - 6}" viewBox="0 0 60 38" preserveAspectRatio="xMidYMid slice">
 <rect width="60" height="38" class="glass"/>
 <g class="wallpaper">
 <circle cx="${i === 1 ? 43 : 27}" cy="11" r="5" fill="#ffdb9b"/>
 <path d="M0 21 13 16 28 24 46 14 60 19V38H0Z" fill="#9698d6"/>
 <path d="M0 15 24 28 37 23 60 31V38H0Z" fill="#5169a5"/>
 <path d="M0 31 16 27 30 33 60 20V38H0Z" fill="#324673"/>
 </g></svg></g>`,
   )
   .join('')}</svg>`
}
