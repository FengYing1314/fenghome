import { tokens } from './tokens.js'

export const style = /* css */ `
${tokens}
* {box-sizing:border-box}
main {
  min-height:calc(100dvh - 64px); padding:18px clamp(14px,3cqw,54px) 48px;
  background:radial-gradient(ellipse 75% 520px at 0 0,#919aca0a,transparent),
    radial-gradient(ellipse 85% 450px at 100% 0,#8b7bad09,transparent);
  --ha-card-background:var(--panel);--card-background-color:var(--panel);
  --ha-card-border-width:0;--ha-card-box-shadow:none;--ha-card-border-radius:var(--radius-md);
  --primary-text-color:var(--ink);--secondary-text-color:var(--sub);
  --primary-color:var(--accent);--divider-color:var(--rule);
}
.wrap{max-width:1420px;margin:auto}
button{
  appearance:none;border:none;background:none;color:inherit;font:inherit;margin:0;padding:0;
  cursor:pointer;text-align:left;min-width:0;touch-action:manipulation;
  transition:background var(--fast),box-shadow var(--fast),transform var(--fast);
  scroll-margin-block:76px 96px;
}
button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
button:active{transform:scale(.98)}
button:disabled{cursor:not-allowed;opacity:.55}
ha-icon{--mdc-icon-size:21px;display:inline-grid;place-items:center;flex:none;vertical-align:middle}
h1,h2,b,strong{margin:0;letter-spacing:-.025em}
h1{font-size:var(--page);font-weight:730}
h2{font-size:var(--title);font-weight:680;display:flex;gap:var(--space-2);align-items:center}
h2 ha-icon{color:var(--tone,var(--accent))}
small,.unit{font-size:var(--caption);color:var(--sub);font-weight:480}
b{font-size:var(--body);font-weight:630}
strong{font-size:20px;font-weight:630}
.row,.brand,.tools,header,.intro,.heading,.link,.weather,.theme,.quick,.ctrl,.ctrl-main,.metric,.metric-key,.showcase,.traffic,.readings {
  display:flex;align-items:center;gap:var(--space-2);
}
.row,header,.intro,.heading,.metric,.showcase,.traffic{justify-content:space-between}
header{margin-bottom:var(--space-4)}
.logo,.settings,.theme{display:flex;align-items:center;justify-content:center;border-radius:var(--radius-md);background:var(--panel);width:var(--hit);height:var(--hit)}
.logo{color:white;background:var(--solid);box-shadow:0 3px 9px #151c381a}
.tools{gap:var(--space-2)}
.theme{width:auto;gap:var(--space-2);padding:0 13px;color:var(--sub);font-size:var(--caption)}
.fresh{display:flex;align-items:center;font-size:var(--caption);color:var(--sub);margin-right:var(--space-2)}
.fresh:before{content:'';height:7px;width:7px;border-radius:50%;margin-right:var(--space-2);background:var(--accent);box-shadow:0 0 0 4px color-mix(in srgb,var(--accent) 12%,transparent)}
.fresh.late:before{background:var(--gold)}
.heading{margin:24px 0 12px}
.heading h2{font-size:var(--section)}
.link{color:var(--accent);font-size:var(--label);gap:2px;min-width:44px;justify-content:center;min-height:var(--hit)}
.link ha-icon{--mdc-icon-size:17px}
.grid,.split,.machines,.shortcuts,.sensors,.controls,.totals{display:grid;gap:var(--gutter);align-items:stretch;grid-template-columns:repeat(3,minmax(0,1fr))}
.split,.controls,.totals{grid-template-columns:repeat(2,minmax(0,1fr))}
.panel,.room,.quick,.reading,.intro{background:var(--panel);border:1px solid var(--rule);box-shadow:var(--shadow);border-radius:var(--curve);min-width:0}
.panel{padding:var(--inset);overflow:hidden}
.title{margin-bottom:var(--space-4);min-height:32px}
.intro{margin-bottom:var(--gutter);padding:14px 20px;flex-wrap:wrap}

.native{overflow:hidden;border-radius:var(--radius-md)}
.native+.native,.native+.controls,.controls+.native{margin-top:var(--space-3)}
.native:empty{min-height:68px;background:var(--quiet)}
/* 运维 */
.game-panel{margin-bottom:var(--gutter);padding-bottom:var(--space-2)}
.game-panel details{margin-top:var(--space-4)}
.game-header,.game-header h2,.game-state,.game-copy{display:flex;align-items:center;gap:var(--space-2)}
.game-header{gap:var(--space-3);margin-bottom:var(--space-4);flex-wrap:wrap}
.game-header h2{font-size:var(--section)}
.game-header h2 ha-icon{color:var(--skyblue);--mdc-icon-size:24px}
.game-state,.game-copy{min-height:var(--hit);font-size:var(--label);color:var(--accent);padding:0 var(--space-2);border-radius:var(--radius-sm)}
.game-state{order:1}
.game-state:before{content:'';width:7px;height:7px;background:currentColor;border-radius:50%}
.game-state.problem{color:var(--warning)}
.game-version{font-size:var(--label);color:var(--sub)}
.game-copy{order:2;margin-left:auto;min-width:0;max-width:100%;user-select:text}
.game-copy span{overflow-wrap:anywhere}
.game-copy ha-icon{--mdc-icon-size:17px;flex:none}
.game-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--space-2)}
.game-value{padding:var(--space-3);min-width:0;overflow-wrap:anywhere;border-radius:var(--radius-md);background:var(--quiet)}
.game-value strong{display:block;font-size:var(--reading);margin-top:var(--space-1)}
.game-value:first-child strong{color:var(--accent)}
@media(hover:hover){
 .game-copy:hover,.game-state:hover,.game-value:hover{background:color-mix(in srgb,var(--accent) 10%,var(--quiet))}
}
@container(max-width:1210px){
 .game-grid{grid-template-columns:repeat(4,minmax(0,1fr))}
}
@container(max-width:720px){
 .game-header{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 var(--space-1);margin-bottom:var(--space-2)}
 .game-header h2{font-size:var(--title)}
 .game-state{margin-left:auto;grid-row:1;grid-column:2}
 .game-version{grid-row:2;grid-column:1;font-size:var(--caption)}
 .game-copy{grid-row:2;grid-column:2;max-width:calc(100cqw - 172px);font-size:var(--caption);padding-inline:var(--space-1)}
 .game-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 .game-value{padding:var(--space-2) var(--space-3)}
 .game-value strong{font-size:var(--title)}
}
.primary-tone{--tone:var(--accent)}
.gold{--tone:var(--gold)}
.sky{--tone:var(--skyblue)}
.details{display:none}
.machine{background:linear-gradient(154deg,color-mix(in srgb,var(--tone) 10%,var(--panel)),var(--panel) 54%);position:relative}
.machine h2 ha-icon{display:grid;width:36px;height:36px;border-radius:var(--radius-sm);background:color-mix(in srgb,var(--tone) 13%,transparent)}
.machine .title{margin-bottom:var(--space-2)}
.showcase{min-height:126px;margin:3px 0 13px}
.primary{display:block}
.primary strong{display:block;font-size:var(--display);font-weight:620;line-height:1.3;letter-spacing:-.042em}
.primary .unit{font-size:16px;color:var(--tone);font-weight:550}
.unit:not(:empty){margin-left:var(--space-1);white-space:nowrap;letter-spacing:0}
.ring{position:relative;display:grid;place-items:center;width:102px;aspect-ratio:1}
.ring svg,.ring>span{grid-area:1/1;text-align:center}
.ring svg{width:100%;height:100%;transform:rotate(-90deg)}
.ring circle{fill:none;stroke:var(--rule);stroke-width:7}
.ring circle+circle{stroke:var(--tone);stroke-linecap:round;transition:stroke-dasharray .45s}
.ring b{font-size:var(--title);display:block}
.ring small,.ring .unit{font-size:var(--caption)}
.charge{padding:10px 7px 10px 0}
.cell{width:clamp(80px,8cqw,106px);height:49px;border:2px solid var(--tone);padding:var(--space-1);border-radius:var(--radius-sm);position:relative}
.cell:after{content:'';position:absolute;width:4px;height:16px;right:-8px;top:14px;background:var(--tone);border-radius:1px 3px 3px 1px}
.cell i{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,var(--tone) var(--level),var(--rule) var(--level));mask:repeating-linear-gradient(90deg,#000 0 8%,transparent 8% 10%);transition:width .3s}
.cell.low{--tone:var(--warning)}
.network{display:block}
.traffic{align-items:start}
.traffic .primary strong{font-size:clamp(22px,2cqw,30px)}
.traffic .unit{font-size:var(--caption);color:var(--sub)}
.traffic .primary:nth-child(2){text-align:right}
.traffic small{color:var(--skyblue);font-weight:600}
.traffic .primary+button small{color:var(--lavender)}
.plot{position:relative;line-height:1;margin-top:var(--space-1)}
.plot svg{display:block;width:100%;height:45px;background:repeating-linear-gradient(transparent 0 15px,var(--rule) 15px 16px)}
.plot path{stroke:var(--skyblue);fill:none;stroke-width:2;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.plot path+path{stroke:var(--lavender)}
.plot small{font-size:var(--caption);display:block;margin-top:3px;text-align:right}
.metrics{border-top:1px solid var(--rule);padding-top:var(--space-1)}
.metric{padding:var(--space-2) 0;width:100%;min-height:var(--hit)}
.metric-key{flex:none;color:var(--sub);font-size:var(--label);gap:var(--space-2)}
.metric ha-icon{--mdc-icon-size:18px}
.metric strong{font-size:16px;text-align:right;font-weight:620}
.metric.problem strong,.low{color:var(--warning)}
.machines+.split{margin-top:var(--gutter)}
.totals{gap:var(--space-2)}
.totals .primary{background:var(--quiet);border-radius:var(--radius-md);padding:12px 15px}
.totals strong{font-size:var(--page)}
.totals .unit{font-size:var(--caption)}
.meter{width:100%;margin-top:var(--space-4);font-size:var(--caption)}
.meter b{font-size:var(--label)}
.bar{display:block;overflow:hidden;border-radius:var(--radius-sm);height:6px;background:var(--rule);margin:7px 0}
.bar i{display:block;background:var(--tone,var(--accent));height:100%;border-radius:inherit;width:var(--amount);transition:width var(--normal)}

.battery-row{padding:var(--inset);--tone:var(--accent)}
.battery-row.low{--tone:var(--warning)}

.sensors{grid-template-columns:repeat(6,minmax(0,1fr));margin-bottom:var(--gutter)}
/* 总览及设备 */
.hero{position:relative;isolation:isolate;overflow:hidden;background:#293653;color:white;border-radius:var(--radius-lg);min-height:242px;display:flex;align-items:center}
.hero:after{position:absolute;inset:0;content:'';z-index:-1;background:linear-gradient(90deg,#293653 0%,#293653f7 26%,#2936538a 52%,transparent 74%)}
.landscape{position:absolute;right:0;bottom:0;width:auto;height:100%;max-width:none;z-index:-2;mask-image:linear-gradient(to right,transparent,#000 34%)}
:host([dark]) .hero:after{background:linear-gradient(90deg,#20263e 0%,#20263efa 24%,#20263e90 52%,transparent 74%)}
.stars{opacity:0}
:host([dark]) .stars{opacity:.77}
.hero-copy{padding:26px clamp(22px,3.2cqw,45px);position:relative;z-index:1}
.date{color:#e0e5f4;font-size:var(--label);letter-spacing:.04em}
.greeting{font-size:clamp(27px,3.2cqw,42px);font-weight:720;letter-spacing:-.025em;margin:4px 0}
.weather{font-size:var(--body);min-height:var(--hit)}
.assistant{width:145px;margin-top:var(--space-3);--ha-card-background:#ffffffeb;--primary-text-color:#222d49;--ha-card-border-radius:28px;--ha-card-padding:8px}
.assistant .native{border-radius:28px}
.shortcuts{grid-template-columns:repeat(5,minmax(0,1fr));gap:var(--space-2);margin-top:var(--space-4)}
.quick{padding:var(--space-4);gap:var(--space-3);border-radius:var(--curve);--tone:var(--accent)}
.quick.lights{--tone:var(--gold)}
.quick.camera{--tone:var(--skyblue)}
.quick.environment{--tone:#db725b}
.quick.ops{--tone:var(--lavender)}
.quick i,.ctrl i{width:38px;height:38px;display:grid;place-items:center;border-radius:var(--radius-md);background:color-mix(in srgb,var(--tone) 13%,transparent);color:var(--tone);flex:none}
.quick small,.ctrl small{display:block;margin-top:2px}
.room{width:100%;position:relative;display:flex;align-items:center;overflow:hidden;min-height:136px;--tint:#8b80ab; background:linear-gradient(125deg,var(--panel),color-mix(in srgb,var(--tint) 19%,var(--panel)))}
.room-1{--tint:#997ebc}.room-2{--tint:#618db7}.room-3{--tint:#c57f50}.room-4{--tint:#b99747}.room-5{--tint:#7793b2}
.room.lit{box-shadow:inset -33px -9px 57px #ffb73826}
.room-body{margin:16px 0 16px 20px;z-index:1}
.room-body b{font-size:var(--title)}
.room-body strong{display:block;font-size:var(--reading);margin:8px 0 4px;font-weight:620}
.room-body ha-icon{--mdc-icon-size:15px;margin-right:2px}
.room-body b ha-icon{opacity:.56}
.art{position:absolute;bottom:0;right:5%;width:50%;max-width:180px;pointer-events:none}
.art svg{display:block;width:100%}
.controls{gap:var(--space-2)}
.ctrl{position:relative;min-width:0;padding:4px 8px 4px 4px;gap:4px;
  border-radius:var(--radius-md);--tone:var(--symbol);background:var(--quiet);transition:background var(--normal)}
.ctrl-main{flex:1;padding:var(--space-2);min-height:56px;min-width:0}
.ctrl-main>div{min-width:0;overflow-wrap:anywhere}
.ctrl-main b{font-size:var(--body)}
.ctrl-main small{overflow-wrap:anywhere}
.ctrl i{width:32px;height:32px;border-radius:var(--radius-sm)}
.ctrl i ha-icon{--mdc-icon-size:19px}
.ctrl.lit,.ctrl.hot{background:color-mix(in srgb,var(--gold) 13%,var(--panel));--tone:var(--gold)}
.ctrl.lit i{background:#ffce68;color:#593604;box-shadow:0 0 15px #ffbd5654}
.ctrl.cool{--tone:var(--skyblue);background:color-mix(in srgb,var(--skyblue) 11%,var(--panel))}
.ctrl.climate,.controls:not(:has(>.climate))>:last-child:nth-child(odd),
.controls:has(>.climate)>:last-child:nth-child(even){grid-column:1/-1}


.unready{color:var(--sub)}
.toggle{display:grid;align-items:center;flex:none;min-height:var(--hit);width:var(--hit);justify-items:center}
.toggle>i{position:relative;display:block;width:42px;height:25px;border-radius:25px;background:var(--track)}
.toggle i:after{content:'';position:absolute;top:3px;left:3px;width:19px;height:19px;border-radius:100%;background:white;box-shadow:0 1px 4px #182c4140;transition:transform .2s}

.notice{position:fixed;bottom:115px;left:50%;transform:translateX(-50%);border-radius:var(--radius-md);padding:14px 20px;background:var(--ink);color:var(--paper);z-index:6;max-width:85%;width:max-content}
.notice:empty,nav{display:none}
@media(hover:hover){
  .quick:hover,button.room:hover,.battery-row:hover{transform:translateY(-2px);box-shadow:0 9px 18px #122a4212}
  .ctrl:has(.ctrl-main:hover),.metric:hover{background:color-mix(in srgb,var(--accent) 9%,var(--quiet))}
  .link:hover,.settings:hover{color:var(--skyblue)}
}
@container(max-width:1100px){
  .quick{padding:var(--space-3);gap:var(--space-2)}.quick i{width:32px;height:32px}
  .quick b{font-size:var(--label)}.quick small{font-size:var(--caption)}
  .hero{min-height:222px}
  .grid,.machines{grid-template-columns:repeat(2,minmax(0,1fr))}
  .machine.sky{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);column-gap:25px}
  .machine.sky .title{grid-row:1;grid-column:1}
  .machine.sky .metrics{grid-row:1/3;grid-column:2;border:0;display:grid;grid-template-columns:1fr 1fr;gap:4px 13px}
  .machine.sky .metric{display:block}
  .machine.sky .metric-key{font-size:var(--caption);gap:var(--space-2)}
  .machine.sky .metric strong{font-size:var(--label)}
  .sensors{grid-template-columns:repeat(3,minmax(0,1fr))}
  .charts .panel:last-child{grid-column:1/-1}
  .split .controls{grid-template-columns:1fr 1fr}
  .split .lamp{grid-column:1/-1}
  .ctrl-main{gap:var(--space-2);padding:var(--space-2)}
}
@container(max-width:850px){
  .shortcuts .quick{flex-direction:column;padding:10px 4px}
  .shortcuts small{display:none}
  .quick b{font-size:var(--caption)}
  .ctrl-main{flex-wrap:wrap}
  .split .controls{grid-template-columns:1fr}
  .totals strong{font-size:20px}.totals .primary{padding:var(--space-2)}

}
@container(max-width:720px){
  main{padding:0 0 calc(var(--space-2) + env(safe-area-inset-bottom,0px));min-height:0;
    height:calc(100dvh - var(--header-height,56px) - env(safe-area-inset-top,0px));
    display:grid;grid-template-rows:minmax(0,1fr) auto;row-gap:var(--space-2)}
  .wrap{width:100%;height:100%;overflow-y:auto;overscroll-behavior-y:contain;padding:var(--space-3);scroll-padding:var(--space-2)}
  .wrap button{scroll-margin-block:var(--space-2)}
  .room-list .room-panel{scroll-margin-block:var(--space-2)}

  header{margin-bottom:var(--space-3)}h1{font-size:var(--page)}
  .title{margin-bottom:var(--space-2)}.title h2{font-size:var(--title)}
  .brand,.tools{gap:var(--space-2)}.theme{width:var(--hit);padding:0}.theme span{display:none}

  .fresh{font-size:var(--caption);margin-right:0}
  .hero{border-radius:19px;min-height:182px}
  .hero-copy{padding:16px 17px}
  .date,.weather{font-size:var(--caption)}.greeting{font-size:24px}
  .weather{gap:var(--space-1)}
  .assistant{width:117px;font-size:var(--caption)}
  .landscape{height:100%;transform:translateX(5%)}
  .grid,.split,.machines{grid-template-columns:1fr}
  .grid.room-grid{grid-template-columns:1fr 1fr}
  .room-grid .room{min-height:122px}
  .room-grid .room-body{margin:12px 0 12px 12px}
  .room-grid .room-body strong{font-size:var(--section)}
  .room-grid .art{right:0}
  .room-body b{font-size:var(--body)}
  .quick b{font-size:var(--caption)}
  .shortcuts{gap:var(--space-1);margin-top:var(--space-2)}
  .shortcuts .quick{gap:var(--space-1);padding:9px 1px;border-radius:var(--radius-md)}
  .heading{margin:16px 1px 10px}.heading h2{font-size:var(--title)}
  .machine.sky{display:block}
  .machine{padding:12px 16px}
  .machine .title{margin:0}
  .machine .title h2 ha-icon{width:31px;height:31px}
  .details{display:flex;align-items:center;font-size:var(--caption);min-height:var(--hit);color:var(--sub);gap:3px}
  .details ha-icon{--mdc-icon-size:18px}
  .expanded .details ha-icon{transform:rotate(180deg)}
  .machines .machine:not(.expanded) .metrics{display:none}
  .machines .showcase{min-height:100px;margin:2px 0 4px}
  .machines .ring{width:86px}
  .machine.expanded .metrics{margin-top:var(--space-2)}
  .machine.sky .metrics{border-top:1px solid var(--rule);gap:3px 16px}
  .machine.sky .metric{display:flex}
  .metric,.metric-key{gap:var(--space-2)}.metric-key{font-size:var(--caption)}
  .metric strong{font-size:var(--body)}
  .showcase{min-height:106px;margin-bottom:var(--space-2)}
  .ring{width:92px}.network{min-height:118px}
  .cell{width:92px}.sensors{grid-template-columns:repeat(2,minmax(0,1fr))}
  .ctrl-main b{font-size:var(--caption)}
  .ctrl-main small{font-size:var(--caption)}
  nav{display:flex;margin:0 auto;z-index:4;
    background:color-mix(in srgb,var(--panel) 92%,transparent);backdrop-filter:blur(22px);border:1px solid var(--rule);
    padding:var(--space-1);border-radius:25px;width:min(calc(100% - 8px),552px);box-shadow:0 6px 30px #09172830}
  nav button{display:grid;justify-items:center;gap:3px;flex:1 1 0;min-height:52px;padding:7px 0;font-size:var(--caption);color:var(--sub);border-radius:21px}
  nav button[aria-current]{background:color-mix(in srgb,var(--accent) 14%,var(--panel));color:var(--accent);font-weight:700}
}
@container(max-width:430px){
  .machine.sky .metric{display:block}.machine.sky .metric strong{font-size:16px}
  .room-grid .room-body strong{font-size:var(--title);letter-spacing:-.045em}

  .landscape{transform:translateX(9%);mask-image:linear-gradient(90deg,transparent 32%,#000 81%)}
  .greeting{font-size:22px}.hero:after,:host([dark]) .hero:after{background:linear-gradient(90deg,#222c49ed,#222c4990 41%,transparent 72%)}
}
@container(max-width:370px){
  .hero-copy{padding-left:var(--space-3)}.title h2{font-size:var(--title)}
  .ctrl-main{padding:var(--space-1)}.totals .primary{padding:var(--space-2)}.ctrl-main small{font-size:var(--caption)}
  .totals .unit{font-size:var(--caption)}.ctrl .ctrl-main i{width:28px;height:28px}.metric-key{font-size:var(--caption)}
}
/* 房间与厨房 */
.room-list{display:grid;gap:var(--gutter);grid-template-columns:repeat(3,minmax(0,1fr))}
.room-panel{display:flex;flex-direction:column;padding:0;scroll-margin:80px 0 110px}
.selected-room{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 18%,transparent)}
.room-panel .room{border:0;border-radius:0;box-shadow:none;min-height:128px}
.room-panel .room-body{margin:14px 0 12px 19px}
.room-panel .art{width:44%;max-width:164px;right:4%}
.room-panel .room-body b{font-size:18px;display:inline-flex;align-items:center;min-height:32px}
.room-stats{display:flex;align-items:center;margin-top:var(--space-2)}
.room-stat{display:flex;align-items:center;gap:var(--space-1);min-height:44px;font-size:var(--reading);letter-spacing:-.04em;font-weight:610}
.room-stat ha-icon{color:var(--sub);--mdc-icon-size:15px}
.room-stat+.room-stat{color:var(--sub);font-size:16px;font-weight:500;letter-spacing:0}
.room-stat+.room-stat::before{content:'';height:16px;width:1px;background:currentColor;opacity:.32;margin:0 7px}
.voice{margin-left:var(--space-2);color:var(--sub);font-size:var(--caption);min-height:var(--hit)}
.room-devices{padding:var(--space-3);display:grid;gap:var(--space-2);flex:1}
.room-panel.kitchen .room-devices{grid-template-rows:auto 1fr}
.room-devices .controls{container-type:inline-size;align-content:stretch}
.room-devices .ctrl-main{align-self:stretch}
.room-devices .climate{display:flex;flex-direction:column;justify-content:center;align-items:stretch}
.room-devices .ctrl-main>div{overflow-wrap:anywhere}
.room-devices .ac-top{flex:1}
@container (max-width:370px){
  .room-devices .ctrl:not(:only-child):not(.climate) .ctrl-main>i{display:none}
  .room-devices .ctrl:not(:only-child):not(.climate) .ctrl-main{padding-inline:4px 0}
}
@container (max-width:310px){
  .room-devices .ac-top .ctrl-main>i{display:none}
}
.room-devices .controls>.ctrl:only-child,.room-devices .ctrl.climate{grid-column:1/-1}
.room-devices .ctrl-main{min-height:56px;padding:var(--space-2);gap:var(--space-2);flex-wrap:nowrap}
.room-devices .ctrl-main small{font-size:var(--caption)}
.room-devices .ctrl{padding:4px 8px 4px 4px}
.fridge{--tone:var(--skyblue);background:linear-gradient(115deg,color-mix(in srgb,var(--tone) 7%,var(--panel)),var(--panel));margin-bottom:var(--gutter)}
.fridge-dialog{width:min(510px,calc(100% - 24px));padding:0;border-radius:var(--curve)}

dialog .fridge{margin:0;padding:var(--space-4)}
dialog .title{margin-bottom:var(--space-2)}
.dismiss{width:var(--hit);height:var(--hit);border-radius:50%;background:var(--quiet);display:grid;place-items:center}
.kitchen-link{margin:12px auto 0}
.fridge-dialog .zones .setpoint{flex-direction:column;gap:3px;min-height:66px;font-size:var(--caption)}
.fridge-dialog .mode{flex-direction:column;gap:0}
.fridge-dialog .notice{position:static;transform:none;border-radius:0;width:100%;max-width:none}
.fridge-compact{margin:var(--gutter) 0 0}
.fridge-room{margin:0;padding:9px 12px;border-radius:var(--radius-md);border:0;background:var(--quiet);display:flex;flex-direction:column;justify-content:space-evenly;min-height:136px}
.fridge-room .title{margin:0 0 4px}
.fridge-room .title h2{font-size:var(--label);gap:var(--space-2)}
.fridge-room .link{font-size:var(--caption)}
.zones,.cold-modes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));text-align:center}
.zones>div{min-width:0}
.zones>div+div{border-left:1px solid var(--rule)}
.zone-temp,.setpoint{display:block;text-align:center;width:100%;color:var(--sub);font-size:var(--caption);padding:5px 0}
.zones strong{display:block;color:var(--ink);font-size:var(--reading);letter-spacing:-.04em}
.fridge-room strong{font-size:20px}
.zones .setpoint{display:flex;align-items:center;justify-content:center;gap:var(--space-2);font-size:var(--caption);min-height:46px}
.cold-modes{margin-top:var(--space-4);gap:var(--space-2)}
.mode{display:flex;align-items:center;justify-content:center;gap:var(--space-4);background:var(--quiet);border-radius:var(--radius-md);padding:6px 10px}
.mode button:first-child{font-weight:600;font-size:var(--label);text-align:center;min-height:var(--hit)}
.mode span{display:block;font-size:var(--caption);color:var(--sub);font-weight:480}
.mode.active{background:color-mix(in srgb,var(--accent) 10%,var(--panel))}
.mode.active span{color:var(--accent)}
@container (min-width:760px){.fridge-compact{display:flex;align-items:center}.fridge-compact .title{margin:0;width:31%}.fridge-compact .zones{flex:1}}
/* 直接控制。名称区域打开 HA 详情，输入控件独立接收点击。 */
.ac-top,.ac-tools,.ac-fan,.ac-adjust,.choice{display:flex;align-items:center}
.ctrl.climate{display:block}
.ac-top{gap:var(--space-2)}
.ac-tools{justify-content:space-between;gap:var(--space-1);flex-wrap:wrap;border-top:1px solid var(--rule);margin:3px 0 0 6px;padding:6px 0 2px}
.ac-tools[hidden],.ac-adjust[hidden]{display:none}
.ac-adjust{gap:var(--space-2)}
.ac-adjust b{min-width:54px;text-align:center}
.ac-step{display:grid;place-items:center;background:var(--panel);width:var(--hit);height:var(--hit);border-radius:var(--radius-md)}
.ac-fan{gap:var(--space-2);color:var(--sub)}
.ac-fan ha-icon{--mdc-icon-size:17px}
.choice{position:relative;gap:3px;padding:0 9px 0 12px;min-height:var(--hit);border-radius:var(--radius-sm);background:var(--panel);color:var(--accent);font-size:var(--caption);font-weight:550;min-width:0;max-width:100%;box-shadow:inset 0 0 0 1px var(--rule)}
.choice span{white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
.choice ha-icon{--mdc-icon-size:16px}
.ac-top .choice{flex:none;max-width:38%}
.ac-top .ctrl-main{flex-wrap:nowrap}
.split .ac-top .ctrl-main{padding-inline:5px}
.picker .choice{max-width:48%}
.ctrl-main>div{min-width:0}
.ctrl-main small:has(>span:empty){display:none}
.ctrl .toggle[aria-checked=true] i,.mode .toggle[aria-checked=true] i{background:var(--active)}
.ctrl.lamp .toggle[aria-checked=true] i{background:#cf7811}
.toggle[aria-checked=true] i:after{transform:translateX(17px)}
.toggle[aria-busy=true] i:after{opacity:.6}
.split.camera .controls{grid-template-columns:1fr}
.camera .ctrl-main{flex-wrap:nowrap}
.split .ctrl.climate{grid-column:1/-1}
@container (max-width:1120px){
  .room-list{grid-template-columns:repeat(6,minmax(0,1fr))}
  .room-panel.large{grid-column:span 3}
  .room-panel.kitchen{grid-column:1/-1;display:grid;grid-template-columns:1fr 1.4fr}
  .room-panel.kitchen .room-devices{grid-template-rows:auto;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr)}
  .kitchen .controls{align-content:stretch}
  .kitchen .ctrl-main{flex-direction:column;align-items:start;justify-content:center}
  .room-panel.small{grid-column:span 2}
  .room-panel.small .controls{grid-template-columns:1fr}
  .room-panel.small .art{width:36%;right:1%}
  .room-panel.small .room-body{margin-left:var(--space-3)}
  .room-panel.small .room-stat ha-icon{display:none}
  .room-panel.small .room-stat{font-size:18px}
  .room-panel.small .room-stat+.room-stat{font-size:var(--label)}
}
@container (max-width:920px){
  .room-devices{padding:var(--space-2)}
  .room-list .ac-top{gap:var(--space-1)}
  .room-panel.small .ac-top .ctrl-main i,.kitchen .ctrl-main i{display:none}
  .room-panel.small .ac-top .ctrl-main small{font-size:var(--caption)}
  .room-panel.small .ac-top{flex-wrap:wrap}
  .room-panel.small .ac-top .ctrl-main{flex-basis:100%;min-height:var(--hit)}
  .room-panel.small .ac-top .choice{max-width:none;flex:auto;justify-content:space-between}
  .room-panel.kitchen .room-devices{grid-template-columns:minmax(0,.85fr) minmax(0,1.3fr)}
  .room-panel .room-stat ha-icon{display:none}
}
@container (max-width:720px){
  .room-list{display:flex;flex-direction:column}
  .room-panel.kitchen{display:block}
  .room-panel.kitchen .room-devices{grid-template-columns:1fr}
  .room-panel .room{min-height:110px}
  .room-panel .room-body,.room-panel.small .room-body{margin:10px 0 8px 15px}
  .room-panel .art,.room-panel.small .art{width:42%;right:2%;max-width:145px}
  .room-panel .room-body b{font-size:var(--title)}
  .room-panel .room-stat,.room-panel.small .room-stat{font-size:21px}
  .room-panel .room-stat+.room-stat,.room-panel.small .room-stat+.room-stat{font-size:var(--body)}
  .room-panel.small .ac-top .ctrl-main,.room-panel .ac-top .ctrl-main{flex:1;min-height:56px}
  .room-panel.small .ac-top .choice{flex:none;max-width:34%}
  .room-panel.small .ac-top .ctrl-main i,.kitchen .ctrl-main i{display:grid}
  .kitchen .ctrl-main{flex-direction:row;align-items:center;justify-content:flex-start}
  .room-panel.small .controls{grid-template-columns:repeat(2,minmax(0,1fr))}
  .cold-modes{gap:var(--space-1)}
  .mode{flex-direction:column;gap:0;padding:var(--space-2)}
  .setpoint .choice{padding:0 5px;max-width:100%;gap:0;justify-content:center}
  .zones .setpoint{flex-direction:column;gap:2px;min-height:64px;font-size:var(--caption)}
  .setpoint .choice span{font-size:var(--caption)}
  .ac-top{gap:var(--space-1)}

}
dialog{font:inherit;color:var(--ink);background:var(--panel);border:1px solid var(--rule);border-radius:var(--radius-lg);box-shadow:var(--overlay);padding:0}
dialog::backdrop{background:#07091a78;backdrop-filter:blur(4px)}
.appearance{width:min(400px,calc(100% - 24px));padding:16px 20px 18px}
.appearance>small{display:block;margin:17px 0 8px}
.theme ha-icon{color:var(--accent)}
.samples{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-2)}
.samples.colors{grid-template-columns:repeat(4,minmax(0,1fr))}
.sample{display:flex;align-items:center;justify-content:center;gap:var(--space-2);border-radius:var(--radius-md);min-height:var(--hit);font-size:var(--label);color:var(--sub);background:var(--quiet);padding:6px 3px}
.colors .sample{flex-direction:column;padding:12px 0;font-size:var(--caption)}
.sample[aria-pressed=true]{color:var(--accent);background:color-mix(in srgb,var(--accent) 10%,var(--panel));box-shadow:inset 0 0 0 1.5px var(--accent)}
.sample i{width:22px;height:22px;border-radius:50%;background:var(--solid);display:grid;place-items:center}
.sample[aria-pressed=true] i:after{content:'';width:8px;height:4px;border-left:2px solid white;border-bottom:2px solid white;transform:translateY(-1px) rotate(-45deg)}
.foot{margin-top:var(--space-5)}
.done{background:var(--solid);color:white;padding:10px 20px;border-radius:var(--radius-sm);font-size:var(--label);font-weight:600}
.choice[aria-expanded=true],.choice:hover{background:color-mix(in srgb,var(--accent) 10%,var(--panel));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--accent) 40%,transparent)}
.choice[aria-expanded=true] ha-icon{transform:rotate(180deg)}
.picker-dialog{position:fixed;inset:auto;margin:0;padding:0;width:256px;overflow:hidden;border-radius:var(--curve);box-shadow:0 10px 42px #04091838,0 2px 7px #0409180d}
.picker-dialog[open]{display:flex;flex-direction:column}
.picker-dialog::backdrop{background:#05071626;backdrop-filter:none}
.picker-head{padding:10px 10px 6px 17px;flex:none}
.picker-head b{font-size:var(--body)}
.picker-head .dismiss{color:var(--sub)}
.picker-head .dismiss ha-icon{--mdc-icon-size:18px}
.picker-hint{padding:0 17px 11px;font-size:var(--caption);flex:none}
.picker-list{position:relative;overflow-y:auto;padding:var(--space-2);overscroll-behavior:contain;border-top:1px solid var(--rule);scrollbar-width:thin}
.pick{display:flex;align-items:center;gap:var(--space-3);font-size:var(--label);min-height:var(--hit);padding:8px 12px;border-radius:var(--radius-sm);width:100%}
.pick+.pick{margin-top:2px}
.pick[aria-pressed=true]{background:color-mix(in srgb,var(--accent) 12%,var(--panel));color:var(--accent);font-weight:620}
.pick .tick{color:var(--accent);margin-left:auto;--mdc-icon-size:19px}
.mode-icon{color:var(--symbol);--mdc-icon-size:19px}
.pick[data-mode=cool] .mode-icon{color:var(--skyblue)}
.pick[data-mode=heat] .mode-icon{color:var(--gold)}
.pick[data-mode=dry] .mode-icon{color:var(--lavender)}
.pick:focus-visible{outline-offset:-3px}
@media(hover:hover){.pick:hover,.dismiss:hover{background:color-mix(in srgb,var(--accent) 8%,var(--quiet))}}
@media(max-width:650px){
  .picker-dialog{inset:auto 0 0;width:100%;max-width:100%;max-height:72dvh;border-radius:var(--radius-lg) 23px 0 0;padding-bottom:env(safe-area-inset-bottom)}
  .picker-dialog::backdrop{background:#07091a78}
  .picker-head{padding:12px 16px 9px 21px}

  .picker-head b{font-size:var(--title)}
  .picker-hint{padding-left:21px;font-size:var(--caption)}
  .picker-list{padding:8px 10px 14px}
  .pick{font-size:16px;min-height:50px;gap:var(--space-4)}
  .pick .mode-icon{--mdc-icon-size:22px}
}
/* 共用状态和对话框 */
button,.ctrl,.mode,.room,.quick{ -webkit-tap-highlight-color:transparent }
:where(button):focus-visible{position:relative;z-index:1}
.toggle[aria-busy=true] i:after{animation:pulse 900ms ease-in-out infinite alternate}
@keyframes pulse{to{opacity:.3}}
button[aria-busy=true]{cursor:progress}
.confirm-device{width:min(396px,calc(100% - 32px))}
.confirm-device>div{padding:var(--space-6)}
.confirm-device p{margin:var(--space-3) 0 var(--space-5);font-size:var(--body);color:var(--sub);line-height:1.65}
.confirm-device form{display:flex;gap:var(--space-3);margin:0}
.confirm-device button{flex:1;min-height:var(--hit);padding:0 var(--space-3);border-radius:var(--radius-md);text-align:center;background:var(--quiet);font-weight:600}
.confirm-device button[value=accept]{background:#ae303e;color:white}
.device-warning{background:var(--panel);color:var(--warning);border-radius:var(--radius-md);margin-bottom:var(--gutter);padding-inline:var(--inset)}
.device-warning summary{padding-block:var(--space-3);cursor:pointer;min-height:var(--hit)}
.device-warning p{margin:0;padding:0 0 var(--space-3);font-size:var(--label);overflow-wrap:anywhere}
.unknown .bar{visibility:hidden}
.battery-row .row{flex-wrap:wrap}
.battery-row b,.intro>div{display:flex;align-items:center;gap:var(--space-2)}
.battery-row b ha-icon{color:var(--symbol);--mdc-icon-size:20px}
.battery-row strong{font-size:var(--title);margin-left:auto}
.battery-row .bar{margin:var(--space-4) 0 0}
.battery-row.low b ha-icon{color:var(--warning)}
.intro b,.intro ha-icon{color:var(--ink);font-size:var(--title)}
.intro ha-icon{color:var(--accent)}
.lighting{display:grid;gap:var(--space-3);grid-template-columns:repeat(auto-fit,minmax(min(224px,100%),1fr))}
.linked{margin-top:var(--gutter)}
.linked .controls{grid-template-columns:repeat(auto-fit,minmax(min(275px,100%),1fr))}
.lighting .ctrl-main,.linked .ctrl-main{flex-wrap:nowrap}
.lighting .ctrl,.linked .ctrl{min-height:76px}
.lighting .ctrl-main{padding:var(--space-1)}
.reading{padding:var(--inset)}
.reading>b{display:block;margin-bottom:var(--space-2)}
.environment-value{display:flex;align-items:center;gap:var(--space-2);width:100%;min-height:var(--hit);border-radius:var(--radius-sm);font-size:var(--reading);font-weight:620}
.environment-value+.environment-value{font-size:var(--body);color:var(--sub);font-weight:500}
.environment-value ha-icon{color:var(--symbol);--mdc-icon-size:18px}
.environment-value+.environment-value ha-icon{color:var(--skyblue)}
@media(hover:hover){
  .zone-temp:hover,.room-stat:hover,.environment-value:hover,.voice:hover,.mode button:first-child:hover{color:var(--accent)}
  .toggle:not(:disabled):hover i{box-shadow:0 0 0 4px color-mix(in srgb,var(--accent) 12%,transparent)}
}
@container(max-width:720px){
  .batteries,.lighting{grid-template-columns:1fr}
  .battery-row .bar{margin-top:var(--space-3)}
  .room-stat,.primary,.details,.link,.weather,.done,.sample{min-height:var(--hit)}
  .details,.link,.room-stat{min-width:44px;justify-content:center}
  .fresh{margin-right:0;font-size:var(--caption)}
  .intro{padding:var(--space-4);gap:var(--space-2)}

  .room-grid .room-body strong{font-size:18px}
  .room-grid .art{width:43%}
  .ac-adjust{gap:var(--space-1)}
  .ac-fan{gap:4px}
  .intro small{font-size:var(--caption)}
  .controls .ctrl-main{flex-wrap:nowrap}
  .split:not(.camera) .controls{grid-template-columns:1fr}
  .split:not(.camera) .controls>.ctrl{grid-column:auto}
  .choice{padding:0 8px}
  .notice{bottom:calc(94px + env(safe-area-inset-bottom,0px));font-size:var(--label)}
}
@container(max-width:359px){
  .room-grid .room-body strong{font-size:16px}
  .room-grid .art{width:39%}
  .fresh{max-width:72px}
  .environment-value{gap:4px;font-size:19px}
  .reading{padding:var(--space-3)}
  .ac-top .ctrl-main>i,.ac-fan>ha-icon{display:none}
}
/* 显示器独立于照明统计。熄屏与唤醒均不改变主机电源状态。 */
.display-panel{display:flex;align-items:center;gap:var(--space-4);margin-top:var(--space-4);padding:var(--space-3) var(--inset);
  background:linear-gradient(110deg,color-mix(in srgb,var(--accent) 9%,var(--panel)),var(--panel) 60%)}
.display-info{display:flex;align-items:center;gap:var(--space-4);flex:1;min-height:var(--hit);border-radius:var(--radius-md)}
.display-art{width:116px;flex:none;color:var(--symbol)}
.display-art svg{display:block;width:100%}
.display-art .glass{fill:#23293a}
.display-art .wallpaper{opacity:0;transition:opacity var(--normal)}
.display-panel[data-state=on] .glass{fill:#bbceff}
.display-panel[data-state=on] .wallpaper{opacity:1}
.display-copy{min-width:0;overflow-wrap:anywhere}
.display-copy b{font-size:var(--title)}
.display-readout{display:block;margin-top:2px}
.display-action{flex:none;display:flex;gap:var(--space-2);align-items:center;justify-content:center;
  min-height:var(--hit);min-width:108px;padding:0 var(--space-4);border-radius:var(--radius-md);
  background:var(--solid);color:white;font-size:var(--label);font-weight:650}
.display-action:disabled{opacity:1;background:var(--quiet);color:var(--sub)}
.display-action ha-icon{--mdc-icon-size:19px}
@media(hover:hover){
  .display-info:hover b{color:var(--accent)}
  .display-action:not(:disabled):hover{box-shadow:0 0 0 4px color-mix(in srgb,var(--accent) 15%,transparent)}
}
@container(max-width:720px){
  .display-panel{margin-top:var(--space-2);padding:var(--space-3);gap:var(--space-2)}
  .display-hint{display:none}
  .display-info{gap:var(--space-2)}
  .display-art{width:clamp(60px,19cqw,96px)}
  .display-action{padding:0 var(--space-3);gap:var(--space-1);min-width:80px}
  .display-copy b{font-size:var(--body)}
  .display-readout{font-size:var(--caption)}
}
@container(max-width:369px){
  .display-panel{padding:var(--space-2)}
  .display-action{min-width:64px;padding:0 var(--space-2)}
  .display-action ha-icon{display:none}
}
/* 自动化是独立侧栏面板，保留家庭面板原有的七项导航。 */
.rule-page .wrap{max-width:1120px}
.rule-page [hidden]{display:none}
.rule-page .tools :is(.rule-add,.rule-manage),.rule-action,.rule-filter,.rule-search,.rule-name,.rule-name i{
  display:flex;align-items:center;gap:var(--space-2);min-height:var(--hit);justify-content:center;border-radius:var(--radius-sm)}
.rule-page .tools :is(.rule-add,.rule-manage){padding:0 var(--space-4);font-size:var(--label);font-weight:600;background:var(--panel)}
.rule-page .tools .rule-add{color:white;background:var(--solid)}
.rule-page .tools ha-icon{--mdc-icon-size:19px}
.rule-tools{display:flex;justify-content:space-between;align-items:center;gap:var(--space-4);margin-bottom:var(--space-6)}
.rule-filters,.rule-search{background:var(--panel);border-radius:var(--radius-md);border:1px solid var(--rule)}
.rule-filters{display:flex;padding:var(--space-1);gap:var(--space-1)}
.rule-filter{font-size:var(--label);padding:0 var(--space-4);color:var(--sub)}
.rule-filter b{font-size:var(--caption)}
.rule-filter[aria-pressed=true]{font-weight:700;background:color-mix(in srgb,var(--accent) 13%,var(--panel));color:var(--accent)}
.rule-search{padding:0 var(--space-3);color:var(--sub);width:min(32%,320px);min-height:calc(var(--hit) + 8px)}
.rule-search:focus-within{outline:2px solid var(--accent);outline-offset:2px}
.rule-search input{background:none;color:var(--ink);border:0;font:inherit;outline:none;min-height:var(--hit);width:100%;min-width:0}
.rule-search input::placeholder{color:var(--sub)}
.rule-group{--tone:var(--gold);margin-bottom:var(--space-5)}
.rule-group[data-tone="1"]{--tone:var(--lavender)}
.rule-group[data-tone="2"]{--tone:var(--skyblue)}
.rule-group h2{font-size:var(--title);margin:0 4px var(--space-2);display:flex;align-items:center;gap:var(--space-2)}
.rule-group h2 small{font-size:var(--label);font-weight:550}
.rule-group .panel{padding:0 var(--space-4)}
.rule-item{display:grid;align-items:center;column-gap:var(--space-4);grid-template-columns:minmax(0,1fr) minmax(165px,21%) 70px 70px var(--hit);min-height:78px}
.rule-item:has(~.rule-item:not([hidden])){border-bottom:1px solid var(--rule)}
.rule-name{text-align:left;justify-content:start;gap:var(--space-3);padding:var(--space-3) 2px;overflow-wrap:anywhere;align-self:stretch}
.rule-name i{background:color-mix(in srgb,var(--tone) 12%,var(--panel));color:var(--tone);width:40px;min-height:40px;flex:none;border-radius:var(--radius-md)}
.rule-name b{display:block;line-height:1.4}
.rule-name small{display:block;margin-top:3px}
.rule-name small:has(>span:empty),.ctrl small:has(>span:empty){display:none}
.rule-state{color:var(--accent)}
.rule-item[data-state=off] :is(.rule-state,i){color:var(--sub)}
.rule-item[data-state=unavailable] :is(.rule-state,i){color:var(--warning)}
.rule-time{display:grid;gap:2px;color:var(--ink);font-size:var(--label)}
.rule-action{color:var(--sub);min-width:var(--hit);font-size:var(--label);gap:6px;padding-inline:var(--space-2)}
.rule-action ha-icon{--mdc-icon-size:18px}
.rule-item .toggle{grid-column:-2}
.rule-item .toggle[aria-checked=true] i{background:var(--active)}
.rule-empty{display:grid;justify-items:center;gap:var(--space-3);padding-block:42px}
.rule-empty>ha-icon{--mdc-icon-size:32px;color:var(--symbol)}
@media(hover:hover){
  .rule-action:hover,.rule-filter:hover,.rule-page .tools .rule-manage:hover{background:var(--quiet);color:var(--accent)}
  .rule-name:hover b{color:var(--accent)}
}
@container(max-width:910px){
  .rule-item{column-gap:var(--space-2);grid-template-columns:minmax(0,1fr) minmax(165px,25%) repeat(3,var(--hit))}
  .rule-action span{display:none}
  .rule-filter{padding:0 var(--space-3)}
}
@container(max-width:720px){
  .rule-page .tools :is(.rule-add,.rule-manage){display:none}
  .rule-page .tools .theme{width:auto;padding-inline:var(--space-3)}
  .rule-page .theme span{display:block}
  .rule-tools{flex-direction:column-reverse;gap:var(--space-2);margin-bottom:var(--space-4)}
  .rule-search{width:100%;min-height:var(--hit)}
  .rule-search input{font-size:16px}
  .rule-filters{width:100%;gap:0}
  .rule-filter{flex:1;padding:0;gap:4px;font-size:var(--caption)}
  .rule-group{margin-bottom:var(--space-4)}
  .rule-group .panel{padding:0 var(--space-3)}
  .rule-item{grid-template-columns:minmax(0,1fr) repeat(3,auto);column-gap:0;row-gap:4px;padding:var(--space-2) 0}
  .rule-name{grid-column:1/-2;gap:var(--space-2);padding:0 2px}
  .rule-name b{font-size:var(--body)}
  .rule-name i{width:36px;min-height:36px}
  .rule-name small{margin-top:1px}
  .rule-time{grid-column:1/3;grid-row:2;display:flex;align-items:center;gap:4px;font-size:var(--caption);flex-wrap:wrap;color:var(--sub)}
  .rule-action{grid-row:2;min-height:var(--hit)}
  .rule-item .toggle{grid-row:1}
}
@container(max-width:365px){
  .rule-filter,.rule-filter b{font-size:var(--caption);gap:2px}
  .rule-group .panel{padding:0 var(--space-2)}
  .rule-time,.rule-time small{font-size:var(--caption)}
}
/* 容器管理 */
.ct-entry{gap:var(--space-2);border-radius:var(--radius-sm)}
.ct-entry strong{margin-left:auto}
.ct-entry .ct-enter{display:inline-flex;align-items:center;color:var(--accent);font-weight:600;font-size:var(--label)}
.ct-enter ha-icon{--mdc-icon-size:17px}
.ct-dialog{width:min(610px,calc(100% - 32px));max-height:min(92dvh,880px);overflow:hidden}
.ct-dialog[open]{display:flex;flex-direction:column}
.ct-dialog [hidden]{display:none!important}
.ct-top,.ct-summary,.ct-head,.ct-foot,.ct-bottom,.ct-bottom button,.ct-lock,.ct-state{
  display:flex;align-items:center;gap:var(--space-2)
}
.ct-top,.ct-foot,.ct-summary,.ct-feedback{padding-inline:var(--inset);flex:none}
.ct-top{padding-top:var(--space-3)}
.ct-top h2{font-size:var(--section);margin-right:auto}
.ct-top h2 ha-icon{--mdc-icon-size:26px}
.ct-top button{width:var(--hit);height:var(--hit);display:grid;place-items:center;border-radius:50%;color:var(--sub)}
.ct-refresh:hover{color:var(--accent);background:var(--quiet)}
.ct-summary,.ct-foot{justify-content:space-between}
.ct-summary{padding-block:var(--space-1) var(--space-3)}
.ct-summary b{color:var(--accent);font-size:var(--label)}
.ct-feedback{font-size:var(--label);color:var(--accent);padding-bottom:var(--space-3)}
.ct-feedback:empty{display:none}
.ct-feedback.failed{color:var(--danger)}
.ct-list{min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 var(--inset) var(--space-3)}
.ct-list article{background:var(--quiet);padding:var(--space-3) var(--space-4) var(--space-1);border-radius:var(--radius-md)}
.ct-list article+article{margin-top:var(--space-3)}
.ct-head b{font-size:var(--title);overflow-wrap:anywhere;min-width:0}
.ct-head i{display:grid;width:32px;height:32px;place-items:center;color:var(--symbol);font-style:normal;flex:none}
[data-glyph="home-assistant"] .ct-head i{color:var(--skyblue)}
[data-glyph="cube-outline"] .ct-head i{color:var(--lavender)}
[data-glyph="cctv"] .ct-head i{color:var(--gold)}
.ct-head i ha-icon{--mdc-icon-size:25px}
.ct-state{margin-left:auto;font-size:var(--caption);color:var(--warning);font-weight:600;white-space:nowrap}
.ct-state:before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor}
.ct-ok .ct-state{color:var(--skyblue)}
.ct-readings{display:grid;grid-template-columns:1fr 1.2fr 1.2fr;gap:var(--space-1);padding-block:var(--space-3)}
.ct-readings strong{display:block;font-size:var(--title);margin-top:2px}
.ct-bottom{border-top:1px solid var(--rule);gap:var(--space-1)}
.ct-bottom button,.ct-lock{min-height:var(--hit);gap:var(--space-1);font-size:var(--label);color:var(--sub)}
.ct-bottom button{font-weight:600;border-radius:var(--radius-sm);justify-content:center;padding-inline:var(--space-2)}
.ct-bottom ha-icon{--mdc-icon-size:17px}
.ct-bottom .ct-more{margin-right:auto;padding-left:0}
.ct-more[aria-expanded=true] ha-icon{transform:rotate(180deg)}
.ct-bottom [data-op]{color:var(--accent)}
.ct-bottom [data-op=stop]{color:var(--danger)}
.ct-bottom button:hover{background:var(--panel)}
.ct-list dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 12px;margin:0;padding:var(--space-2) 0 var(--space-3);font-size:var(--caption)}
.ct-list dt{color:var(--sub)}
.ct-list dd{margin:0;overflow-wrap:anywhere;text-align:right}
.ct-foot{border-top:1px solid var(--rule);padding-block:var(--space-1)}
.ct-foot .link{gap:var(--space-1)}
@container(max-width:720px){
  .machines .machine:not(.expanded) .metrics:has(.ct-entry){display:block}
  .machines .machine:not(.expanded) .metrics:has(.ct-entry)>:not(.ct-entry){display:none}
  .ct-entry{gap:var(--space-2)}
}
@media(max-width:650px){
  .ct-dialog{width:100%;max-width:100%;margin:0;inset:auto 0 0;max-height:94dvh;border-radius:var(--radius-lg) var(--radius-lg) 0 0;padding-bottom:env(safe-area-inset-bottom)}
  .ct-list article{padding-inline:var(--space-3)}
  .ct-list .ct-head b,.ct-readings strong{font-size:var(--body)}
  .ct-readings{grid-template-columns:.75fr 1fr 1.2fr}
}
@media(max-width:365px){
  .ct-dialog{--inset:12px}
  .ct-list article{padding-inline:var(--space-2)}
  .ct-head,.ct-state{gap:var(--space-1)}
  .ct-readings strong{font-size:var(--label)}
  .ct-lock,.ct-dialog small{font-size:var(--caption)}
}
/* 首页优先直接控制，手机底栏已包含页面导航。 */
.home-top .hero{min-height:150px}
.home-top .hero-copy{display:flex;align-items:center;gap:clamp(28px,6cqw,100px);padding-block:16px}
.home-top .greeting{font-size:clamp(23px,2.45cqw,34px);line-height:1.15}
.home-top .assistant{margin:0}
.home-primary{display:grid;gap:var(--gutter);grid-template-columns:repeat(2,minmax(0,1fr));margin-top:var(--gutter);align-items:start}
.home-stack{min-width:0;display:flex;flex-direction:column;gap:var(--gutter)}
.home-primary .display-panel{margin:0;gap:var(--space-2)}
.home-primary .display-hint{display:none}
.home-primary .display-art{width:76px}
.home-primary .display-action{min-width:76px;padding:0 var(--space-2)}
.home-primary .panel:not(.display-panel){padding-top:var(--space-2)}
.home-primary .title{min-height:var(--hit);margin-bottom:var(--space-1)}
.lit-count{margin-right:auto}
.ac-summary{color:var(--sub);font-size:var(--caption)}
.lights-off{gap:var(--space-1);padding:0 var(--space-2);border-radius:var(--radius-sm)}
.lights-off:disabled{color:var(--sub)}
.home-primary .controls{container-type:inline-size}
.home-primary .climate{grid-column:1/-1}
.home-primary .ctrl-main{flex-wrap:nowrap}
.home-primary .ac-top .ctrl-main{gap:6px}
.home-primary .ctrl-main small{font-size:var(--caption)}
.home-primary .lamp-switch{min-height:64px}
.home-primary .lamp-switch small{font-size:var(--caption)}
.home-primary .controls .direct-lamp{grid-column:auto}
.home-lamps .controls>.direct-lamp:last-child:nth-child(odd){grid-column:1/-1}
@container(max-width:900px){
  .home-primary .ac-top .ctrl-main>i{display:none}
}
@container(max-width:720px){
  .home-top .shortcuts{display:none}
  .home-top .hero{min-height:84px}
  .home-top .date{display:none}
  .home-top .hero-copy{width:100%;justify-content:space-between;gap:var(--space-2);padding:10px 16px 4px}
  .home-top .greeting{font-size:21px;margin:5px 0 0}
  .home-top .assistant{width:105px;flex:none}
  .home-top .hero-copy .welcome{min-width:0;overflow-wrap:anywhere}
  .home-top .assistant .native:empty{min-height:40px}
  .home-primary{grid-template-columns:1fr;gap:var(--space-2);margin-top:var(--space-2)}
  .home-stack{gap:var(--space-2)}
  .home-primary .display-panel{order:-1;padding-block:6px}
  .home-primary .display-art{width:56px}
  .home-primary .panel:not(.display-panel){padding:2px 10px 10px}
  .home-primary .title{margin:0 3px}
  .home-primary .lamp-switch{min-height:52px}
  .home-primary .ctrl-main{min-height:var(--hit)}
  .home-primary .ac-top .ctrl-main{padding:4px}
  .home-primary .controls{gap:6px}
  .home-primary .ac-top{gap:4px}
  .home-primary .ctrl.climate{padding-block:var(--space-1)}
  .home-primary .ac-top .ctrl-main>i{display:grid}
}
.ctrl.direct-lamp{display:flex;gap:0;padding:0;align-items:stretch;min-height:0}
.lamp-switch,.lamp-more{display:flex;align-items:center;min-height:var(--hit);border-radius:var(--radius-md)}
.lamp-switch{flex:1;gap:var(--space-2);padding:6px 2px 6px 10px;min-height:60px}
.lamp-switch span{overflow-wrap:anywhere;line-height:1.25;min-width:0}
.lamp-switch b{display:block;font-size:var(--body)}
.lamp-switch small{font-size:var(--caption)}
.lamp-switch[aria-busy=true] i{animation:pulse .75s ease-in-out infinite alternate}
.lamp-more{position:relative;flex:none;justify-content:center;width:var(--hit);color:var(--sub)}
.lamp-more:before{content:"";position:absolute;left:0;height:22px;border-left:1px solid var(--rule)}
.lamp-more ha-icon{--mdc-icon-size:19px}
@media(hover:hover){
  .lamp-switch:not(:disabled):hover,.lamp-more:hover,.lights-off:not(:disabled):hover,.room-tabs button:hover{background:color-mix(in srgb,var(--accent) 9%,transparent)}
}
@container(max-width:355px){
  .controls .lamp-switch{padding-left:7px;gap:5px}
  .controls .lamp-switch i{width:25px;height:28px}
  .controls .lamp-switch b{font-size:var(--caption)}
  .controls .lamp-more{width:44px}
}
@container(max-width:306px){
  .controls .lamp-switch{padding-left:4px;gap:3px}
  .controls .lamp-switch i{width:20px;height:22px;background:none;box-shadow:none}
  .controls .lamp-switch i ha-icon{--mdc-icon-size:16px}
  .controls .lamp-switch[aria-checked=true] i{color:var(--gold)}
  .home-primary .ac-top .ctrl-main>i{display:none}
  .controls .lamp-switch[aria-checked=true]{color:var(--gold)}
}
.room-tabs{display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-1);margin-bottom:var(--gutter)}
.room-tabs button{display:grid;place-items:center;min-height:var(--hit);min-width:44px;padding:0 var(--space-4);
  font-weight:600;font-size:var(--label);color:var(--sub);background:var(--panel);border-radius:var(--radius-md)}
.room-tabs button[aria-pressed=true]{background:var(--solid);color:#fff}
.room-list .room-panel[hidden],.ac-fan[hidden],.ac-tools:not(:has(> :not([hidden]))){display:none}
.room-list.one-room{grid-template-columns:minmax(0,1fr)}
.room-list.one-room .room-panel{grid-column:1/-1}
@container(min-width:721px){
  .one-room .room-panel{display:grid;grid-template-columns:minmax(240px,1fr) minmax(350px,1.45fr)}
  .one-room .room-panel .room{min-height:200px;align-items:flex-start}
  .one-room .room-panel .art{width:50%;max-width:240px}
  .one-room .room-devices{align-content:center}
  .one-room .room-panel.kitchen .room-devices{grid-template-columns:1fr;grid-template-rows:auto auto}
  .one-room .kitchen .ctrl-main{flex-direction:row}
}
@container(max-width:720px){
  .room-tabs{position:sticky;top:-12px;z-index:2;background:var(--paper);padding:6px 0;margin:-6px 0 6px;gap:3px}
  .room-tabs button{flex:1 0 auto;padding:0 3px;font-size:var(--caption);border-radius:var(--radius-sm)}
  .room-list .room-panel{scroll-margin-top:70px}
}
@container(max-width:365px){
  .room-tabs button{flex-basis:22%}
}
.ac-setpoint{padding:0 8px;justify-content:center;font-size:var(--body);font-weight:650}
.temperatures{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--space-1)}
.temperatures .pick{padding:0;justify-content:center;margin:0;gap:2px;font-variant-numeric:tabular-nums}
.temperatures .pick[aria-pressed=true]{background:var(--solid);color:white}
.temperatures .tick{display:none}
@media(min-width:651px){.picker-dialog:has(.temperatures){width:310px}}
.kitchen-top{margin-bottom:var(--gutter);align-items:start}
.kitchen-top .fridge{margin-bottom:0}
@container(min-width:721px) and (max-width:1020px){
  .kitchen-top .cold-modes .mode,.kitchen-top .setpoint{flex-direction:column;gap:0}
  .kitchen-top .mode{padding-inline:2px}
}
/* 流量按自然周期切换，表格保留未覆盖时段。 */
.usage,.equipment,.equipment+.split{margin-top:var(--gutter)}
.usage .title{flex-wrap:wrap;margin-bottom:var(--space-3)}
.periods{display:flex;background:var(--quiet);padding:3px;border-radius:var(--radius-md)}
.periods button{flex:1;text-align:center;font-size:var(--label);min-height:var(--hit);min-width:68px;border-radius:var(--radius-sm);color:var(--sub)}
.periods button[aria-pressed=true]{color:var(--accent);background:var(--panel);box-shadow:var(--shadow);font-weight:680}
.flow-grid,.flow-pair,.feed-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-3)}
.flow-group,.feed-tile{padding:var(--space-4);border-radius:var(--radius-md);background:var(--quiet)}
.flow-group.proxy,.band:nth-child(2),.pc-feed .feed-tile+button{--tone:var(--lavender)}
.flow-group strong{color:var(--tone);font-size:var(--reading)}
.flow-pair{margin-top:var(--space-2);gap:0}
.flow-direction{display:flex;align-items:center;gap:var(--space-2);min-height:var(--hit);padding-inline:var(--space-2)}
.flow-direction:first-child{padding-left:0}
.flow-direction+button{border-left:1px solid var(--rule);padding-left:var(--space-4)}
.flow-direction b{font-size:var(--title)}
.flow-note:not(:empty){display:block;margin-top:var(--space-2)}
.flow-bottom{margin-top:var(--space-2)}
.usage{padding-bottom:var(--space-2)}
.flow-bottom small{display:block;margin-bottom:var(--space-3)}
.usage .flow-bottom summary{justify-content:space-between;color:var(--sub);font-weight:550}
:is(.usage,.feed) summary{display:flex;gap:4px;align-items:center;justify-content:flex-end;color:var(--accent);font-size:var(--label);min-height:var(--hit);cursor:pointer}
:is(.usage,.feed) summary::-webkit-details-marker{display:none}
:is(.usage,.feed) summary ha-icon{--mdc-icon-size:18px}
:is(.usage,.feed) details[open] summary ha-icon{transform:rotate(180deg)}
.usage table{border-spacing:0;width:100%;font-size:var(--label);text-align:right}
.usage th{font-weight:520;color:var(--sub)}
.usage th:first-child{text-align:left}
.usage td,.usage th{padding:var(--space-2);border-top:1px solid var(--rule)}
.usage td:nth-child(2){background:linear-gradient(90deg,color-mix(in srgb,var(--skyblue) 12%,transparent) var(--size),transparent var(--size))}
.usage td:last-child{color:var(--lavender)}
.equipment{align-items:start}
.feed{--tone:var(--skyblue)}
.feed-status{color:var(--tone)}
.feed-status.problem{color:var(--warning)}
.feed-tile{display:block;width:100%;padding:var(--space-3) var(--space-4)}
.feed-tile strong{display:block;font-size:var(--reading);margin-block:2px}
.feed-tile .bar{margin:var(--space-3) 0 0}
.feed-row{width:100%;min-height:var(--hit);flex-wrap:wrap;gap:var(--space-1);font-size:var(--label);color:var(--sub)}
.feed-row b{color:var(--ink);text-align:right;overflow-wrap:anywhere}
.feed-grid{margin-bottom:var(--space-2)}
.band .feed-row{padding-inline:var(--space-2)}
.feed details{border-top:1px solid var(--rule);margin-top:var(--space-2)}
.feed summary{justify-content:space-between}
.feed .display-panel{margin-top:var(--space-2);gap:var(--space-2);padding:var(--space-4) var(--space-2);border-radius:var(--radius-md);box-shadow:none}
.feed .display-hint{display:none}
.feed .display-art{width:clamp(50px,8cqw,100px)}
.feed .display-info{gap:var(--space-2)}
@media(hover:hover){
  .periods button:hover,.flow-direction:hover b,.feed-row:is(button):hover b,.feed-tile:hover strong{color:var(--tone,var(--accent))}
}
@container(max-width:1050px){
  .flow-direction{display:block}
  .flow-direction b{display:block;font-size:var(--body)}
  .flow-direction+button{padding-left:var(--space-2)}
  .feed .display-action{min-width:64px;padding-inline:var(--space-2)}
  .feed .display-art{width:54px}

}
@container(max-width:820px){
  .equipment{grid-template-columns:1fr}
  .flow-grid{grid-template-columns:1fr;gap:var(--space-2)}
  .flow-group,.feed-tile{padding:var(--space-3)}
  .flow-pair{margin-top:var(--space-1)}
  .feed-grid{gap:var(--space-2)}
  .usage td,.usage th{padding:var(--space-2) 2px;font-size:var(--caption)}
}
@container(max-width:425px){
  .periods{width:100%}
  .feed-grid small,.band .feed-row,.band .feed-row b{font-size:var(--caption)}
  .band .feed-row{padding:0 2px}
  .flow-group strong{font-size:var(--section)}
  .feed-tile{padding:var(--space-2)}
  .flow-direction b{font-size:var(--label)}
  .feed .display-art{display:none}
}
/* Hermes 管理沿用运维页状态色与对话框，不把任务正文放在主卡片。 */
.hm-panel{margin-bottom:var(--gutter);padding-block:var(--inset) var(--space-2)}
.hm-head,.hm-state,.hm-shortcuts,.hm-refresh,.hm-tasks,.hm-add,.hm-primary,.hm-actions,.hm-health,.hm-info summary,.hm-next{
  display:flex;align-items:center;gap:var(--space-2)
}
.hm-head{gap:var(--space-5)}
.hm-head h2{margin-right:auto;font-size:var(--section);gap:var(--space-3)}
.hm-head h2 ha-icon{color:var(--accent);--mdc-icon-size:26px}
.hm-state,.hm-health,.hm-feedback,.hm-body,.hm-info p{font-size:var(--label)}
.hm-state,.hm-add,.hm-tasks,.hm-info summary,.hm-feedback,.hm-body article .row small,.hm-next{color:var(--accent)}
.hm-state{font-weight:500;letter-spacing:0}
.hm-state:before{content:'';width:8px;height:8px;background:currentColor;border-radius:50%}
.hm-panel .problem,.hm-dialog .problem{color:var(--warning)}
.hm-health{flex-wrap:wrap;gap:var(--space-2) var(--space-4);color:var(--sub);overflow-wrap:anywhere}
.hm-panel button,.hm-primary,.hm-cancel,.hm-info summary,.hm-actions button,.hm-choices button{
  font-size:var(--label);min-height:var(--hit);border-radius:var(--radius-sm)
}
.hm-refresh,.hm-add{width:var(--hit);justify-content:center;flex:none}
.hm-refresh{color:var(--sub)}
.hm-add{background:var(--solid);color:white}
.hm-tasks{padding-inline:var(--space-3);font-weight:600}
.hm-grid{display:grid;grid-template-columns:1.15fr 1fr .85fr;margin-block:var(--space-6)}
.hm-grid>div{min-width:0;padding-inline:clamp(12px,3cqw,52px)}
.hm-grid>div:first-child{padding-left:0}
.hm-grid>div:last-child{padding-right:0}
.hm-grid>div+div{border-left:1px solid var(--rule)}
.hm-grid span{display:block;font-size:var(--body);color:var(--sub)}
.hm-grid strong{display:block;font-size:clamp(28px,2.8cqw,40px);line-height:1.24;margin-top:var(--space-2);letter-spacing:-.035em;overflow-wrap:anywhere}
.hm-grid>div:first-child strong{color:var(--accent)}
.hm-info{border-top:1px solid var(--rule);padding-top:var(--space-1)}
.hm-info summary{cursor:pointer;justify-content:space-between;color:var(--sub);font-weight:550}
.hm-info summary::-webkit-details-marker{display:none}
.hm-info summary ha-icon{--mdc-icon-size:20px}
.hm-info[open] ha-icon[icon="mdi:chevron-down"]{transform:rotate(180deg)}
.hm-info[open]{padding-bottom:var(--space-3)}
.hm-next{justify-content:space-between;width:100%}
.hm-info p{margin:var(--space-2) 0 0;color:var(--sub)}
.hm-breakdown>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:var(--space-2);padding-block:var(--space-3);border-top:1px solid var(--rule);overflow-wrap:anywhere}
.hm-breakdown small{grid-column:1/-1;line-height:1.65}
.hm-breakdown strong{font-size:var(--body)}
.hm-primary{flex:none}
.hm-dialog{width:min(590px,calc(100% - 24px))}
.hm-feedback{padding:var(--space-2) var(--inset) 0}
.hm-feedback:empty{display:none}
.hm-body{overflow:auto;overscroll-behavior:contain;min-height:0;scrollbar-width:thin;padding:var(--space-3) var(--inset)}
.hm-body article+article{margin-top:var(--space-3)}
.hm-body article{overflow-wrap:anywhere}
.hm-body article .row small{flex:none}
.hm-body p{margin:var(--space-2) 0}
.hm-actions{margin-top:var(--space-2);gap:var(--space-1);flex-wrap:wrap}
.hm-actions button,.hm-cancel{flex:1;text-align:center;padding-inline:var(--space-2);background:var(--panel);color:var(--accent)}
.hm-actions [data-action=delete]{color:var(--danger)}
.hm-dialog .ct-foot{padding-block:var(--space-3)}
.hm-primary{background:var(--solid);padding-inline:var(--space-4);color:white;justify-content:center}
.hm-form{display:grid;gap:var(--space-2);grid-template-columns:minmax(0,1fr)}
.hm-form fieldset,.hm-form legend{margin:0;padding:0;border:none;min-width:0}
.hm-form input,.hm-form textarea{display:block;width:100%;min-height:var(--hit);min-width:0;margin-top:var(--space-1);padding:var(--space-2) var(--space-3);border:1px solid var(--rule);border-radius:var(--radius-sm);background:var(--quiet);color:var(--ink);font:inherit;font-size:16px;resize:vertical}
.hm-choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(68px,1fr));gap:var(--space-1);margin-top:var(--space-1)}
.hm-week{grid-template-columns:repeat(7,1fr)}
.hm-choices button{text-align:center;background:var(--quiet)}
.hm-choices button[aria-pressed=true]{background:var(--solid);color:white;font-weight:650}
.hm-when{display:grid;gap:var(--space-2);grid-template-columns:minmax(0,1fr)}
.hm-save{display:flex;gap:var(--space-2);position:sticky;bottom:-1px;background:var(--panel);padding-top:var(--space-2)}
.hm-save button{flex:1}
.hm-cancel{background:var(--quiet)}
@media(hover:hover){
  .hm-refresh:hover,.hm-actions button:hover,.hm-next:hover{background:color-mix(in srgb,var(--accent) 9%,var(--panel))}
}
@container(max-width:820px){
  .hm-head{flex-wrap:wrap;gap:var(--space-3) var(--space-1)}
  .hm-head .periods{order:3;width:100%}
  .hm-head .periods button{min-width:0}
  .hm-head h2{gap:var(--space-2)}
  .hm-grid{margin-block:var(--space-5)}
  .hm-grid strong{font-size:clamp(22px,4.6cqw,30px)}
  .hm-grid span{font-size:var(--label)}
  .hm-grid>div{padding-inline:var(--space-3)}
}
@container(max-width:570px){
  .hm-tasks ha-icon{display:none}
  .hm-tasks{padding-inline:var(--space-1)}
  .hm-shortcuts{gap:var(--space-1)}
  .hm-head h2{font-size:var(--title)}
  .hm-grid{grid-template-columns:minmax(0,1fr) minmax(0,1fr);row-gap:var(--space-4)}
  .hm-grid>div:first-child{grid-column:1/-1}
  .hm-grid>div:first-child strong{font-size:34px}
  .hm-grid>div:nth-child(2){border:none;padding-left:0}
  .hm-grid>div:last-child{padding-left:var(--space-4)}
  .hm-grid strong{margin-top:var(--space-1);font-size:24px}
  .hm-breakdown>div{grid-template-columns:1fr}
}
@container(max-width:360px){
  .hm-head h2 ha-icon{display:none}
  .hm-state{gap:var(--space-1)}
}
@media(max-width:650px){
  .hm-dialog{width:100%}
  .hm-choices:not(.hm-week){grid-template-columns:repeat(3,minmax(0,1fr))}
  .hm-choices:has([data-target]):not(:has([data-target=original])){grid-template-columns:1fr 1fr}
  .hm-week{grid-template-columns:repeat(4,1fr)}
  .hm-actions button{padding-inline:var(--space-1)}
}
@media (forced-colors:active){
  .toggle i,.choice,.sample,.mode,.pick[aria-pressed=true]{border:1px solid ButtonText}
  .toggle i:after{background:ButtonText}
  .toggle[aria-checked=true] i:after{background:Highlight}
  button:focus-visible{outline:2px solid Highlight}
}

/* Codex 独立页与运维入口 */
.cx-link,.cx-filter,.cx-badge,.cx-heading,.cx-heading h2,.cx-root summary,.cx-date,.cx-footer,
.cx-model>div,.cx-quota>div,.cx-context>div{display:flex;align-items:center;gap:8px}
.cx-link{min-height:var(--hit);padding:0 14px;border-radius:var(--radius-md);background:var(--panel);color:var(--accent);font-weight:600}
.cx-link ha-icon,.cx-filter ha-icon{--mdc-icon-size:19px}
.codex-page .wrap{max-width:1240px}
.cx-root,.cx-head-grid,.cx-columns,.cx-side,.cx-counters,.cx-kpis,.cx-detail-grid,.cx-quotas,.cx-value{display:grid;gap:var(--gutter);min-width:0}
.cx-head-grid{grid-template-columns:1fr 1fr}
.cx-columns{grid-template-columns:minmax(0,1.13fr) minmax(0,1fr);align-items:start}
.cx-root .panel{min-width:0;margin:0}
.cx-heading,.cx-date,.cx-footer,.cx-model>div,.cx-context>div{justify-content:space-between}
.cx-heading{min-height:28px;flex-wrap:wrap}
.cx-heading h2,.cx-heading h2 ha-icon{color:var(--ink)}
.cx-heading h2 ha-icon{color:var(--accent);--mdc-icon-size:22px}
.cx-badge{font-size:var(--caption);color:var(--accent);font-weight:580}
.cx-badge:before{content:'';display:block;width:8px;height:8px;border-radius:50%;background:currentColor;box-shadow:0 0 0 4px color-mix(in srgb,currentColor 12%,transparent)}
.cx-root .warn,.cx-root .warn strong{color:var(--warning)}
.cx-root .primary strong,.cx-root .live{color:var(--accent)}
.cx-root .cost strong{color:var(--lavender)}
.cx-counters,.cx-quotas{margin-top:var(--space-4)}
.cx-counters,.cx-detail-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
.cx-counters .cx-value+.cx-value{border-left:1px solid var(--rule);padding-left:var(--gutter)}
.cx-value{align-content:start;gap:4px;color:var(--sub);font-size:var(--label)}
.cx-value strong,.cx-quota strong{font-size:var(--reading);line-height:1.24;letter-spacing:-.02em;color:var(--ink);overflow-wrap:anywhere}
.cx-counters strong{font-size:clamp(30px,3cqw,40px)}
.cx-auto{width:100%;grid-template-columns:minmax(0,1fr) auto;gap:var(--space-2);justify-items:start;margin-top:var(--gutter);border-top:1px solid var(--rule);padding-top:var(--space-3)}
.cx-auto span{display:grid;gap:2px}
.cx-auto[aria-checked=true] i{background:var(--active)}
.cx-auto:disabled{opacity:1}
.cx-auto:disabled i{opacity:.55}
.cx-empty .cx-auto{max-width:480px;justify-self:center}
.cx-quotas{grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}
.cx-quota>div:first-child{flex-wrap:wrap;font-size:var(--label);gap:5px}
.cx-quota strong{margin-left:auto}
.cx-bar{height:7px;border-radius:8px;background:var(--quiet);overflow:hidden;margin:10px 0 6px}
.cx-bar i{height:100%;border-radius:inherit;background:var(--accent);display:block}
.cx-quota.warn i{background:var(--warning)}
.cx-kpis{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:16px}
.cx-kpis .cx-value{background:var(--quiet);padding:16px;border-radius:var(--radius-md)}
.cx-tabs{display:flex;min-width:0;border-radius:var(--radius-md);background:var(--quiet);padding:4px}
.cx-tabs button,.cx-filter{min-height:var(--hit);padding:0 18px;text-align:center;font-size:var(--label);font-weight:550;color:var(--sub);border-radius:var(--radius-sm)}
.cx-tabs button[aria-pressed=true],.cx-filter[aria-pressed=true]{background:var(--panel);color:var(--accent);box-shadow:var(--shadow)}
.cx-root summary{min-height:var(--hit);cursor:pointer;list-style:none;color:var(--accent);font-size:var(--label)}
.cx-root summary::-webkit-details-marker{display:none}
.cx-root summary>ha-icon:last-child{--mdc-icon-size:19px}
.cx-root details[open]>summary>ha-icon:last-child{transform:rotate(180deg)}
.cx-root summary:focus-visible{outline:2px solid var(--accent);outline-offset:-2px;border-radius:10px}
.cx-root .cx-usage{padding-bottom:8px}
.cx-usage details{margin-top:4px}
.cx-detail-grid{margin:8px 0 16px}
.cx-detail-grid strong{font-size:var(--title)}
.cx-note,.cx-footer{font-size:var(--caption);color:var(--sub);line-height:1.6}
.cx-note{margin:10px 0}
.cx-filter{padding-inline:10px;gap:4px}
.cx-filter[aria-pressed=true]{background:var(--quiet)}
.cx-root .cx-channels{padding-bottom:8px}
.cx-channel-head,.cx-channel>summary{display:grid;grid-template-columns:minmax(0,1.2fr) repeat(4,minmax(0,1fr)) 20px;gap:12px;align-items:center}
.cx-channel-head{margin:16px 0 10px;color:var(--sub);font-size:var(--label)}
.cx-channel,.cx-session{border-top:1px solid var(--rule)}
.cx-channel>summary{padding:16px 0;overflow-wrap:anywhere}
.cx-channel>summary b{font-size:var(--body);color:var(--ink)}
.cx-indicator strong{font-size:var(--title);color:var(--ink)}
.cx-indicator>small{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.cx-channel-body{padding:14px;background:var(--quiet);border-radius:var(--radius-md);margin-bottom:12px}
.cx-channel-body .cx-detail-grid{grid-template-columns:repeat(4,minmax(0,1fr));margin-top:0;overflow-wrap:anywhere}
.cx-reply{display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;margin-top:14px;padding-top:12px;border-top:1px solid var(--rule);font-weight:600}
.cx-reply small{font-weight:400}
.cx-sessions .cx-heading{margin-bottom:8px}
.cx-session>summary{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;gap:12px;padding:14px 0;color:var(--sub)}
.cx-symbol{display:grid;place-items:center;border-radius:12px;width:40px;height:40px;background:var(--quiet);--mdc-icon-size:22px}
.cx-label,.cx-end{display:grid;gap:4px}
.cx-label b{color:var(--ink)}
.cx-label>*{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cx-session[open] .cx-label>*{white-space:normal;overflow-wrap:anywhere}
.cx-end{justify-items:end;font-weight:580}
.cx-end.error{color:var(--danger)}
.cx-session-info{font-size:var(--label);background:var(--quiet);border-radius:var(--radius-md);padding:14px;margin-bottom:12px;overflow-wrap:anywhere}
.cx-speed strong small{white-space:nowrap;letter-spacing:0}
.cx-session-rates{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:12px;margin:12px 0 4px}
.cx-session-rates .cx-value{font-size:var(--caption)}
.cx-session-rates strong{font-size:var(--title)}
.cx-model-rates{margin-top:4px;color:var(--ink)}
.cx-model-rates small{color:inherit}
.cx-context{margin-top:12px}.cx-context>div,.cx-footer{flex-wrap:wrap}
.cx-context .cx-bar{background:var(--rule)}
.cx-chart{display:flex;align-items:end;justify-content:space-around;position:relative;height:108px;margin-top:22px}
.cx-chart i{width:4.5%;background:color-mix(in srgb,var(--accent) 46%,transparent);border-radius:6px 6px 2px 2px;min-height:2px}
.cx-chart i[hidden]{visibility:hidden;display:block}
.cx-chart i.selected{background:var(--active)}
.cx-chart input{position:absolute;inset:0;width:100%;height:100%;margin:0;cursor:ew-resize;opacity:0}
.cx-chart:has(input:focus-visible){outline:2px solid var(--accent);outline-offset:4px}
.cx-axis{display:flex;justify-content:space-between;font-size:var(--caption);color:var(--sub);margin:6px 0 10px}
.cx-date{border-top:1px solid var(--rule);padding-top:12px;color:var(--sub);font-size:var(--caption);flex-wrap:wrap}
.cx-date b{color:var(--ink)}
.cx-model{margin-top:18px}
.cx-model>div{flex-wrap:wrap;gap:4px;font-size:var(--label)}
.cx-model b{overflow-wrap:anywhere}
.cx-models details{margin-top:8px}
.cx-model:nth-child(3n) i{background:var(--lavender)}
.cx-model:nth-child(3n+1) i{background:var(--gold)}
.cx-alerts h2 ha-icon{color:var(--warning)}
.cx-alert{margin-top:12px;display:grid;align-items:center;grid-template-columns:minmax(0,1fr) auto auto;gap:var(--gutter);overflow-wrap:anywhere}
.cx-alert+.cx-alert{border-top:1px solid var(--rule);padding-top:12px}
.cx-alert p{margin:0;display:grid;gap:4px}
.cx-continue{min-height:var(--hit);min-width:124px;text-align:center}
.cx-continue:disabled{opacity:1;background:var(--quiet);color:var(--sub)}
.cx-alert span{font-size:var(--label);color:var(--warning)}
.cx-empty{min-height:210px;display:grid;align-content:center;justify-items:center;text-align:center;gap:12px}
.cx-empty>ha-icon{--mdc-icon-size:36px;color:var(--sub)}
.cx-refresh[aria-busy=true]{color:var(--accent)}
@media(hover:hover){
  .cx-root .cx-filter:hover{background:var(--quiet)}
  .cx-session summary:hover .cx-label b,.cx-channel summary:hover b,.cx-link:hover{color:var(--accent)}
}
@container(max-width:940px){
  .cx-columns{grid-template-columns:minmax(0,1fr)}
  .cx-head-grid{grid-template-columns:1fr 1.15fr}
  .cx-quotas{gap:12px}
  .cx-quota strong{font-size:22px}
}
@container(max-width:720px){
  .codex-page header .cx-link{display:none}
  .cx-alert{grid-template-columns:minmax(0,1fr);gap:8px}
  .cx-head-grid{grid-template-columns:minmax(0,1fr)}
  .cx-kpis,.cx-detail-grid,.cx-channel-body .cx-detail-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .cx-channels .cx-heading{margin-bottom:8px}
  .cx-channel-head{display:none}
  .cx-channel>summary{position:relative;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  .cx-channel>summary b{grid-column:1/-1;padding-right:26px}
  .cx-channel>summary>ha-icon{position:absolute;right:0;top:16px}
  .cx-indicator>small{display:block;position:static;width:auto;height:auto;clip-path:none;margin-bottom:2px}
  .cx-kpis .cx-value{padding:12px}
  .cx-usage .cx-heading{align-items:stretch;flex-direction:column;gap:12px}
  .cx-tabs button{flex:1;padding:0 4px}
  .cx-link{font-size:var(--label);padding:0 10px;gap:4px}
  .cx-session>summary{gap:8px}
  .cx-counters,.cx-quotas,.cx-kpis{margin-top:12px}
  .cx-quotas{grid-template-columns:repeat(auto-fit,minmax(118px,1fr))}
  .cx-quota>div:first-child{gap:4px}
  .cx-quota>div:first-child>span{width:100%;color:var(--sub)}
  .cx-quota strong{margin-left:0}
  .cx-quota:only-child>div:first-child>span{width:auto}
  .cx-quota:only-child strong{margin-left:auto}
  .cx-root .cx-chart{height:92px}
}
@container(max-width:520px){
  .cx-session-rates{grid-template-columns:1fr;gap:8px}
  .cx-session-rates .cx-value{grid-template-columns:1fr auto;align-items:center}
}
@container(max-width:360px){
  .cx-channel-body .cx-detail-grid{grid-template-columns:1fr}
  .cx-channel-body .cx-value{grid-template-columns:1fr auto;align-items:center}
  .cx-channel-body strong{font-size:var(--body)}
}
@container(max-width:430px){
  .cx-symbol,.cx-link ha-icon{display:none}
  .cx-session>summary{grid-template-columns:minmax(0,1fr) auto auto}
  .cx-root .cx-filter{padding:0 4px;font-size:var(--caption)}
  .cx-counters{gap:8px}
  .cx-counters .cx-value+.cx-value{padding-left:10px}
  .cx-counters .cx-value{font-size:var(--caption)}
  .cx-footer{justify-content:center}
}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
`
