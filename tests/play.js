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

class Player {
  constructor(browser, tag, options, name) { Object.assign(this, { browser, tag, options, name, dialogs: [] }); }
  async open(page = "game.php") {
    if (!this.page) {
      this.context = await this.browser.newContext(this.options);
      this.page = await this.context.newPage();
      this.page.setDefaultTimeout(8000);
      this.page.on("dialog", d => { this.dialogs.push(d.message()); this.refuse ? d.dismiss() : d.accept(); });
      this.page.on("pageerror", e => check(`${this.tag}: script error`, false, e.message));
    }
    await this.page.goto(BASE + page);
    await this.frame("chat").waitForSelector("#btn_enter, #btn_submit");
    await this.page.waitForTimeout(400);
  }
  frame(name) { return this.page.frames().find(f => f.name() == name); }
  press(frame, what) { const e = this.frame(frame).locator(what).first(); return this.options.hasTouch ? e.tap() : e.click(); }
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
  // some enemies survive the first hit, and then there is no way to walk on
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

const LOGIN = [["name", "chat", "[name=l]"], ["password", "chat", "[name=p]"], ["enter", "chat", "#btn_enter"]];
const GAME = [["north", "toiminta", "[name=mN]"], ["south", "toiminta", "[name=mS]"], ["west", "toiminta", "[name=mW]"], ["east", "toiminta", "[name=mE]"],
  ["refresh", "toiminta", "input[value=Refresh]"], ["enemy", "toiminta", "select[name=k]"], ["new fight", "toiminta", "#nefb input"],
  ["say", "chat", "[name=target]"], ["send", "chat", "#btn_chat"], ["items", "invent", "a:has-text('Items')"]];

async function speed(browser) {
  const p = new Player(browser, "speed", { ...devices["Pixel 7"], deviceScaleFactor: 1 }, "Walkc"), results = {};
  await p.open();
  await p.login();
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
    await row("New Fight", "toiminta", "select[name=k]", "#nefb input");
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
    // New Fight before a hit costs all gold in hand: it asks first
    await p.act("toiminta", "#nefb input"); await p.page.waitForTimeout(1900);
    p.dialogs = []; await p.act("toiminta", "#btn_attack"); await p.page.waitForTimeout(700);
    for (let i = 0; i < 9 && await p.frame("toiminta").locator("#btn_attack").count(); i++) await p.act("toiminta", "#btn_attack");
    await p.page.waitForTimeout(700); await p.act("toiminta", "#nefb input"); await p.page.waitForTimeout(700);
    const gold = await p.page.evaluate(() => window.gold);
    check("small: New Fight after a win does not ask", !p.dialogs.length && gold > 0, [p.dialogs, gold]);
    p.refuse = true; await p.press("toiminta", "#nefb input"); await p.page.waitForTimeout(2200);
    check("small: New Fight asks before it takes the gold", p.dialogs.length == 1 && /all your gold/.test(p.dialogs[0]), p.dialogs);
    check("small: No keeps the gold and the enemy", gold == await p.page.evaluate(() => window.gold) && await p.frame("toiminta").locator("#btn_attack:enabled").count() == 1);
    check("small: No gives the buttons back", await p.frame("toiminta").locator("#nefb input:enabled").count() == 1 && await p.frame("chat").locator("#btn_chat:enabled").count() == 1);
    p.refuse = false; await p.act("toiminta", "#nefb input"); await p.page.waitForTimeout(300);
    check("small: Yes costs the gold, as in 2007", 0 == await p.page.evaluate(() => window.gold), await p.page.evaluate(() => window.gold));
    p.dialogs = []; await p.beat();
    await p.open(); await p.login(); check("small: the enemy is kept after logging in again", await foe() == 3, await foe());
    // a fight on one screen: nothing scrolls, nothing moves, and the boxes with one choice are gone
    await p.act("toiminta", "input[value=Refresh]").catch(() => p.page.evaluate(() => { stuff_here = 0; upd_toiminta(); }));
    const where = async () => { await p.page.waitForTimeout(500); return JSON.stringify([await p.page.evaluate(() => scrollY), (await p.layout(GAME.slice(7, 9))).say]); };
    const idle = await where();
    await p.act("toiminta", "#nefb input"); check("small: New Fight moves nothing", idle == await where(), [idle, await where()]);
    await row("the attacks", "toiminta", "#btn_attack", "#btn_cast");
    await p.beat(); check("small: a hit moves nothing", idle == await where(), [idle, await where()]);
    const chat = await p.frame("chat").locator("#chatstr").boundingBox();
    check("small: the chat is on the first screen", chat.y + 80 < 643, chat);
    check("small: the cursor stays out of the chat", await p.frame("chat").evaluate(() => document.activeElement.name != "target"));
  };

  await each(async function fightAndSettings(p) {
    check(`${p.tag}: New Fight on the right at first`, same(await side(p), ["right", "", true]), await side(p));
    await p.act("toiminta", "#nefb input");
    check(`${p.tag}: Use Weapon on the left at first`, same(await side(p), ["right", "left", true]), await side(p));
    const choose = (row, to) => p.press("invent", `tr:has-text("${row}") >> a:text-is("${to}")`);
    await p.press("invent", "a:has-text('Settings')");
    await p.page.waitForTimeout(400); // the panel grows, and the rows move
    await choose("Use Weapon", "Right");
    await p.until(async () => (await side(p))[1] == "right");
    await choose("New Fight", "Left");
    check(`${p.tag}: buttons change sides in a fight`, await p.until(async () => same(await side(p), ["left", "right", true])), await side(p));
    await p.shot("settings"); await p.fits("settings");
    await p.beat("#btn_cast");
    check(`${p.tag}: a spell hits`, /You attack .*enemy for/.test(await p.text("toiminta", "#act_bstuff")), await p.text("toiminta", "#act_bstuff"));
    await p.page.waitForTimeout(700); // New Fight is locked for a moment
    await p.act("toiminta", "#nefb input");
    await p.beat();
    check(`${p.tag}: a weapon hits`, /You attack .*enemy for/.test(await p.text("toiminta", "#act_bstuff")), await p.text("toiminta", "#act_bstuff"));
    await p.shot("fight"); await p.fits("fight");

    await p.press("invent", "a:has-text('Items')");
    check(`${p.tag}: items`, await p.until(async () => /Right Hand:/.test(await p.text("invent"))));
    await p.page.waitForTimeout(300); await p.fits("items");

    // right after a fight: Send must not stay locked until the chat is read again
    await p.frame("chat").fill("[name=target]", "hello from " + p.tag);
    await p.press("chat", "#btn_chat");
    await p.frame("chat").locator(`#chatstr:has-text("hello from ${p.tag}")`).waitFor();
    const before = await p.text("toiminta");
    await p.act("toiminta", "a:has(img[name=mE])");
    check(`${p.tag}: walk`, before.slice(0, 20) != (await p.text("toiminta")).slice(0, 20));

    await p.open(p.tag == "computer" ? "gamenobg.php" : "game.php"); await p.login();
    check(`${p.tag}: the choice is kept`, (await side(p))[0] == "left", await side(p));
    check(`${p.tag}: no popups`, !p.dialogs.length, p.dialogs);
  });

  await Promise.all([
    smallPhone(small),
    (async () => { // a double tap on New Fight must not cost the gold in hand
      const p = all[0];
      for (const gap of [80, 250]) {
        const box = await p.frame("toiminta").locator("#nefb input").boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
        await p.page.evaluate(() => window.scrollTo(0, 0));
        await p.page.waitForTimeout(2000);
        const gold = await p.page.evaluate(() => window.gold);
        await p.page.touchscreen.tap(x, y); await p.page.waitForTimeout(gap); await p.page.touchscreen.tap(x, y);
        await p.page.waitForTimeout(2200);
        check(`double tap on New Fight after ${gap} ms keeps the gold`, gold > 0 && gold == await p.page.evaluate(() => window.gold), gold);
        await p.beat(); await p.page.waitForTimeout(800);
      }
    })(),
    ...[all[1], all[3]].map(async p => { // an enemy that waits: no way to walk on, but always a way to fight
      const waits = async what => {
        check(`${p.tag}: ${what}: the enemy can still be attacked`, await p.until(async () => await p.frame("toiminta").locator("#btn_attack").count() == 1));
        check(`${p.tag}: ${what}: its name`, /You aim for An? \w/.test(await p.text("toiminta", "#act_bstuff")), await p.text("toiminta", "#act_bstuff"));
        check(`${p.tag}: ${what}: the gold is still there`, gold > 0 && gold == await p.page.evaluate(() => window.gold), gold);
      };
      const gold = await p.page.evaluate(() => window.gold), place = () => p.page.evaluate(() => [loc_zone, loc_x, loc_y].join());
      const start = await place();
      await p.act("toiminta", "#nefb input");
      await p.act("toiminta", "a:has(img[name=mN])"); await waits("walking away");
      check(`${p.tag}: walking away is refused`, p.dialogs.some(d => /chicken run/.test(d)) && start == await place(), p.dialogs);
      await p.act("toiminta", "input[value=Refresh]"); await waits("Refresh");
      await p.open(); await p.login(); await waits("loading the page again");
      await p.beat();
      check(`${p.tag}: no attack on a dead enemy`, await p.frame("toiminta").locator("#btn_attack").count() == 0);
      await p.act("toiminta", "a:has(img[name=mN])");
      check(`${p.tag}: walking on after the fight`, start != await place() && await p.frame("toiminta").locator("#btn_attack").count() == 0);
    }),
    (async () => { // walking faster than the answers come
      const p = all[2];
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
      await page.goto(BASE); await page.click(`text=${first} version`); await page.waitForURL(/view=/);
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
    (async () => { // the page with only the chat
      const p = new Player(browser, "just chat", phone("iPhone SE"), "Victor");
      await p.open("justchat.php"); await p.login(); await p.fits("chat");
      check("just chat: buttons", await p.frame("chat").locator("#chanbut input").count() >= 4);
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
