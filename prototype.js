const stage = document.getElementById("stage");
const announcement = document.getElementById("announcement");
const figma = "assets/figma/";
const thumbs = "assets/thumbs/";
const seatTextures = "assets/seat/";
const motions = window.effectMotions;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const cardFlightMs = 250;
const drawLeadMs = 800;
const drawFlightMs = 320;
const drawStaggerMs = 36;
const directionLineMs = 420;
const directionLineArrivalMs = directionLineMs * .7;
const directionLineSprite = seatTextures + "direction-line.png";
const directionLineEffects = new Set(["sha","nanman","wanjian","shunshou","tiesuo","juedou","jiedao","taoyuan","line"]);

const defaultVariant = (key, thumb = thumbs + key + ".png") => ({
  name: "默认", key, thumb, equipped: true,
});
const special = (thumb, key) => ({ name: "十八周年", key, thumb: figma + thumb, special: true });
const anniversary = thumb => ({ name: "周年庆", thumb: figma + thumb, special: true, locked: true });
const moonFestival = (thumb, key) => ({ name: "花好月圆", key, thumb: figma + thumb, special: true, locked: true });
const items = {
  sha: { name: "杀", target: "enemy", card: ["6", "♦"], healthChange: -1, variants: [
    { ...special("e25d3.png", "sha-event"), equipped: true },
    { ...defaultVariant("sha"), equipped: false },
    anniversary("b580d.png"),
    moonFestival("6eb72.png", "sha-moon"),
  ] },
  shan: { name: "闪", target: "self", card: ["2", "♦"], variants: [
    special("4d528.png", "shan-event"), defaultVariant("shan", figma + "f0f51.png"),
    moonFestival("cbdba.png"),
  ] },
  tao: { name: "桃", target: "self", card: ["3", "♥"], healthChange: 1 },
  nanman: { name: "南蛮入侵", target: "center", card: ["7", "♠"], healthChange: -1, standard: defaultVariant("nanman", figma + "f0479.png") },
  shunshou: { name: "顺手牵羊", target: "center", card: ["3", "♠"], standard: defaultVariant("shunshou-cast", figma + "2f9bd.png") },
  wanjian: { name: "万箭齐发", target: "enemy", card: ["A", "♥"], healthChange: -1, standard: defaultVariant("arrows-hit", thumbs + "wanjian.png") },
  wuxie: { name: "无懈可击", target: "center", card: ["Q", "♣"] },
  tiesuo: { name: "铁索连环", target: "enemy", card: ["Q", "♣"] },
  juedou: { name: "决斗", target: "center", card: ["A", "♠"], standard: defaultVariant("juedou-red", thumbs + "juedou.png") },
  jiedao: { name: "借刀杀人", cardTitle: "借刀", target: "center", card: ["Q", "♣"] },
  wuzhong: { name: "无中生有", target: "center", card: ["8", "♥"] },
  taoyuan: { name: "桃园结义", target: "center", card: ["A", "♥"], healthChange: 1 },
  opening: { name: "开战", target: "full" },
  hand: { name: "选中手牌", target: "hand", standard: defaultVariant("hand-frame") },
  target: { name: "选中目标", target: "enemy", variants: [
    { name:"卫将军", key:"target-wei-general", thumb:thumbs+"target-wei-general.png" },
    defaultVariant("target-standard"),
    { name:"大将军", key:"target-grand-general", thumb:thumbs+"target-grand-general.png", locked:true },
    { name:"大司马", key:"target-grand-marshal", thumb:thumbs+"target-grand-marshal.png", locked:true },
  ] },
  line: { name: "指向线", target: "line" },
};
const tabs = [
  { key: "basic", name: "基本牌", panel: 1842, effects: ["sha","shan","tao"] },
  { key: "tricks", name: "锦囊牌", panel: 1981, effects: ["nanman","shunshou","wanjian","wuxie","tiesuo","juedou","wuzhong","taoyuan","jiedao"] },
  { key: "other", name: "其他", panel: 2074, effects: ["opening","hand","target","line"] },
];
const zones = {
  enemy: [810, 141, 318, 270], self: [1514, 605, 292, 245], center: [825, 352, 585, 414],
  full: [825,375,1650,750], hand: [132,648,148,191],
};
// Timing offsets are relative to the card leaving the hand.
const trickPlayback = {
  nanman: {
    motion: "nanman-wide-clean", zone: zones.full, lineAt: 65, effectAt: 365,
    seatMotion: "nanman-seat", seatSize: [300,270], seatAt: 1510, seatGap: 510, healthAt: 1640,
  },
  shunshou: { zone: [825,365,440,368], lineAt: 70, effectAt: 285 },
  wanjian: { lineAt: 65, effectAt: 490, perTarget: true, seatSize: [267,285], seatGap: 580, healthAt: 145 },
  wuxie: { motion: "wuxie-guard", zone: [829,370,914,914], effectAt: 250 },
  tiesuo: {
    motion: "tiesuo-cloud-smooth", zone: [825,347,426,426], lineAt: 55, effectAt: 120,
    chainAt: 970, chainGap: 65, chainFeedback: 780,
  },
  juedou: { motion: "duel", zone: [822,352,844,744], lineAt: 65, effectAt: 260 },
  jiedao: { zone: [825,350,660,590], lineAt: 65, effectAt: 260 },
  wuzhong: { motion: "wuzhong-live", zone: [806,359,1064,890], effectAt: 345 },
  taoyuan: { motion: "taoyuan-wide", zone: [831,350,2255,1025], lineAt: 65, effectAt: 365, healthAt: 970, seatGap: 220 },
};
const chainLinksTexture = "assets/motion/chain-links.png";
const chainStatusTexture = seatTextures + "chain-status.png";
const previewMaxHealth = 4;
const zhaoYun = { name: "赵云", faction: "player", portrait: "player-portrait.png" };
const xuChu = { name: "许褚", faction: "enemy", portrait: "portrait-xu-chu.png" };
const singleOpponent = [[xuChu, "center"]];
const chainOpponents = [
  [xuChu, "upper-left"],
  [{ name: "甄姬", faction: "enemy", portrait: "portrait-zhen-ji.png" }, "upper-right"],
];
// Battle order starts at the seat beside Zhao Yun and proceeds around the table.
const groupOpponents = [
  [{ name: "诸葛亮", faction: "player", portrait: "portrait-zhuge-liang.png" }, "right"],
  [{ name: "吕布", faction: "qun", portrait: "portrait-lu-bu.png" }, "upper-right"],
  [xuChu, "upper-left"],
  [{ name: "孙权", faction: "wu", portrait: "portrait-sun-quan.png" }, "left"],
];
const opponentsByEffect = { nanman: groupOpponents, wanjian: groupOpponents, taoyuan: groupOpponents, tiesuo: chainOpponents };
const scroll = new Map();
const textures = new Map();
const equipped = new Map();
const effectIds = tabs.flatMap(tab => tab.effects);
const defaultVersions = items.sha.variants.map(({name,locked,special}) => ({
  name, locked:Boolean(locked), special:Boolean(locked && special),
}));
for (const [id,item] of Object.entries(items)) {
  if (item.variants) continue;
  const standard = item.standard ?? defaultVariant(id);
  item.variants = defaultVersions.map(version => ({ ...standard, ...version, equipped: version.name === standard.name }));
}
const suitTextures = { "♥":"heart", "♦":"diamond", "♠":"spade", "♣":"club" };
const handBox = [78,564,121,169];
const visibleVersions = 3;
const versionPositions = [[715], [622,815], [523,715,908]];
let tabIndex = 0;
let preview = null;
let playback = 0;
let activeFrame = 0;
let cleanReplay;
let restoreFocus;

function node(tag, className, text) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (text) result.textContent = text;
  return result;
}
function image(src, className) {
  const result = node("img", className);
  result.src = src;
  result.alt = "";
  result.draggable = false;
  return result;
}
function place(el, [x,y,w,h]) {
  Object.assign(el.style,{ left:x+"px", top:y+"px", width:w+"px", height:h+"px" });
}
function hit(parent, label, position, action, className = "") {
  const control = node("button","hit " + className);
  control.type = "button";
  control.setAttribute("aria-label",label);
  place(control,position);
  control.addEventListener("click",action);
  parent.append(control);
  return control;
}
function fit() {
  stage.style.setProperty("--fit",Math.min(innerWidth/1650, innerHeight/750));
}
function frame(key) {
  return document.getElementById("frame-" + key).content.firstElementChild.cloneNode(true);
}
function identify(root,id) {
  const nodeId = String(id).includes(":") ? id : "16:"+id;
  return root.querySelector(`[data-node-id="${nodeId}"]`);
}
function releaseMask(el) {
  el.style.removeProperty("mask-image");
}
function stillSprite(root, id, key, frame, rotation, flip = false) {
  const outer = identify(root,id);
  const effect = motions[key];
  const sw = effect.frameWidth;
  const sh = effect.frameHeight;
  const scale = Math.min(126/sw,138/sh);
  const cell = node("span");
  const [x,y] = [frame%effect.columns,Math.floor(frame/effect.columns)];
  Object.assign(cell.style,{
    display:"block",width:sw*scale+"px",height:sh*scale+"px",
    backgroundImage:`url("${effect.sources[0]}")`,
    backgroundSize:`${sw*effect.columns*scale}px ${sh*Math.ceil(effect.capacity/effect.columns)*scale}px`,
    backgroundPosition:`${-x*sw*scale}px ${-y*sh*scale}px`,
    rotate:rotation+"deg",scale:flip ? "1 -1" : "1",pointerEvents:"none",
  });
  outer.replaceChildren(cell);
}
function variants(id) {
  return items[id].variants;
}
function activeVariant(id) {
  return equipped.get(id) ?? Math.max(0, variants(id).findIndex(variant => variant.equipped));
}
try {
  const saved = JSON.parse(localStorage.getItem("sgsol-preview-equipped") ?? "{}");
  for (const id of effectIds) {
    const index = saved?.[id];
    if (Number.isInteger(index) && variants(id)[index] && !variants(id)[index].locked) equipped.set(id,index);
  }
} catch {}
function useVariant() {
  const { id,index } = preview;
  if (index === activeVariant(id) || variants(id)[index].locked) return;
  equipped.set(id,index);
  try { localStorage.setItem("sgsol-preview-equipped",JSON.stringify(Object.fromEntries(equipped))); } catch {}
  const selected = showBattle(false,false);
  selected.focus({ preventScroll:true });
  announcement.textContent = items[id].name + " " + variants(id)[index].name + " 已使用";
}
function tile(id, index, controlled) {
  const variant = variants(id)[index];
  const button = node("button","variant-tile" + (variant.special ? " special" : "") + (variant.locked ? " locked" : ""));
  button.type = "button";
  button.setAttribute("aria-label",items[id].name + " · " + variant.name);
  button.append(image(variant.thumb,"tile-art"),node("span","tile-label",variant.name));
  if (index === activeVariant(id)) button.append(image(figma+"65add.png","tile-badge"));
  if (variant.locked) button.append(image(figma+"ad0c0.png","tile-lock"));
  button.addEventListener("click",controlled);
  return button;
}
function catalogTitle(id) {
  const list = variants(id);
  const owned = list.filter(variant => !variant.locked).length;
  return items[id].name + " " + owned + "/" + list.length;
}
function makeCatalogGroup(id) {
  const group = node("section","extra-group");
  const row = node("div","extra-tiles");
  group.append(node("h2","group-title",catalogTitle(id)),row);
  for (const [index] of variants(id).entries()) row.append(tile(id,index,() => openBattle(id,index)));
  return group;
}
function makeBasicDesignGroups(layers) {
  const groups = node("div","design-groups");
  groups.append(...layers);
  // The scrolling pane supplies the clip for the second row.
  groups.querySelector("[data-name='Mask group']").querySelectorAll("[style*='mask-image']").forEach(releaseMask);
  stillSprite(groups,1861,"sha-event",3,0,true);
  identify(groups,"17:2241").textContent = items.shan.variants[2].name;
  for (const id of [1845,1846,1847,1848]) identify(groups,id).hidden = true;
  groups.append(node("p","expiry","1天6时"));
  for (const badge of groups.querySelectorAll('img[src$="/65add.png"]')) badge.parentElement.hidden = true;
  for (const [row,id] of ["sha","shan"].entries()) {
    identify(groups,row === 0 ? 1850 : 1852).textContent = catalogTitle(id);
    for (const [column,variant] of variants(id).entries()) {
      const x = [369,580,787,993][column];
      const y = row ? (column === 2 ? 559.69 : 558) : 255;
      if (column === activeVariant(id)) {
        const badge = image(figma+"65add.png","catalog-badge");
        place(badge,[x-(row ? 25 : 29),y-(row ? 18 : 23),143,47]);
        groups.append(badge);
      }
      if (id === "shan" && variant.locked) {
        const lock = image(figma+"ad0c0.png","tile-lock");
        place(lock,[x+129,y+6,37,25]);
        groups.append(lock);
      }
      const control = hit(groups,items[id].name + " · " + variant.name,[x,y,173,183],() => openBattle(id,column),"card-hit");
      control.dataset.card = id;
    }
  }
  return groups;
}
function showCatalog(index = tabIndex, focus = false) {
  stopMotion();
  preview = null;
  tabIndex = index;
  const tab = tabs[index];
  const root = frame(tab.key);
  root.querySelector("[data-name='左侧标签（二级）']").querySelectorAll("[style*='mask-image']").forEach(releaseMask);
  const panel = node("div","catalog-scroll" + (index ? " short" : ""));
  panel.tabIndex = 0;
  panel.setAttribute("aria-label",tab.name + "特效列表");
  const content = node("div","catalog-content");
  const basic = tab.key === "basic";
  const artwork = Array.from(root.children).filter(layer => Number(layer.dataset.nodeId?.split(":")[1]) > tab.panel);
  if (basic) {
    content.append(makeBasicDesignGroups(artwork));
  } else {
    for (const layer of artwork) layer.remove();
  }
  const groups = node("div",basic ? "extra-groups basic-extra-groups" : "extra-groups");
  for (const id of (basic ? tab.effects.slice(2) : tab.effects)) groups.append(makeCatalogGroup(id));
  panel.append(content);
  content.append(groups);
  root.append(panel);
  for (const [tabId,definition] of tabs.entries()) {
    const btn = hit(root,definition.name,[[305,475,645][tabId],100,158,60],() => showCatalog(tabId,true));
    btn.dataset.tab = definition.key;
    btn.setAttribute("aria-pressed",String(tabId === tabIndex));
  }
  if (index) hit(root,"返回基本牌",[23,10,79,55],() => showCatalog(0,true));
  stage.replaceChildren(root);
  panel.scrollTop = scroll.get(index) ?? 0;
  panel.addEventListener("scroll",() => scroll.set(index,panel.scrollTop),{passive:true});
  if (focus) root.querySelector(`[data-tab="${tab.key}"]`).focus({ preventScroll:true });
}
function stopMotion() {
  playback += 1;
  cancelAnimationFrame(activeFrame);
  cleanReplay?.();
  cleanReplay = null;
}
function openBattle(id,index) {
  restoreFocus = document.activeElement?.getAttribute("aria-label");
  setBattleVersion(id,index);
  showBattle(true);
}
function setBattleVersion(id,index) {
  const chained = id === "tiesuo" && preview?.id === id && preview.chained;
  preview = { id, index, firstVisible: Math.max(0,index-visibleVersions+1), chained };
}
function makeHand(id,root) {
  identify(root,1914).hidden = true;
  if (!items[id].card && id !== "hand") return false;
  const selectable = id === "hand";
  const hand = createBattleCard(selectable ? "sha" : id,selectable);
  if (selectable) {
    hand.type = "button";
    hand.setAttribute("aria-pressed",String(Boolean(preview.handSelected)));
    hand.addEventListener("click",() => setHandSelected(hand,!preview.handSelected));
  }
  root.append(hand);
  return true;
}
function setHandSelected(hand, selected) {
  preview.handSelected = selected;
  hand.setAttribute("aria-pressed",String(selected));
}
function createBattleCard(faceId, selectable = false, item = items[faceId]) {
  const [rank,suit] = item.card;
  const hand = selectable ? node("button","battle-card hand-preview-card") : node("div","battle-card");
  const color = suit === "♣" || suit === "♠" ? "black" : "red";
  const titleLength = (item.cardTitle ?? item.name).length;
  const nameClass = "card-title" + (titleLength === 1 ? " card-title-single" : titleLength === 2 ? " card-title-pair" : "");
  hand.dataset.handCard = faceId;
  hand.setAttribute("aria-label",suit+rank+" "+item.name);
  place(hand,handBox);
  hand.append(image("assets/cards/frame.png","card-plate"),
    image(`assets/cards/${faceId}-face.png`,"card-art"),
    image(`assets/cards/${faceId}-title.png`,nameClass),
    image(`assets/cards/card-rank-${color}-${rank}.png`,"card-rank"),
    image(`assets/cards/card-suit-${suitTextures[suit]}.png`,"card-suit"));
  return hand;
}
function makeTypeSelector(root,id) {
  const wrapper = node("div","battle-type");
  const toggle = node("button","type-toggle");
  toggle.type = "button";
  toggle.setAttribute("aria-label","切换特效类型");
  toggle.setAttribute("aria-expanded","false");
  toggle.setAttribute("aria-controls","battle-type-options");
  toggle.append(node("span","type-label",items[id].name),image(figma+"c35af.png","type-arrow"));
  const menu = node("div","type-options");
  menu.id = "battle-type-options";
  menu.hidden = true;
  for (const key of [...effectIds].reverse()) {
    const option = node("button", "type-option",items[key].name);
    option.type = "button";
    option.dataset.type = key;
    option.setAttribute("aria-current",String(key === id));
    option.addEventListener("click",() => {
      if (key === preview.id) { closeTypeSelector(); return; }
      setBattleVersion(key,activeVariant(key));
      showBattle();
      stage.querySelector(".type-toggle").focus({ preventScroll:true });
    });
    menu.append(option);
  }
  toggle.addEventListener("click",() => {
    if (!menu.hidden) { closeTypeSelector(); return; }
    menu.hidden = false;
    toggle.setAttribute("aria-expanded","true");
    const selected = menu.querySelector('[aria-current="true"]');
    menu.scrollTop = selected.offsetTop + selected.offsetHeight + 14 - menu.clientHeight;
    if (toggle.matches(":focus-visible")) selected.focus({ preventScroll:true });
  });
  wrapper.append(menu,toggle);
  root.append(wrapper);
}
function closeTypeSelector(restore = true) {
  const menu = stage.querySelector(".type-options:not([hidden])");
  if (!menu) return false;
  menu.hidden = true;
  const toggle = stage.querySelector(".type-toggle");
  toggle.setAttribute("aria-expanded","false");
  if (restore) toggle.focus({ preventScroll:true });
  return true;
}
function renderShaVersions(root,positions,firstVisible) {
  stillSprite(root,1923,"sha-event",3,0,true);
  const artwork = identify(root,1933);
  artwork.replaceChildren(image(figma+"8ca7e.png","default-sha-art"));
  place(artwork,[674,560,257,145]);
  const legacy = [1915,1925,1934].map(id=>identify(root,id));
  const badge = identify(root,1948);
  // Move each full design layer so its internal art retains its original placement.
  for (const layer of [...legacy,badge]) layer.hidden = true;
  const catalog = frame("basic");
  const alignedX = [523,715,908,993];
  for (const [slot,x] of positions.entries()) {
    const index = firstVisible + slot;
    const layer = node("div","sha-tile-artwork");
    const offsetY = index === 3 ? 289 : 0;
    place(layer,[x-alignedX[index],offsetY,1650,750]);
    if (index === 3) layer.append(identify(catalog,2171),identify(catalog,2181));
    else {
      const card = legacy[index];
      card.hidden = false;
      layer.append(card);
    }
    root.append(layer);
    if (index === activeVariant("sha")) {
      badge.hidden = false;
      badge.classList.add("preview-equipped");
      badge.style.left = x - 24 + "px";
      root.append(badge);
    }
  }
}
function setPreviewHealth(seat, health) {
  seat.dataset.health = health;
  seat.setAttribute("aria-label", `${seat.dataset.name}，体力 ${health}/${previewMaxHealth}，手牌 ${seat.dataset.handCount}`);
  const fill = health === 2 && seat.classList.contains("preview-health-colors") ? "yellow-health.png" : "green-health.png";
  for (const [index,pip] of [...seat.querySelectorAll(".preview-seat-health img")].entries()) {
    pip.src = seatTextures + (index < previewMaxHealth - health ? "empty-health.png" : fill);
  }
}
function makePreviewSeat(seat, hero, { player = false, position, health, glow, colorHealth = false, redGlow = true }) {
  seat.removeAttribute("style");
  seat.className = "preview-seat " + (player ? "preview-seat-player" : "preview-seat-enemy");
  seat.classList.toggle("preview-health-colors", colorHealth);
  const { name, faction, portrait } = hero;
  const handCount = player ? "5" : "4";
  Object.assign(seat.dataset, { name, handCount, position });
  const plate = node("div","preview-seat-plate");
  const hp = node("span","preview-seat-health");
  for (let i = 0; i < previewMaxHealth; i++) {
    const pip = node("img");
    pip.alt = "";
    hp.append(pip);
  }
  plate.append(image(seatTextures+portrait,"preview-seat-portrait"),
    image(seatTextures+faction+"-country-rail.png","preview-seat-rail"),
    image(seatTextures+faction+"-country.png","preview-seat-country"),
    node("span","preview-seat-name",name),hp);
  const count = node("span","preview-seat-count");
  const label = node("span","preview-seat-count-text",handCount);
  if (player) label.append(node("span","preview-seat-limit","/" + previewMaxHealth));
  count.append(image(seatTextures+"seat-card-count.png"),label);
  const role = player ? "player-friendly.png" : "enemy-hostile.png";
  seat.replaceChildren(plate,image(seatTextures+role,"preview-seat-role"),count);
  setPreviewHealth(seat, health);
  if (!glow) return;
  const turn = node("canvas","preview-turn-glow");
  turn.classList.toggle("preview-target-glow",glow === motions.target && redGlow);
  turn.width = glow.frameWidth;
  turn.height = glow.frameHeight;
  turn.setAttribute("aria-hidden","true");
  seat.prepend(turn);
  return turn;
}
function addCrossbow(seat) {
  const equipment = node("div","preview-equipment");
  equipment.setAttribute("aria-label","诸葛连弩，攻击范围 1");
  equipment.append(
    image(seatTextures+"equipment-weapon.png"),
    image(seatTextures+"equipment-club.png"),
    image(seatTextures+"equipment-rank-a.png"),
    node("span","","诸葛连弩"),
    node("span","preview-equipment-range","1"),
  );
  seat.querySelector(".preview-seat-plate").append(equipment);
}
async function playSeatGlow(canvas,effect) {
  if (!canvas?.isConnected) return;
  const ctx = canvas.getContext("2d");
  const frames = await Promise.all(effect.sources.map(decode));
  const redTarget = canvas.classList.contains("preview-target-glow");
  const start = performance.now();
  let previous = -1;
  function tick(now) {
    if (!canvas.isConnected) return;
    const still = reducedMotion.matches;
    const elapsed = Math.max(0,now-start);
    const index = still ? Math.floor(effect.count/2) : Math.floor(elapsed*effect.fps/1000)%effect.count;
    if (index !== previous) {
      ctx.clearRect(0,0,canvas.width,canvas.height);
      drawAtlas(ctx,effect,frames,index/effect.count,[canvas.width/2,canvas.height/2,canvas.width,canvas.height]);
      if (redTarget) {
        ctx.save();
        ctx.globalCompositeOperation = "source-in";
        ctx.fillStyle = "#df3928";
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.restore();
      }
      previous = index;
    }
    if (!still) requestAnimationFrame(tick);
  }
  tick(start);
}
function showBattle(focus = false, autoplay = true) {
  stopMotion();
  const { id,index,firstVisible } = preview;
  const list = variants(id);
  const root = frame("battle");
  root.classList.toggle("dodge-preview",id === "shan");
  const versionButtons = [];
  const xPositions = id === "shan" ? [546,738,931] : versionPositions[Math.min(list.length,visibleVersions)-1];
  const selectedX = xPositions[index-firstVisible];
  const playerGlow = id === "shan" || id === "tao" ? motions.target : null;
  const enemyGlow = id === "sha" || id === "target" ? motions.target : null;
  const { target, healthChange } = items[id];
  const playerHealth = healthChange > 0 ? 2 : previewMaxHealth;
  const enemyHealth = target === "self" ? previewMaxHealth : playerHealth;
  const colorHealth = healthChange > 0;
  const playerCanvas = makePreviewSeat(identify(root,1913),zhaoYun,{player:true,position:"player",health:playerHealth,glow:playerGlow,colorHealth});
  const roster = opponentsByEffect[id] ?? singleOpponent;
  const enemyCanvases = roster.map(([hero,position],seatIndex) => {
    const seat = seatIndex === 0 ? identify(root,1912) : root.appendChild(node("div"));
    const glow = makePreviewSeat(seat,hero,{position,health:enemyHealth,glow:enemyGlow,colorHealth,redGlow:id !== "target"});
    if (id === "tiesuo") {
      const chain = image(chainStatusTexture,"preview-chain-status");
      chain.alt = "铁索连环";
      seat.querySelector(".preview-seat-plate").append(chain);
      setSeatChainStatus(seat,preview.chained);
    }
    if (id === "jiedao") addCrossbow(seat);
    return glow;
  });
  const hasHand = makeHand(id,root);
  if (id !== "sha") {
    for (const id of [1915,1925,1934,1948]) identify(root,id).hidden = true;
    for (const [slot,x] of xPositions.entries()) {
      const i = firstVisible + slot;
      const button = tile(preview.id,i,() => chooseVariant(i));
      button.classList.add("preview-tile");
      button.style.left = x + "px";
      button.setAttribute("aria-pressed",String(i === index));
      versionButtons[i] = button;
      root.append(button);
      const badge = button.querySelector(".tile-badge");
      if (badge) {
        badge.className = "preview-equipped";
        place(badge,[x-32,523.41,143,47]);
        root.append(badge);
      }
    }
  } else {
    renderShaVersions(root,xPositions,firstVisible);
    for (const [slot,x] of xPositions.entries()) {
      const i = firstVisible + slot;
      const button = hit(root,items[id].name + " · " + list[i].name,[x,544,173,183],() => chooseVariant(i),"card-hit battle-control");
      button.setAttribute("aria-pressed",String(i === index));
      versionButtons[i] = button;
    }
  }
  const highlight = identify(root,1947);
  highlight.classList.add("battle-highlight");
  highlight.style.left = selectedX - 13 + "px";
  root.append(highlight);
  const back = hit(root,"返回特效列表",[23,8,82,57],closeBattle,"battle-control");
  mountVersionArrows(root,list.length,firstVisible);
  if (hasHand && id !== "hand") hit(root,"重播" + items[id].name,handBox,play,"battle-control card-hit");
  const locked = list[index].locked;
  if (locked || index !== activeVariant(id)) {
    const action = node("button",locked ? "get-effect" : "use-effect",locked ? "前往获取" : "使 用");
    action.type = "button";
    action.setAttribute("aria-label",locked ? "前往获取" : "使用");
    place(action,[selectedX+12,613,148,51]);
    if (locked) {
      const feedback = node("p","acquisition-feedback");
      feedback.setAttribute("role","status");
      action.addEventListener("click",() => { feedback.textContent = "获取入口待接入"; });
      root.append(feedback);
    } else {
      action.addEventListener("click",useVariant);
    }
    root.append(action);
  }
  makeTypeSelector(root,id);
  const canvas = node("canvas","motion-layer");
  canvas.width = 1650;
  canvas.height = 750;
  canvas.setAttribute("aria-hidden","true");
  if (id === "nanman") {
    const backdrop = canvas.cloneNode();
    backdrop.classList.add("backdrop-effects");
    root.insertBefore(backdrop, identify(root,1911));
  }
  if (directionLineEffects.has(id)) {
    const directionLayer = canvas.cloneNode();
    directionLayer.classList.add("direction-layer");
    root.append(directionLayer);
  }
  root.append(canvas);
  stage.replaceChildren(root);
  playSeatGlow(playerCanvas,playerGlow).catch(()=>{});
  for (const canvas of enemyCanvases) playSeatGlow(canvas,enemyGlow).catch(()=>{});
  if (focus) back.focus({ preventScroll:true });
  if (autoplay || id === "target") play();
  return versionButtons[index];
}
function closeBattle() {
  const label = restoreFocus;
  showCatalog();
  for (const button of stage.querySelectorAll("button")) {
    if (button.getAttribute("aria-label") === label) { button.focus({ preventScroll:true }); break; }
  }
}
function chooseVariant(index) {
  if (index === preview.index) { play(); return; }
  preview.index = index;
  showBattle();
}
function mountVersionArrows(root,count,firstVisible) {
  const canPage = count>visibleVersions;
  for (const [direction,id,label,area] of [
    [-1,1945,"上一个版本",[440,602,57,69]],
    [1,1946,"下一个版本",[1107,602,58,69]],
  ]) {
    const arrow = identify(root,id);
    arrow.hidden = !canPage;
    if (!canPage) continue;
    const button = hit(root,label,area,()=>shiftVariant(direction),"battle-control");
    button.dataset.pageDirection = direction;
    button.disabled = direction === -1 ? firstVisible === 0 : firstVisible + visibleVersions === count;
    arrow.classList.toggle("version-arrow-disabled",button.disabled);
  }
}
function shiftVariant(direction) {
  const size = variants(preview.id).length;
  const next = preview.firstVisible + direction;
  if (next < 0 || next + visibleVersions > size) return;
  const index = Math.min(Math.max(preview.index,next),next+visibleVersions-1);
  const changed = index !== preview.index;
  preview.firstVisible = next;
  preview.index = index;
  const selected = showBattle(false,changed);
  const arrow = stage.querySelector(`[data-page-direction="${direction}"]:not(:disabled)`);
  (arrow ?? selected).focus({ preventScroll:true });
}
function decode(src) {
  if (!textures.has(src)) {
    const graphic = new Image();
    graphic.src = src;
    textures.set(src,graphic.decode().then(()=>graphic).catch(error => { textures.delete(src); throw error; }));
  }
  return textures.get(src);
}
function drawSprite(ctx,graphic,sx,sy,sw,sh,zone) {
  const [x,y,w,h] = zone;
  const fit = Math.min(w/sw,h/sh);
  ctx.drawImage(graphic,sx,sy,sw,sh,x-sw*fit/2,y-sh*fit/2,sw*fit,sh*fit);
}
function drawAtlas(ctx, effect, textures, ratio, zone) {
  const frame = Math.min(effect.count - 1,Math.floor(ratio * effect.count));
  const slot = frame % effect.capacity;
  ctx.save();
  if (effect.rotation) {
    ctx.translate(zone[0],zone[1]);
    ctx.rotate(effect.rotation*Math.PI/180);
    zone = [0,0,zone[2],zone[3]];
  }
  drawSprite(ctx,textures[Math.floor(frame/effect.capacity)],slot%effect.columns*effect.frameWidth,
    Math.floor(slot/effect.columns)*effect.frameHeight,effect.frameWidth,effect.frameHeight,zone);
  ctx.restore();
}
function drawDirectionLines(ctx, sprite, [startX,startY], targets, elapsed) {
  const progress = reducedMotion.matches ? 1 : Math.min(1, elapsed / directionLineArrivalMs);
  const lengthRatio = 1 - (1 - progress) ** 2;
  const retreat = reducedMotion.matches ? 0 : Math.max(0,(elapsed - directionLineArrivalMs) / (directionLineMs - directionLineArrivalMs));
  const opacity = reducedMotion.matches ? 1 : Math.min(1, elapsed / 90, 1 - retreat);
  for (const [endX,endY] of targets) {
    const dx = endX - startX;
    const dy = endY - startY;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(startX,startY);
    ctx.rotate(Math.atan2(dy,dx));
    const distance = Math.hypot(dx,dy);
    ctx.drawImage(sprite,distance * retreat,-11,distance * (lengthRatio - retreat),22);
    ctx.restore();
  }
}
function smoothStep(ratio) {
  const progress = Math.max(0, Math.min(1,ratio));
  return progress * progress * (3 - 2 * progress);
}
function drawChainLinks(ctx, sprite, [x,y,width], elapsed) {
  if (elapsed < 0 || elapsed >= 1340) return;
  if (reducedMotion.matches) elapsed = 650;
  const length = width * .48;
  const chainY = y + 84 * smoothStep((elapsed - 790) / 410);
  const opacity = smoothStep(elapsed / 170) * (1 - smoothStep((elapsed - 1090) / 250));
  const angles = [-1.02,1.9,-.47,2.72,.8,3.71];
  for (const [index,angle] of angles.entries()) {
    const progress = smoothStep((elapsed - 145 - index * 70) / 265);
    const inward = smoothStep((elapsed - 785 - index * 18) / 410);
    const start = 1 - progress;
    const end = 1 - inward;
    const visible = end - start;
    if (visible <= 0) continue;
    ctx.save();
    ctx.translate(x,chainY);
    ctx.rotate(angle + (index % 2 ? -.15 : .15) * (1 - progress));
    ctx.globalAlpha = opacity * smoothStep(progress * 2);
    ctx.drawImage(sprite,0,sprite.height * start,sprite.width,sprite.height * visible,-18,length * start,36,length * visible);
    ctx.restore();
  }
  const flash = smoothStep((elapsed - 350) / 240) * (1 - smoothStep((elapsed - 700) / 370));
  if (!flash) return;
  const flare = ctx.createRadialGradient(x,y,0,x,y,56);
  flare.addColorStop(0,"#fffefa");
  flare.addColorStop(1,"#d5eaff00");
  ctx.save();
  ctx.globalAlpha = flash;
  ctx.fillStyle = flare;
  ctx.fillRect(x-56,y-56,112,112);
  ctx.restore();
}
function startCardCast(hand) {
  const root = hand.parentElement;
  const cast = hand.cloneNode(true);
  const label = node("span","cast-label","赵云使用");
  const [x,y,width,height] = handBox;
  const scale = .87;
  const destination = [(1650-width*scale)/2,274+(height-height*scale)/2];
  cast.classList.add("cast-card");
  cast.removeAttribute("data-hand-card");
  cast.setAttribute("aria-hidden","true");
  cast.append(label);
  label.hidden = true;
  hand.classList.add("hand-casting");
  root.append(cast);
  const travel = cast.animate([
    { transform:"translate(0, 0) scale(1)" },
    { transform:`translate(${(destination[0]-x)*.56}px,${(destination[1]-y)*.56-30}px) scale(.94)`,offset:.57 },
    { transform:`translate(${destination[0]-x}px,${destination[1]-y}px) scale(${scale})` },
  ], { duration:reducedMotion.matches ? 0 : cardFlightMs, easing:"cubic-bezier(.24,.58,.32,1)",fill:"forwards" });
  return {
    land() {
      travel.finish();
      label.hidden = false;
    },
    reset() {
      travel.cancel();
      cast.remove();
      hand.classList.remove("hand-casting");
    },
  };
}
function previewDrawTwo(root, cards, delay) {
  const [handX,handY,width,height] = handBox;
  return cards.map((card,index) => {
    const x = handX + index * (width + 4);
    card.removeAttribute("data-hand-card");
    card.setAttribute("aria-hidden","true");
    card.classList.add("preview-drawn-card");
    card.style.opacity = "0";
    place(card,[x,handY,width,height]);
    root.append(card);
    const slide = card.animate([
      { transform: "translate(38px,-112px)", opacity: .85 },
      { transform: "none", opacity: 1 },
    ], {
      delay: reducedMotion.matches ? 0 : delay + index * drawStaggerMs,
      duration: reducedMotion.matches ? 0 : drawFlightMs,
      easing: "cubic-bezier(.20,.68,.29,1)",
      fill: "forwards",
    });
    return () => { slide.cancel(); card.remove(); };
  });
}
function changeSeatHealth(target, change) {
  const previousHealth = Number(target.dataset.health);
  setPreviewHealth(target, previousHealth + change);
  const restore = () => setPreviewHealth(target, previousHealth);
  const healing = change > 0;
  if (healing && (target.classList.contains("preview-seat-player") || target.querySelector(".preview-target-glow"))) return restore;
  const highlight = healing ? "drop-shadow(0 0 16px #91d768) brightness(1.19)" : "drop-shadow(0 0 13px #ef572c) brightness(1.14)";
  const reaction = target.animate(healing || reducedMotion.matches ? [
    { filter:highlight },{filter:"none"},
  ] : [
    { transform:"translateX(0)" },
    { transform:"translateX(7px)",filter:highlight,offset:.14 },
    { transform:"translateX(-5px)",offset:.34 },
    { transform:"translateX(3px)",offset:.51 },
    { transform:"translateX(-2px)",offset:.68 },
    { transform:"translateX(0)",filter:"none" },
  ], { duration:520,easing:"ease-out" });
  return () => {
    reaction.cancel();
    restore();
  };
}
function seatCenter(seat) {
  return [seat.offsetLeft + seat.offsetWidth / 2, seat.offsetTop + seat.offsetHeight / 2];
}
function effectAtSeat(seat, zone) {
  return [...seatCenter(seat),zone[2],zone[3]];
}
function setSeatChainStatus(seat, chained) {
  seat.dataset.chained = String(chained);
  seat.querySelector(".preview-chain-status").setAttribute("aria-hidden",String(!chained));
}
function animateSeatChainStatus(seat, chained, duration) {
  setSeatChainStatus(seat,chained);
  if (reducedMotion.matches) return null;
  const glow = "brightness(1.65) drop-shadow(0 0 5px #fbb358)";
  const frames = chained ? [
    { opacity:0, filter:"none", scale:"1.14 1" },
    { opacity:1, filter:glow, scale:"1.08 1", offset:.24 },
    { opacity:1, filter:"none", scale:"1 1" },
  ] : [
    { opacity:1, clipPath:"inset(0 0%)", filter:"none" },
    { opacity:1, clipPath:"inset(0 4%)", filter:glow, offset:.3 },
    { opacity:0, clipPath:"inset(0 50%)", filter:"none" },
  ];
  return seat.querySelector(".preview-chain-status").animate(frames,{duration,easing:"ease-out"});
}
async function play() {
  stopMotion();
  const token = playback;
  const castPreview = preview;
  const { id,index } = castPreview;
  const variant = variants(id)[index];
  announcement.textContent = items[id].name + " " + variant.name + " 预览";
  if (id === "hand") {
    const hand = stage.querySelector(".hand-preview-card");
    // Resolve the resting position before the initial selection starts.
    hand.getBoundingClientRect();
    setHandSelected(hand,true);
    return;
  }
  const timing = trickPlayback[id];
  const effect = motions[timing?.motion ?? (variant.key === "sha" ? "hit" : variant.key)];
  const seatEffect = motions[timing?.seatMotion];
  const canvas = stage.querySelector(".motion-layer:not(.direction-layer, .backdrop-effects)");
  const ctx = canvas.getContext("2d");
  const lineCtx = stage.querySelector(".direction-layer")?.getContext("2d");
  const backdropCtx = stage.querySelector(".backdrop-effects")?.getContext("2d");
  const handImage = stage.querySelector(".battle-card");
  const { card, target, healthChange } = items[id];
  const zone = timing?.zone ?? zones[target] ?? zones.center;
  const demoOnly = !effect && variant.key !== "line";
  const loopTarget = id === "target";
  const drawnCards = id === "wuzhong" ? [
    createBattleCard("crossbow",false,{name:"诸葛连弩",card:["A","♣"]}),
    createBattleCard("sha",false,{name:"杀",card:["J","♣"]}),
  ] : [];
  ctx.clearRect(0,0,canvas.width,canvas.height);
  try {
    const effectSources = effect?.sources ?? (demoOnly ? [variant.thumb] : []);
    const [frames, seatFrames, directionSprite, links] = await Promise.all([
      Promise.all(effectSources.map(decode)),
      Promise.all((seatEffect?.sources ?? []).map(decode)),
      lineCtx ? decode(directionLineSprite) : null,
      id === "tiesuo" ? decode(chainLinksTexture) : null,
      card ? Promise.all([...handImage.querySelectorAll("img")].map(img => img.decode())) : null,
      Promise.all(drawnCards.flatMap(view => Array.from(view.querySelectorAll("img"),image => image.decode()))),
    ]);
    if (token !== playback) return;
    const sequence = card ? startCardCast(handImage) : null;
    const landTime = sequence && !reducedMotion.matches ? cardFlightMs : 0;
    const lineStart = landTime ? timing?.lineAt ?? landTime : 0;
    const effectStart = landTime ? timing?.effectAt ?? (lineCtx ? landTime + directionLineArrivalMs : 380) : 0;
    const fxTime = effect ? effect.count/effect.fps*1000 : variant.key === "line" ? 0 : 1350;
    const drawStart = effectStart + Math.min(drawLeadMs,fxTime);
    const resetDraw = drawnCards.length ? previewDrawTwo(handImage.parentElement,drawnCards,drawStart) : [];
    if (resetDraw.length) handImage.style.visibility = "hidden";
    const opponents = [...stage.querySelectorAll(".preview-seat-enemy")];
    const chainResult = !castPreview.chained;
    const chainSteps = links ? opponents.map((seat,i) => ({
      seat, time: effectStart + timing.chainAt + i * timing.chainGap,
    })) : [];
    const player = stage.querySelector(".preview-seat-player");
    const healthTargets = target === "self" ? [player] : healthChange > 0 ? [player, ...opponents] : opponents;
    const lines = lineCtx ? [{
      from:[canvas.width/2+30,522],
      to:(id === "taoyuan" ? healthTargets : opponents).map(seatCenter),
      time:lineStart,
    }] : [];
    if (id === "jiedao") lines.push({
      from:seatCenter(opponents[0]), to:[seatCenter(player)], time:effectStart+fxTime,
    });
    const seatInterval = timing?.seatGap ?? 255;
    const healthLead = timing?.healthAt ?? 125;
    const healthSteps = healthChange ? healthTargets.map((seat, i) => ({
      seat, time: effectStart + healthLead + i * seatInterval,
    })) : [];
    const seatZone = [0,0,...(timing?.seatSize ?? zone.slice(2))];
    const drawZone = id === "target"
      ? [opponents[0].offsetLeft + opponents[0].offsetWidth/2, opponents[0].offsetTop + opponents[0].offsetHeight/2 + 10, effect.width,effect.height]
      : zone;
    const mainStep = { surface: backdropCtx ?? ctx, effect, frames, zone: drawZone, time: effectStart, duration: fxTime };
    const drawSteps = timing?.perTarget
      ? opponents.map((seat,i) => ({ ...mainStep, zone: effectAtSeat(seat,seatZone), time: effectStart + i * seatInterval }))
      : [mainStep];
    if (seatEffect) {
      for (const [i,seat] of opponents.entries()) drawSteps.push({
        surface: ctx, effect: seatEffect, frames: seatFrames, zone: effectAtSeat(seat,seatZone),
        time: effectStart + timing.seatAt + i * seatInterval,
        duration: seatEffect.count / seatEffect.fps * 1000,
      });
    }
    const duration = Math.max(
      ...drawSteps.map(step => step.time + step.duration),
      ...lines.map(line => line.time + directionLineMs),
      resetDraw.length ? drawStart + drawStaggerMs + drawFlightMs : 0,
      healthSteps.length ? healthSteps.at(-1).time + 750 : 0,
      chainSteps.length ? chainSteps.at(-1).time + timing.chainFeedback : 0,
    );
    let landed = false;
    const restoreHealth = [];
    const chainTransitions = [];
    cleanReplay = () => {
      ctx.clearRect(0,0,canvas.width,canvas.height);
      sequence?.reset();
      for (const resetCard of resetDraw) resetCard();
      if (resetDraw.length) handImage.style.removeProperty("visibility");
      lineCtx?.clearRect(0,0,canvas.width,canvas.height);
      backdropCtx?.clearRect(0,0,canvas.width,canvas.height);
      for (const restore of restoreHealth) restore();
      for (const animation of chainTransitions) animation?.cancel();
      if (chainTransitions.length && chainTransitions.length < chainSteps.length) {
        for (const {seat} of chainSteps.slice(chainTransitions.length)) setSeatChainStatus(seat,chainResult);
      }
    };
    const start = performance.now();
    function tick(now) {
      if (token !== playback) return;
      const elapsed = Math.max(0,now-start);
      while (chainTransitions.length < chainSteps.length && elapsed >= chainSteps[chainTransitions.length].time) {
        const {seat} = chainSteps[chainTransitions.length];
        castPreview.chained = chainResult;
        chainTransitions.push(animateSeatChainStatus(seat,chainResult,timing.chainFeedback));
      }
      if (!loopTarget && elapsed >= duration) {
        if (resetDraw.length) {
          // Keep the resolved hand visible until the next preview starts.
          sequence.reset();
          ctx.clearRect(0,0,canvas.width,canvas.height);
          return;
        }
        cleanReplay?.();
        cleanReplay = null;
        return;
      }
      if (sequence && !landed && elapsed >= landTime) {
        sequence.land();
        landed = true;
      }
      while (restoreHealth.length < healthSteps.length && elapsed >= healthSteps[restoreHealth.length].time) {
        const { seat } = healthSteps[restoreHealth.length];
        restoreHealth.push(changeSeatHealth(seat, healthChange));
      }
      ctx.clearRect(0,0,canvas.width,canvas.height);
      backdropCtx?.clearRect(0,0,canvas.width,canvas.height);
      if (lineCtx) {
        lineCtx.clearRect(0,0,canvas.width,canvas.height);
        for (const {from,to,time} of lines) {
          const lineElapsed = elapsed - time;
          if (lineElapsed >= 0 && lineElapsed < directionLineMs) drawDirectionLines(lineCtx,directionSprite,from,to,lineElapsed);
        }
      }
      for (const step of drawSteps) {
        const fxElapsed = elapsed - step.time;
        if (fxElapsed < 0 || (!loopTarget && fxElapsed >= step.duration)) continue;
        const frameTime = loopTarget ? fxElapsed % step.duration : fxElapsed;
        const stillFrame = loopTarget ? .66 : .46;
        const ratio = reducedMotion.matches ? stillFrame : frameTime / step.duration;
        const drawZone = step.zone;
        if (step.effect) {
          drawAtlas(step.surface,step.effect,step.frames,ratio,drawZone);
        } else if (demoOnly) {
          const sprite = frames[0];
          ctx.globalAlpha = Math.min(1,ratio/.14,(1-ratio)/.28);
          const grow = .8+Math.min(1,ratio/.24)*.2;
          drawSprite(ctx,sprite,0,0,sprite.width,sprite.height,[drawZone[0],drawZone[1],drawZone[2]*grow,drawZone[3]*grow]);
          ctx.globalAlpha = 1;
        }
      }
      if (links) drawChainLinks(ctx,links,drawZone,elapsed - effectStart);
      if (!loopTarget || !reducedMotion.matches) activeFrame = requestAnimationFrame(tick);
    }
    activeFrame = requestAnimationFrame(tick);
  } catch {
    if (token === playback) announcement.textContent = "动效资源读取失败";
  }
}

addEventListener("resize",fit);
addEventListener("pointerdown",event => {
  if (preview && !event.target.closest(".battle-type")) closeTypeSelector(false);
});
addEventListener("keydown",event => {
  if (!preview) return;
  const menu = stage.querySelector(".type-options:not([hidden])");
  if (event.key === "Escape") { if (!closeTypeSelector()) closeBattle(); }
  else if (menu) {
    const active = document.activeElement;
    const forward = event.key === "ArrowDown";
    if (!forward && event.key !== "ArrowUp") return;
    const next = menu.contains(active)
      ? (forward ? active.nextElementSibling : active.previousElementSibling)
      : menu.querySelector('[aria-current="true"]');
    next?.focus();
  }
  else if (event.key === "ArrowLeft") shiftVariant(-1);
  else if (event.key === "ArrowRight") shiftVariant(1);
  else return;
  event.preventDefault();
});
fit();
showCatalog(0);
for (const src of [...motions.target.sources,...motions.hit.sources,...motions["sha-event"].sources,seatTextures+"empty-health.png",seatTextures+"yellow-health.png",directionLineSprite]) decode(src).catch(()=>{});
