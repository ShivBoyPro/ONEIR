(async () => {
  let b = await require("playwright").chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
    executablePath: process.env.CHROMIUM,
  });
  let p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto("http://127.0.0.1:4731/#demo");
  await p.waitForTimeout(450);
  const fs = require("fs"),
    assert = require("assert");
  p.setDefaultTimeout(12000);
  fs.mkdirSync("film", { recursive: true });
  let c = await p.context().newCDPSession(p),
    frames = [];
  c.on("Page.screencastFrame", async (f) => {
    c.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(
      () => {},
    );
    let name = "film/" + String(frames.length).padStart(5, "0") + ".jpg";
    frames.push(f.metadata.timestamp);
    fs.writeFileSync(name, Buffer.from(f.data, "base64"));
  });
  await c.send("Page.startScreencast", {
    format: "jpeg",
    quality: 85,
    maxWidth: 900,
    maxHeight: 600,
  });
  const click = (a) =>
      p
        .locator('[data-a="' + a + '"]')
        .first()
        .click(),
    shot = async (n) => {
      await p.waitForTimeout(850);
      await p.screenshot({ path: "stress/" + n + ".jpg" });
    };
  await shot("home");
  await p.locator("#query").fill("ocean");
  await p.locator("#matches>small").waitFor();
  console.log(await p.innerText("#matches>small"));
  await p.keyboard.press("ArrowDown");
  await shot("match");
  await p.keyboard.press("Enter");
  await shot("read");
  await p.locator('[data-a^="Evidence:"]').first().click();
  await shot("evidence");
  await click("Decision:yes");
  await p.waitForTimeout(650);
  await click("Exit");
  await click("Menu");
  await click("Settings");
  await p
    .locator("#prefs details")
    .filter({ hasText: "Rebuild layout" })
    .locator("summary")
    .click();
  await click("Layout:new");
  await shot("rebuild");
  await p.mouse.move(420, 350);
  await p.mouse.down();
  await p.mouse.move(630, 288, { steps: 14 });
  await p.mouse.up();
  await shot("shallow");
  await p.mouse.wheel(0, 3000);
  await shot("far");
  await p.mouse.wheel(0, -4000);
  await shot("close");
  await click("Fit");
  await p.keyboard.down("Shift");
  await p.mouse.move(300, 300);
  await p.mouse.down();
  await p.mouse.move(1380, 615, { steps: 22 });
  await p.mouse.up();
  await p.keyboard.up("Shift");
  await shot("pan");
  await click("Fit");
  await p.locator("#touch").focus();
  for (let i = 0; i < 6; i++) {
    await p.keyboard.press("]");
    await p.waitForTimeout(100);
  }
  await shot("interrupt");
  await c.send("Page.stopScreencast");
  fs.writeFileSync("film/time.json", JSON.stringify(frames));
  console.log(frames.length);
  for (let n of [100, 300, 1000]) {
    let start = Date.now();
    await p.goto("about:blank");
    await p.goto("http://127.0.0.1:4731/#demo" + n);
    await p
      .locator("footer span")
      .filter({ hasText: n + " dreams" })
      .waitFor();
    console.log(n, Date.now() - start);
    await shot("size" + n);
  }
  await b.close();
})().catch((e) => {
  console.log(e);
  process.exit(1);
});
