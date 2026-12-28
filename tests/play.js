// Plays the game in a browser, on three phones and a computer. Run by run.py.
//   play.js speed   how long from a tap until the answer shows, with the delay of a phone network
//   play.js play    does everything work, and is everything where it was
const fs = require("fs"), path = require("path");
let playwright;
try { playwright = require("playwright"); } catch (e) {
  console.log("FAIL play: Playwright is not installed: npm install -g playwright && npx playwright install chromium");
  process.exit(1);
}
const { chromium, devices } = playwright;
const BASE = `http://localhost:${process.env.SHIMLAR_TEST_PORT || 8099}/`, PASSWORD = "secret-pass", OUT = path.join(__dirname, "out");
const PHONE_DELAY = 60; // ms
let good = 0, bad = 0;
const check = (name, ok, detail) => { if (ok) good++; else { bad++; console.log("FAIL", name, "|", detail === undefined ? "" : JSON.stringify(detail)); } };
const save = (name, data) => { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, name + ".json"), JSON.stringify(data, null, 1)); };

// Log out goes to the welcome page, and neither Back nor the login page brings the player back
async function logout(p, frame, file) {
  p.dialogs = [];
  const old = p.page.url(), session = await p.page.evaluate(() => ({ l: window.login, p: window.pword }));
  await p.press(frame, "input[value='Log out']");
  await p.page.waitForURL(BASE, { timeout: 8000 });
  check(`${p.tag}: Log out goes to the welcome page`, await p.page.locator("text=Mobile version").count() == 1, p.page.url());
  const after = await (await p.context.request.post(BASE + "cx.php", { form: session, headers: { Referer: BASE + "game.php" } })).text();
  check(`${p.tag}: Log out ends the session on the server`, session.p && after.split("<script").pop().includes("eX(92)"), after.slice(-100));
  const cookies = (await p.context.cookies()).filter(c => /^login/.test(c.name) && c.value);
  check(`${p.tag}: Log out forgets the login`, !cookies.length, cookies.map(c => c.name));
  await p.page.goBack({ timeout: 4000 }).catch(() => {});
  await p.page.waitForTimeout(700);
  check(`${p.tag}: Back does not log in again`, !await p.page.evaluate(() => window.login || window.pword) && !(await Promise.all(p.page.frames().map(f => f.locator("#chanbut").count()))).some(n => n));
  check(`${p.tag}: Log out: no popups`, !p.dialogs.length, p.dialogs);
  await p.open(file); await p.login();
  check(`${p.tag}: logging in after Log out`, await p.frame(frame).locator("input[value='Log out']").count() == 1);
}

class Player {
  constructor(browser, tag, options, name) { Object.assign(this, { browser, tag, options, name, dialogs: [] }); }
  async open(page = "game.php") {
    if (!this.page) {
      this.context = await this.browser.newContext(this.options);
      this.page = await this.context.newPage();
      this.page.setDefaultTimeout(8000);
      this.page.on("dialog", d => { this.dialogs.push(d.message()); d.accept(); });
      this.page.on("pageerror", e => check(`${this.tag}: script error`, false, e.message));
    }
    await this.page.goto(BASE + page);
    await this.frame("chat").waitForSelector("#btn_enter, #btn_submit");
    await this.page.waitForTimeout(400);
  }
  frame(name) { return this.page.frames().find(f => f.name() == name); }
  async press(frame, what) {
    const e = this.frame(frame).locator(what).first();
    // The panels get their height up to 0.2 seconds after they change (phoneFit): nobody taps what still moves.
    // "hasty" is for measuring and for tapping fast on purpose.
    if (this.options.hasTouch && !this.hasty) {
      await e.waitFor();
      for (let i = 0, was = ""; i < 20; i++) {
        const now = JSON.stringify(await e.boundingBox());
        if (now == was) break;
        was = now;
        await this.page.waitForTimeout(230);
      }
    }
    return this.options.hasTouch ? e.tap() : e.click();
  }
  // links work a moment after the click
  async until(test) { for (let i = 0; i < 40; i++) { if (await test()) return true; await this.page.waitForTimeout(75); } return false; }
  async text(frame, what = "body") { return (await this.frame(frame).innerText(what)).replace(/\s+/g, " "); }
  // press something and wait for the answer of the server to be drawn; the milliseconds it took
  async act(frame, what) {
    await this.page.evaluate(() => {
      if (!window.drawn) for (const n of ["upd_toiminta"]) {
        const old = window[n];
        window[n] = function () { const r = old.apply(this, arguments); window.drawn = performance.now(); return r; };
      }
      window.drawn = 0.1;
    });
    await this.frame(frame).locator(what).first().waitFor();
    const start = await this.page.evaluate(() => performance.now());
    await this.press(frame, what);
    await this.page.waitForFunction(() => window.drawn > 1, null, { polling: 10 });
    return await this.page.evaluate(() => window.drawn) - start;
  }
  // Some special enemies (160 to 179) send the player elsewhere when they die: take another one. New Fight is
  // locked for a moment after an answer.
  async other() {
    for (let i = 0; i < 30 && await this.page.evaluate(() => lastmon >= 160 && lastmon < 180); i++) {
      await this.page.waitForTimeout(650);
      await this.act("toiminta", "#nefb input");
    }
  }
  async fight() { const ms = await this.act("toiminta", "#nefb input"); await this.other(); return ms; }
  // some enemies survive the first hit
  async beat(button = "#btn_attack") {
    await this.act("toiminta", button);
    for (let i = 0; i < 20 && await this.frame("toiminta").locator(button).count(); i++) await this.act("toiminta", button);
  }
  async login() {
    await this.frame("chat").fill("[name=l]", this.name + "login");
    await this.frame("chat").fill("[name=p]", PASSWORD);
    await this.press("chat", "#btn_enter, #btn_submit");
    await this.frame("chat").waitForSelector("#chanbut");
    await this.page.waitForTimeout(900);
  }
  async fits(where) {
    for (const n of ["invent", "toiminta", "chat"]) {
      const f = this.frame(n);
      if (!f) continue;
      const r = await f.evaluate(() => [document.documentElement.scrollWidth, innerWidth, document.documentElement.scrollHeight, innerHeight]);
      check(`${this.tag}: ${n} fits (${where})`, !r[1] || r[0] <= r[1] && (!this.options.hasTouch || r[2] <= r[3] + 1), r);
    }
  }
  // where things are on the page: [left, top, width, height]
  async layout(what) {
    const all = {};
    for (const [name, frame, selector] of what) {
      const box = await this.frame(frame).locator(selector).first().boundingBox();
      all[name] = box && [box.x, box.y, box.width, box.height].map(Math.round);
    }
    return all;
  }
  shot(name) { fs.mkdirSync(OUT, { recursive: true }); return this.page.screenshot({ path: path.join(OUT, `${this.tag}-${name}.png`), fullPage: true }); }
}

// what the chat shows for each rank the server can store with a line (incz/send/nocmd.inc)
async function ranks(p, what) {
  const lines = [[0, ""], [3, ""], [4, ""], [10, " (Mod)"], [11, " (Mod)"], [17, " (Mod)"], [62, " (RP Mod)"], [63, " (RP Mod)"], [64, " (RP Mod)"], [12, " (Arch)"], [20, " (Arch)"]];
  const seen = await p.page.evaluate(types => {
    const was = top.chatmode, out = [];
    for (const mode of [0, 1, 2, 3]) for (const type of mode == 3 ? ["20"] : types) { // 3: somebody in a clan that is called 20
      top.chatmode = mode;
      const [names, texts, kinds] = [["chatnames", "chatgeneral", "chattype"], ["rolenames", "chatrole", "roletype"], ["salenames", "chatsale", "saletype"], ["clannames", "chatclan", "clantype"]][mode];
      top[names][0] = "Rank" + mode + type; top[texts][0] = "hi"; top[kinds][0] = type;
      top[["chatsize", "rolesize", "salesize", "clansize"][mode]] = 1;
      top.upd_chat();
      out.push(top.chat.chatstr.innerText.split("\n").find(l => l.startsWith("Rank" + mode + type + " ")));
    }
    top.chatmode = was; top.upd_chat(); return out;
  }, lines.map(l => l[0]));
  const want = [0, 1, 2].flatMap(mode => lines.map(([type, tag]) => `Rank${mode}${type}${tag} says: hi`)).concat("Rank320 says: hi");
  check(what + ": moderators and archwizards have their rank after their name", seen.join() == want.join(), seen.filter((l, i) => l != want[i]));
}

const LOGIN = [["name", "chat", "[name=l]"], ["password", "chat", "[name=p]"], ["enter", "chat", "#btn_enter"]];
const GAME = [["north", "toiminta", "[name=mN]"], ["south", "toiminta", "[name=mS]"], ["west", "toiminta", "[name=mW]"], ["east", "toiminta", "[name=mE]"],
  ["refresh", "toiminta", "input[value=Refresh]"], ["enemy", "toiminta", "select[name=k]"], ["new fight", "toiminta", "#nefb input"],
  ["say", "chat", "[name=target]"], ["send", "chat", "#btn_chat"], ["items", "invent", "a:has-text('Items')"]];

async function speed(browser) {
  const p = new Player(browser, "speed", { ...devices["Pixel 7"], deviceScaleFactor: 1 }, "Walkc"), results = {};
  await p.open();
  await p.open();
  const kept = await p.page.evaluate(() => performance.getEntriesByType("resource").filter(r => /script\.php/.test(r.name)).map(r => [r.transferSize, r.decodedBodySize]));
  check("the second visit does not load the scripts again", kept.length == 1 && kept[0][0] == 0 && kept[0][1] > 80000, kept);
  await p.login();
  p.hasty = true;
  const cdp = await p.context.newCDPSession(p.page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: PHONE_DELAY, downloadThroughput: 1e6, uploadThroughput: 5e5 });
  let requests = 0;
  p.page.on("request", r => { if (!/\/cx\.php|upd5/.test(r.url())) requests++; });
  const measure = async (name, times) => {
    times.sort((a, b) => a - b);
    results[name] = { ms: Math.round(times[times.length >> 1]), requests: Math.round(requests / times.length * 10) / 10 };
    requests = 0;
  };
  const many = async (n, f) => { const t = []; for (let i = 0; i < n; i++) { t.push(await f(i)); await p.page.waitForTimeout(300); } return t; };
  await measure("walk", await many(6, i => p.act("toiminta", `a:has(img[name=${i % 2 ? "mW" : "mE"}])`)));
  await measure("refresh", await many(5, () => p.act("toiminta", "input[value=Refresh]")));
  // slower than the pace of the fights, so what is left is the game's own time
  const fights = [], hits = [];
  for (let i = 0; i < 3; i++) {
    await p.page.waitForTimeout(1900); fights.push(await p.act("toiminta", "#nefb input"));
    const sofar = requests; await p.other(); requests = sofar;
    await p.page.waitForTimeout(1900); hits.push(await p.act("toiminta", i % 2 ? "#btn_cast" : "#btn_attack"));
  }
  requests /= 2;
  const each = requests;
  await measure("new fight", fights); requests = each;
  await measure("attack or cast", hits);
  check("walking and fighting: no popups", !p.dialogs.length, p.dialogs);
  save("browser", results);
}

async function side(p) {
  return p.frame("toiminta").evaluate(() => {
    const box = s => { const e = document.querySelector(s); return e && e.getBoundingClientRect(); };
    const n = box("#nefb input"), k = box("select[name=k]"), w = box("#btn_attack"), c = box("#btn_cast");
    return [n.left < k.left ? "left" : "right", w ? (w.left < c.left ? "left" : "right") : "", Math.abs(n.top - k.top) < 5];
  });
}
const same = (a, b) => JSON.stringify(a) == JSON.stringify(b);

async function play(browser) {
  const phone = name => ({ ...devices[name], deviceScaleFactor: 1 });
  const all = [new Player(browser, "pixel", phone("Pixel 7"), "Walkc"), new Player(browser, "iphone", phone("iPhone SE"), "Walka"),
    new Player(browser, "landscape", phone("Pixel 7 landscape"), "Walkb"), new Player(browser, "computer", { viewport: { width: 1280, height: 800 } }, "Walkd")];
  const layout = {};
  const each = f => Promise.all(all.map(p => f(p).catch(e => check(`${p.tag}: ${f.name}`, false, e.message.slice(0, 300)))));

  await each(async function lookAround(p) { // before anybody says anything: the chat has a height too
    await p.open();
    layout[p.tag] = { login: await p.layout(LOGIN) };
    await p.shot("login"); await p.fits("login");
    await p.login();
    layout[p.tag].game = await p.layout(GAME);
    await p.shot("game"); await p.fits("game");
  });
  // a narrow phone, such as a Galaxy S: what belongs together stands in one row, and nothing moves when walking
  const small = new Player(browser, "small", { ...phone("Pixel 7"), viewport: { width: 360, height: 643 }, screen: { width: 360, height: 780 } }, "Richie");
  await (async p => {
    await p.open(); await p.login();
    layout.small = { game: await p.layout(GAME) };
    await p.shot("game"); await p.fits("game");
  })(small).catch(e => check("small", false, e.message.slice(0, 300)));
  save("layout", layout);
  const smallPhone = async p => {
    const row = async (what, frame, ...all) => {
      const at = await Promise.all(all.map(async s => { const b = await p.frame(frame).locator(s).first().boundingBox(); return b && Math.round(b.y + b.height / 2); }));
      check(`small: ${what} in one row`, at.every(y => y && Math.abs(y - at[0]) < 8), at);
    };
    await row("the menu", "invent", "a:text-is('Items')", "a:text-is('Commands')");
    check("small: a link to the updates", await p.frame("chat").locator("a:text-is('Updates')").isVisible());
    await row("New Fight", "toiminta", "select[name=k]", "#nefb input");
    await row("Log out and the name", "invent", ".out", ".who");
    const signs = async () => JSON.stringify(await p.layout(GAME.slice(0, 4))), before = await signs();
    for (const [here, name, ...rows] of [
      [4, "bank", ["input[name=k]", "select[name=a]", "input[value=OK]"], ["input[name=m]", "input[value=Transfer]"]],
      [2, "shop", ["select[name=m]", "input[value=Buy]", "input[value=Examine]"], ["form[name=sellitems] select", "input[value=Sell]"]],
      [1, "shrine", ["select[name=k]", "input[value^=Teleport]"]],
      [3, "tower", ["select[name=m]", "input[value='Buy Spell']"], ["input[name=k]", "input[value^=Find]"]]]) {
      await p.page.evaluate(h => { stuff_here = h; upd_toiminta(); }, here);
      await p.page.waitForTimeout(350);
      for (const r of rows) await row(`${name}, ${r[0]}`, "toiminta", ...r);
      check(`small: ${name}: the signs stay where they were`, before == await signs(), [before, await signs()]);
      await p.fits(name); await p.shot(name);
    }
    // the enemy that was chosen stays chosen, until the next zone
    const foe = () => p.frame("toiminta").evaluate(() => document.forms.stuph.k.selectedIndex);
    const at = async (x, y) => { await p.page.evaluate(([x, y]) => { mform("m", y > 1 ? 1 : 2, 0, 0); }, [x, y]); await p.page.waitForTimeout(1300); };
    await p.page.evaluate(() => { stuff_here = 0; upd_toiminta(); });
    check("small: the first enemy at first", await foe() == 0, await foe());
    await p.frame("toiminta").selectOption("select[name=k]", { index: 3 });
    await p.act("toiminta", "input[value=Refresh]"); check("small: Refresh keeps the enemy", await foe() == 3, await foe());
    await at(1, 2); await at(1, 1); check("small: walking keeps the enemy", await foe() == 3, await foe());
    await p.page.evaluate(() => mform("rf", 0, 0, 0)); await p.page.waitForTimeout(1300);
    await p.page.evaluate(() => mform("b", 0, 0, 0)); await p.page.waitForTimeout(1300);
    check("small: the bank keeps the enemy", await foe() == 3, await foe());
    await p.fight(); await p.beat();
    await p.open(); await p.login(); check("small: the enemy is kept after logging in again", await foe() == 3, await foe());
    // a fight on one screen: nothing scrolls, nothing moves, and the boxes with one choice are gone
    await p.act("toiminta", "input[value=Refresh]").catch(() => p.page.evaluate(() => { stuff_here = 0; upd_toiminta(); }));
    const where = async () => { await p.page.waitForTimeout(500); return JSON.stringify([await p.page.evaluate(() => scrollY), (await p.layout(GAME.slice(7, 9))).say]); };
    const idle = await where();
    await p.fight(); check("small: New Fight moves nothing", idle == await where(), [idle, await where()]);
    await row("the attacks", "toiminta", "#btn_attack", "#btn_cast");
    await p.beat(); check("small: a hit moves nothing", idle == await where(), [idle, await where()]);
    const chat = await p.frame("chat").locator("#chatstr").boundingBox();
    check("small: the chat is on the first screen", chat.y + 80 < 643, chat);
    check("small: the cursor stays out of the chat", await p.frame("chat").evaluate(() => document.activeElement.name != "target"));
  };

  // every Examine button: the shop (to buy, own), the magic tower and the trade window (own, offered)
  await each(async function examine(p) {
    await p.page.evaluate(() => {
      window.before = [stuff_here, invlist, tid, trader, titem, tprice];
      invlist = Array(30).fill(0); invlist[25] = 1030000; invlist[26] = 5; invlist[27] = 41050000; // a sword, a gem, an accessory
      tid = [7, 0]; trader = ["Archibald Longfellow", ""]; titem = [10040000, 0]; tprice = [123456789, 0];
    });
    for (const [what, here, form, pick, answer] of [
      ["to buy", 2, "buyitems", null, /This sword has 1 empty socket.*Shop pays 25\. IC: 0/],
      ["own sword", 2, "sellitems", "25", /This sword has 1 empty socket.*IC: 3.*STR needed: 600/],
      ["own gem", 2, "sellitems", "26", /Grade 1 .*Shop pays 10,?000/],
      ["own accessory", 2, "sellitems", "27", /Accessory/],
      ["a spell", 3, "buyspells", null, /This fire has 1 empty socket/],
      ["to offer", 6, "market1", "25", /This sword.*IC: 3/],
      ["offered", 6, "market2", null, /This shield.*IC: 4/]]) {
      await p.page.evaluate(h => { stuff_here = h; upd_toiminta(); }, here);
      if (pick) await p.frame("toiminta").evaluate(([f, v]) => { document.forms[f].k.value = v; }, [form, pick]);
      const n = await p.frame("toiminta").evaluate(f => { // the button may be outside of its form in the page
        const all = [...document.querySelectorAll("input[value=Examine]")]; return all.findIndex(b => b.form == document.forms[f]); }, form);
      check(`${p.tag}: Examine ${what}: there is a button`, n >= 0, n);
      if (n >= 0) await p.press("toiminta", `input[value=Examine] >> nth=${n}`);
      const shown = p.frame("toiminta").locator("#act_bstuff");
      const ok = await p.until(async () => answer.test((await shown.innerText()).replace(/\s+/g, " ")));
      const box = await shown.boundingBox();
      check(`${p.tag}: Examine ${what}`, ok && box && box.height > 5, [await shown.innerText(), box]);
    }
    await p.page.waitForTimeout(500); await p.fits("a long offer"); await p.shot("examine");
    await p.page.evaluate(() => { [stuff_here, invlist, tid, trader, titem, tprice] = window.before; upd_toiminta(); setHtml(toiminta.act_bstuff, ""); });
  });

  await each(async function fightAndSettings(p) {
    check(`${p.tag}: New Fight on the right at first`, same(await side(p), ["right", "", true]), await side(p));
    await p.fight();
    check(`${p.tag}: Use Weapon on the left at first`, same(await side(p), ["right", "left", true]), await side(p));
    const choose = (row, to) => p.press("invent", `tr:has-text("${row}") >> input[value="${to}"]`);
    const chosen = () => p.frame("invent").evaluate(() => [...document.querySelectorAll(".choice .on")].map(b => b.value).join());
    // the background of the three panels, and the colour of the dropdown with the enemies
    const look = () => p.page.evaluate(() => {
      const see = n => window[n].getComputedStyle(window[n].document.body), box = toiminta.document.forms.stuph && toiminta.document.forms.stuph.k;
      return [...["invent", "toiminta", "chat"].map(n => see(n).backgroundImage == "none" ? see(n).backgroundColor : "pattern"), box && toiminta.getComputedStyle(box).backgroundColor];
    });
    const black = "rgb(0, 0, 0)", dark = [black, black, black, black], light = ["pattern", "pattern", "pattern", "rgb(221, 221, 221)"];
    await p.press("invent", "a:has-text('Settings')");
    check(`${p.tag}: Settings at first`, await p.until(async () => await chosen() == "Left,Right,Off"), await chosen());
    check(`${p.tag}: Dark Mode is off at first`, same(await look(), light), await look());
    await choose("Use Weapon", "Right");
    await p.until(async () => (await side(p))[1] == "right");
    await choose("New Fight", "Left");
    check(`${p.tag}: buttons change sides in a fight`, await p.until(async () => same(await side(p), ["left", "right", true])), await side(p));
    await p.shot("settings"); await p.fits("settings");
    await choose("Dark Mode", "On");
    check(`${p.tag}: Dark Mode is black at once`, same(await look(), dark), await look());
    // the chat box is black too: in the computer version a line shows where it ends
    const edge = await p.frame("chat").evaluate(() => { const s = getComputedStyle(document.querySelector("TD.chat")); return `${s.borderBottomWidth} ${s.borderBottomStyle} ${s.borderBottomColor}`; });
    check(`${p.tag}: Dark Mode: a line under the chat`, p.options.hasTouch || edge == "1px solid rgb(153, 153, 153)", edge);
    const line = await p.frame("toiminta").evaluate(() => { return [...new Set([...document.forms.stuph.k.options].flatMap(o => [getComputedStyle(o).color, getComputedStyle(o).backgroundColor]))]; });
    check(`${p.tag}: Dark Mode: the lines of an open list are light on black`, same(line, ["rgb(238, 238, 238)", black]), line);
    check(`${p.tag}: Settings show the choice`, await chosen() == "Right,Left,On", await chosen());
    await p.page.waitForTimeout(300); await p.shot("dark"); await p.fits("dark");
    await p.beat("#btn_cast");
    check(`${p.tag}: a spell hits`, /You attack .*enemy for/.test(await p.text("toiminta", "#act_bstuff")), await p.text("toiminta", "#act_bstuff"));
    await p.page.waitForTimeout(700); // New Fight is locked for a moment
    await p.fight();
    await p.beat();
    check(`${p.tag}: a weapon hits`, /You attack .*enemy for/.test(await p.text("toiminta", "#act_bstuff")), await p.text("toiminta", "#act_bstuff"));
    await p.shot("fight"); await p.fits("fight");
    check(`${p.tag}: Dark Mode stays in a fight`, same(await look(), dark), await look());
    await p.act("toiminta", "input[value=Refresh]"); await p.page.waitForTimeout(600);
    await p.act("toiminta", "a:has(img[name=mS])"); // to the next square
    check(`${p.tag}: Dark Mode stays while walking`, same(await look(), dark), await look());
    await p.open(); await p.login();
    check(`${p.tag}: Dark Mode stays after logging in again`, same((await look()).slice(0, 3), dark.slice(0, 3)), await look());
    await p.press("invent", "a:has-text('Settings')");
    await choose("Dark Mode", "Off");
    check(`${p.tag}: Dark Mode off brings the pattern back`, same((await look()).slice(0, 3), light.slice(0, 3)), await look());
    await p.page.evaluate(() => mform("m", 1, 0, 0)); await p.page.waitForTimeout(1300); // back to where it was

    await p.press("invent", "a:has-text('Items')");
    check(`${p.tag}: items`, await p.until(async () => /Right Hand:/.test(await p.text("invent"))));
    await p.page.waitForTimeout(300); await p.fits("items");

    // the Zone Map with the odds: for a zone without drops, with gems, with shadow items, and the Lair of Temptation
    const zone = { pixel: 1, iphone: 1, landscape: 3, computer: 1 }[p.tag];
    check(`${p.tag}: the server sends max_gem`, await p.page.evaluate(() => max_gem) == zone, await p.page.evaluate(() => max_gem));
    await p.page.evaluate(() => { window.wild = [loc_zone, zkoko]; if (loc_zone == 10) { loc_zone = 0; zkoko = 5; } statmod(3); }); // The Wilderness has no map
    await p.page.waitForTimeout(500); await p.fits("zone map"); await p.shot("zonemap");
    const odds = await p.page.evaluate(() => {
      const was = [max_gem, tstatus], out = [];
      for (tstatus of [0, 1]) for (max_gem of [0, 1, 2, 7]) { upd_stats(); out.push(invent.document.getElementById("zonedrops").innerText.replace(/\s+/g, " ").match(/Gem: (.*) Bonuses/)[1]); }
      [max_gem, tstatus] = was; [loc_zone, zkoko] = window.wild; statmod(1); return out;
    });
    check(`${p.tag}: the odds on the Zone Map`, same(odds, ["none Shadow item: none", "1 in 500 Gem stars: * 100% Shadow item: none",
      "1 in 500 Gem stars: * 75%, ** 25% Shadow item: 1 in 2,500", "1 in 500 Gem stars: * 100% Shadow item: 1 in 1,250", "none Shadow item: none",
      ...["none", "1 in 1,000", "1 in 500"].map(s => "1 in 200 Gem stars: one more than a gem you wear, or * Shadow item: " + s)]), odds);

    // right after a fight: Send must not stay locked until the chat is read again
    await p.frame("chat").fill("[name=target]", "hello from " + p.tag);
    await p.press("chat", "#btn_chat");
    await p.frame("chat").locator(`#chatstr:has-text("hello from ${p.tag}")`).waitFor();
    const before = await p.text("toiminta");
    await p.frame("chat").evaluate(() => document.activeElement.blur());
    await p.act("toiminta", "a:has(img[name=mE])");
    check(`${p.tag}: walk`, before.slice(0, 20) != (await p.text("toiminta")).slice(0, 20));
    if (p.tag == "computer") check("computer: the cursor is in the chat after an action", await p.frame("chat").evaluate(() => document.activeElement.name == "target"));

    await p.open(p.tag == "computer" ? "gamenobg.php" : "game.php"); await p.login();
    check(`${p.tag}: the choice is kept`, (await side(p))[0] == "left", await side(p));
    check(`${p.tag}: no popups`, !p.dialogs.length, p.dialogs);
  });

  await Promise.all([
    smallPhone(small),
    (async () => { // a double tap on New Fight must not skip the enemy
      const p = all[0];
      for (const gap of [80, 250]) {
        const box = await p.frame("toiminta").locator("#nefb input").boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
        await p.page.evaluate(() => window.scrollTo(0, 0));
        await p.page.waitForTimeout(2000);
        let asked = 0;
        const count = r => { if (/battle4/.test(r.url())) asked++; };
        p.page.on("request", count);
        await p.page.touchscreen.tap(x, y); await p.page.waitForTimeout(gap); await p.page.touchscreen.tap(x, y);
        await p.page.waitForTimeout(2200);
        p.page.off("request", count);
        check(`double tap on New Fight after ${gap} ms is one fight`, asked == 1, asked);
        await p.other(); await p.beat(); await p.page.waitForTimeout(800);
      }
    })(),
    ...[all[1], all[3]].map(async p => { // an enemy that waits can be attacked, or left for nothing
      const attacks = () => p.frame("toiminta").locator("#btn_attack").count(), money = () => p.page.evaluate(() => window.gold);
      const waits = async what => {
        check(`${p.tag}: ${what}: the enemy can still be attacked`, await p.until(async () => await attacks() == 1));
        check(`${p.tag}: ${what}: its name`, /You aim for An? \w/.test(await p.text("toiminta", "#act_bstuff")), await p.text("toiminta", "#act_bstuff"));
      };
      const gold = await money(), place = () => p.page.evaluate(() => [loc_zone, loc_x, loc_y].join());
      const start = await place();
      p.dialogs = [];
      await p.fight();
      await p.act("toiminta", "input[value=Refresh]"); await waits("Refresh");
      await p.open(); await p.login(); await waits("loading the page again");
      await p.fight(); await waits("New Fight again");
      check(`${p.tag}: New Fight again costs nothing`, gold > 0 && gold == await money(), [gold, await money()]);
      await p.act("toiminta", "a:has(img[name=mN])");
      check(`${p.tag}: walking away leaves the enemy`, start != await place() && await attacks() == 0, await place());
      check(`${p.tag}: walking away costs nothing`, gold == await money(), [gold, await money()]);
      await p.act("toiminta", "input[value=Refresh]"); check(`${p.tag}: the enemy stays behind`, await attacks() == 0);
      check(`${p.tag}: leaving an enemy: no popups`, !p.dialogs.length, p.dialogs);
      await logout(p, "invent", "game.php");
    }),
    (async () => { // walking faster than the answers come
      const p = all[2];
      p.hasty = true;
      for (let i = 0; i < 6; i++) { await p.press("toiminta", "a:has(img[name=mW])").catch(() => {}); await p.page.waitForTimeout(150); }
      check("quick steps: no popups", !p.dialogs.length, p.dialogs);
    })(),
    (async () => { // a new player
      const p = new Player(browser, "new player", phone("iPhone SE"), "Phoney");
      await p.open();
      await p.press("chat", "text=Create a Character");
      for (const [k, v] of Object.entries({ newlogin: "Phoneylogin", newpw: PASSWORD, newpw2: PASSWORD, newpl: "Phoney", maili: "a@example.com" }))
        await p.frame("chat").fill(`[name=${k}]`, v);
      await p.press("chat", "#btn_create");
      await p.frame("toiminta").locator("text=created successfully").waitFor();
      await p.press("chat", "text=Log In");
      await p.login();
      check("new player: starts at level 1", /level 1 .*Gold: 100 /.test(await p.text("invent")), await p.text("invent"));
      // a new level: the stats are always in the same place
      const orders = new Set();
      for (let i = 0; i < 8; i++) {
        await p.page.evaluate(() => { freelvl = 1; stuff_here = 0; upd_toiminta(); upd_level(); });
        orders.add((await p.frame("toiminta").locator("a:text-matches('^\\\\+[A-Z]+\\\\+$')").allInnerTexts()).join(" "));
      }
      check("new player: the stats stay in the same order", same([...orders], ["+STR+ +DEX+ +NTL+ +WIS+ +VIT+ +ALL+"]), [...orders]);
      await p.page.waitForTimeout(350); await p.fits("new level"); await p.shot("level");
      await p.page.evaluate(() => { freelvl = 0; upd_level(); });
      // the bank too, with Deposit All chosen
      const menus = new Set();
      for (let i = 0; i < 8; i++) {
        await p.page.evaluate(() => { stuff_here = 4; upd_toiminta(); });
        menus.add(await p.frame("toiminta").locator("select[name=a]").evaluate(e => [e.value, ...[...e.options].map(o => o.text)].join()));
      }
      check("new player: the bank menu stays in the same order", same([...menus], ["b2,Deposit All,Deposit,Withdraw,Withdraw All"]), [...menus]);
      // what the special squares show
      for (const [here, what] of [[1, "Shrine"], [3, "Magic Tower"], [4, "Bank"], [5, "Academy"]]) {
        await p.page.evaluate(h => { stuff_here = h; upd_toiminta(); }, here);
        await p.page.waitForTimeout(350);
        check(`new player: ${what}`, (await p.text("toiminta")).includes(what)); await p.fits(what);
      }
    })(),
    ...[["phone", phone("iPhone SE"), "Mobile", "computer"], ["computer", { viewport: { width: 1280, height: 800 } }, "Computer", "mobile"]].map(async ([what, options, first, other]) => {
      // the version: chosen on the welcome page, changed on the login page, and remembered
      const page = await (await browser.newContext(options)).newPage(), at = async () => await page.evaluate(() => MOBILE) ? "mobile" : "computer";
      page.setDefaultTimeout(8000);
      page.on("pageerror", e => check(`version, ${what}: script error`, false, e.message));
      const same = first.toLowerCase();
      await page.goto(BASE + "game.php"); check(`version, ${what}: the one for the screen at first`, await at() == same);
      await page.goto(BASE);
      const links = await page.evaluate(() => [...document.querySelectorAll("a[href], audio, img")].map(e => e.href || e.src));
      const dead = (await Promise.all(links.map(async l => l.startsWith(BASE) && (await page.request.get(l)).ok() ? 0 : l))).filter(l => l);
      check(`welcome page, ${what}: every link works`, links.length >= 11 && !dead.length, [links.length, dead]);
      check(`welcome page, ${what}: the theme can be played`, await page.evaluate(() => new Promise(r => {
        const a = document.querySelector("audio"); a.onloadedmetadata = () => r(a.duration > 60); a.onerror = () => r(false); a.preload = "metadata"; a.load(); setTimeout(() => r(false), 5000); })));
      check(`welcome page, ${what}: fits`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.screenshot({ path: path.join(OUT, `welcome-${what}.png`), fullPage: true });
      await page.click(`text=${first} version`); await page.waitForURL(/view=/);
      check(`version, ${what}: chosen on the welcome page`, await at() == same);
      await page.frameLocator("#f_chat").locator(`text=Go to the ${other} version`).click(); await page.waitForURL(new RegExp("view=" + other));
      check(`version, ${what}: changed on the login page`, await at() == other);
      for (const file of ["game.php", "gamenobg.php", "justchat.php"]) {
        await page.goto(BASE + file); await page.waitForTimeout(300);
        check(`version, ${what}: ${file} remembers it`, await at() == other);
        const styles = await page.frame("chat").evaluate(() => [...document.styleSheets].some(s => /phone\.css/.test(s.href)));
        check(`version, ${what}: ${file} has the styles of it`, styles == (other == "mobile"));
      }
    }),
    (async () => { // a tablet gets the computer version, but the cursor in the chat would open its keyboard
      const p = new Player(browser, "tablet", phone("Galaxy Tab S4 landscape"), "Zappa");
      await p.open(); await p.login();
      check("tablet: the computer version", !await p.page.evaluate(() => MOBILE));
      const cursor = () => p.frame("chat").evaluate(() => document.activeElement.name == "target");
      await p.frame("chat").evaluate(() => document.activeElement.blur());
      for (const [here, what, button] of [[4, "bank", "input[value=OK]"], [2, "shop", "input[value=Buy]"]]) {
        await p.page.evaluate(h => { stuff_here = h; upd_toiminta(); }, here);
        await p.act("toiminta", button);
        check(`tablet: ${what}: the cursor stays out of the chat`, !await cursor());
        await p.page.waitForTimeout(1000); // one action at a time
      }
      check("tablet: no popups", !p.dialogs.length, p.dialogs);
    })(),
    (async () => { // chat while fighting; who only chats sees it soon, and stays where he reads
      const p = new Player(browser, "chat", phone("Pixel 7"), "Chatty"), other = new Player(browser, "chat, other", { viewport: { width: 1280, height: 800 } }, "Listen");
      await p.open(); await p.login(); await other.open(); await other.login();
      const chat = p.frame("chat"), say = chat.locator("[name=target]"), send = chat.locator("#btn_chat");
      const sees = (who, text) => who.frame("chat").locator(`#chatstr:has-text("${text}")`).waitFor({ timeout: 6000 }).then(() => true, () => false);
      await p.fight();
      // the second action waits for its turn on the server
      const life = p.act("toiminta", "#btn_attack");
      await p.until(async () => await p.frame("toiminta").locator("#btn_attack").isDisabled());
      await p.shot("waiting");
      check("chat: the attack is under way", await p.frame("toiminta").locator("#btn_attack").isDisabled());
      check("chat: one hit at a time", await p.frame("toiminta").locator("#btn_cast").isDisabled());
      check("chat: Send works while a fight is under way", await send.isEnabled());
      check("chat: a locked button looks locked", await p.frame("toiminta").locator("#btn_attack").evaluate(e => !e.disabled || getComputedStyle(e).opacity < 0.6));
      await say.fill("said in a fight"); await say.press("Enter");
      check("chat: the box is free at once", await say.inputValue() == "", await say.inputValue());
      await say.fill("typed meanwhile");
      check("chat: Enter sends it", await sees(p, "said in a fight"));
      const start = Date.now();
      check("chat: others see it within seconds", await sees(other, "said in a fight") && Date.now() - start < 4500, Date.now() - start);
      check("chat: the answer leaves the next line alone", await say.inputValue() == "typed meanwhile", await say.inputValue());
      check("chat: the fight goes on", await life.then(() => true, () => false) && /You attack .*enemy for/.test(await p.text("toiminta", "#act_bstuff")), await p.text("toiminta", "#act_bstuff"));
      await other.frame("chat").fill("[name=target]", "typing"); const steps = await other.page.evaluate(() => history.length);
      await other.page.waitForTimeout(7000);
      check("chat: reading adds no steps for Back", steps == await other.page.evaluate(() => history.length), steps);
      check("chat: reading leaves the box alone", await other.frame("chat").inputValue("[name=target]") == "typing");
      const at = await p.page.evaluate(() => {
        const box = top.chat.chatstr, line = n => "line " + n + "<br>";
        let all = ""; for (let i = 0; i < 40; i++) all += line(i);
        showChat(box, all); box.scrollTop = 200; const was = box.scrollHeight - box.scrollTop;
        showChat(box, line("new") + all); return [was, box.scrollHeight - box.scrollTop, box.scrollTop];
      });
      await ranks(p, "chat");
      check("chat: who reads older lines stays there", at[2] > 200 && Math.abs(at[0] - at[1]) < 2, at);
      check("chat: no popups", !p.dialogs.length && !other.dialogs.length, p.dialogs.concat(other.dialogs));
    })(),
    (async () => { // the page with only the chat
      const p = new Player(browser, "just chat", phone("iPhone SE"), "Victor");
      await p.open("justchat.php"); await p.login(); await p.fits("chat");
      check("just chat: buttons", await p.frame("chat").locator("#chanbut input").count() >= 4);
      await p.frame("chat").fill("[name=target]", "hello from just chat"); await p.press("chat", "#btn_chat");
      check("just chat: a message", await p.frame("chat").locator('#chatstr:has-text("hello from just chat")').waitFor().then(() => true, () => false));
      await ranks(p, "just chat");
      check("just chat: a link to the updates", await p.frame("chat").locator("a:text-is('Updates')").isVisible());
      await logout(p, "chat", "justchat.php");
    })(),
  ].map(t => t.catch(e => check("play", false, e.message.slice(0, 300)))));
}

(async () => {
  const browser = await chromium.launch();
  const what = process.argv[2] || "play";
  await (what == "speed" ? speed : play)(browser);
  await browser.close();
  console.log(`${what == "speed" ? "browser speed" : "play"}: ${good} checks passed, ${bad} failed`);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log("FAIL", e.message.slice(0, 400)); process.exit(1); });
