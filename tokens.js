// 描述颜色的用途。可选强调色只影响交互与强调，不改变温度、告警或灯光的含义。
export const palettes = {
  blue: ['雾蓝', '#3158a6', '#a3c4ff', '#4266bf', '#537be0'],
  iris: ['紫藤', '#6947b6', '#cbb5ff', '#704ac0', '#916edc'],
  copper: ['琥珀', '#914317', '#ffb87f', '#a95020', '#c87337'],
  slate: ['岩灰', '#404b5f', '#d4d9e6', '#4f5a72', '#8996b2'],
}
const colors = Object.entries(palettes)
  .map(
    ([key, [, day, night, solid, active]]) =>
      `${key === 'blue' ? ':host' : `:host([data-color="${key}"])`}, .sample i[data-color="${key}"]{
    --accent-day:${day}; --accent-night:${night}; --solid:${solid}; --solid-night:${active};
  }`,
  )
  .join('\n')

export const tokens = /* css */ `
${colors}
:host {
  --space-1:4px; --space-2:8px; --space-3:12px; --space-4:16px; --space-5:20px; --space-6:24px;
  --gutter:var(--space-5); --inset:var(--space-5); --hit:44px;
  --radius-sm:10px; --radius-md:14px; --curve:20px; --radius-lg:24px;
  --caption:13px; --label:14px; --body:15px; --title:17px; --section:19px; --page:24px;
  --reading:clamp(22px,2cqw,28px); --display:clamp(30px,3.1cqw,44px);
  --paper:#f3f4f8; --panel:#fff; --quiet:#f3f5f9; --rule:#20294119;
  --ink:#202431; --sub:#535e72; --accent:var(--accent-day); --active:var(--solid);
  --symbol:#596884; --track:#798396; --gold:#914a06; --skyblue:#285bb1; --lavender:#7045b7;
  --warning:#a33e15; --danger:#b32d36; --sky:#7998c3; --horizon:#f5c79d;
  --shadow:0 2px 6px #13182a06; --overlay:0 16px 64px #05091a38;
  --fast:150ms; --normal:220ms;
  display:block; container-type:inline-size; background:var(--paper); color:var(--ink);
  font:var(--body)/1.45 system-ui,"PingFang SC","Microsoft YaHei",sans-serif;
  font-variant-numeric:tabular-nums; -webkit-font-smoothing:antialiased;
  color-scheme:light;
}
:host([dark]) {
  color-scheme:dark;
  --paper:#121318; --panel:#1d1f26; --quiet:#272a33; --rule:#e4e8fa18;
  --ink:#f4f5f9; --sub:#b7bdcc; --accent:var(--accent-night); --active:var(--solid-night);
  --symbol:#bdc5d6; --track:#667085; --gold:#ffc47e; --skyblue:#95bcff; --lavender:#c7a8ff;
  --warning:#ffb079; --danger:#ff9a9e; --sky:#232949; --horizon:#ca8f82;
  --shadow:0 2px 8px #0001; --overlay:0 18px 66px #0006;
}
@container(max-width:1120px){main{--gutter:var(--space-4);--inset:var(--space-4)}}
@container(max-width:720px){
  main{--hit:48px;--gutter:var(--space-3);--inset:var(--space-4);--curve:18px;--page:21px;--section:18px;--reading:22px}
}
@media(pointer:coarse){main{--hit:48px}}
`
