import land from "./spatial/land.json" with { type: "json" };
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdtemp, mkdir, rename } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const home = await mkdtemp(join(tmpdir(), "oneir-regression-"));
const out = "artifacts";
await mkdir(out, { recursive: true });
const port = String(20000 + (process.pid % 30000));
const server = spawn(process.execPath, ["server.mjs"], {
  env: {
    PATH: process.env.PATH,
    HOME: home,
    ONEIR_HOME: join(home, "archive"),
    PORT: port,
  },
  stdio: ["ignore", "pipe", "inherit"],
});
const base = "http://127.0.0.1:" + port + "/";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const mac=process.env.ONEIR_MAC==="1";
  for (const [width, height] of mac ? [[1280,800],[1512,982]] : [
    [1440, 900],
    [820, 1180],
    [390, 844],
  ]) {
    const viewport = { width, height };
    const p = await browser.newPage({
      viewport,
      hasTouch: width < 1000,
      ...(width === (mac ? 1280 : 1440) ? { recordVideo: { dir: out, size: viewport } } : {}),
    });
    p.on("pageerror", (e) => {
      console.log(e.stack);
      errors.push(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error") {
        console.log(m.text().slice(0, 400));
        errors.push(m.text().slice(0, 80));
      }
    });
    p.setDefaultTimeout(11000);
    await p.addInitScript(() => {
      window.ONEIR_FRAME_TEST = true;
      document.addEventListener("archive-frame", (e) => {
        window.g = e.detail;
        window.framesDrawn = (window.framesDrawn || 0) + 1;
      });
    });
    const click = async (sel) =>
      width < 1000
        ? p.locator(sel).first().tap()
        : p.locator(sel).first().click();
    const nav = async (k) => {
      if(width<768) await click(".dock-mobile button");
      await click((width<768?".dock-mobile":".dock-desktop")+" [data-a="+k+"]");
    };
    const shot = async (n) => {
      await p.waitForTimeout(420);
      await p.screenshot({ path: out + "/" + width + "-" + n + ".png" });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        n + " overflows",
      );
    };
    const fit = async (count) => {
      await p.waitForFunction(
        (n) => window.g?.points.length === n && !g.flying,
        count,
      );
      const data = await p.evaluate(() => {
        const positions = g.points.map((_, i) => g.position(i));
        return {
          eye: g.camera.position.length(),
          view: g.camera.quaternion.toArray().map((v) => v.toFixed(6)),
          radialError: Math.max(
            ...positions.map((p) => Math.abs(p.length() - 100)),
          ),
          unique: new Set(positions.map((p) => p.toArray().join())).size,
          dots: g.scene.children
            .filter((o) => o.isPoints && o.visible)
            .reduce((n, o) => n + o.geometry.attributes.position.count, 0),
        };
      });
      assert(await p.evaluate(polygons => {
        const coast = new Path2D();
        for (const rings of polygons) for(const ring of rings) {
          coast.moveTo(...ring[0]);
          for(const [x,y] of ring) coast.lineTo(x,y);
          coast.closePath();
        }
        const ctx = document.createElement("canvas").getContext("2d");
        return g.points.every((_,i)=>{
          const {x,y,z}=g.position(i).normalize();
          return ctx.isPointInPath(coast,Math.atan2(x,z)*180/Math.PI,Math.asin(y)*180/Math.PI,"evenodd");
        });
      },land),"All dreams must project onto land");
      assert(data.eye > 100);
      assert(data.radialError < 1e-5);
      assert.equal(data.unique, count);
      assert.equal(data.dots, count);
      return data.view;
    };
    const outside = async (count) => {
      await click("[data-a=In]");
      await p.waitForFunction(() => !g.flying);
      await click("[data-a=Out]");
      await p.waitForFunction(() => !g.flying);
      assert(
        await p.evaluate(() => {
          const v = g.viewport();
          return (
            g.camera.position.length() > 100 &&
            g.points.every((_, i) => {
              const p = g.project(g.position(i));
              return (
                p.x >= v.left &&
                p.x <= v.right &&
                p.y >= v.top &&
                p.y <= v.bottom &&
                Math.abs(p.z) <= 1
              );
            })
          );
        }),
      );
      await shot("globe-" + count);
      await click("[data-a=Fit]");
      await fit(count);
    };
    await p.goto(base + "#demo");
    const tab = name => click('[role=tab][aria-label="'+name+'"]');
    const graph = async () => {
      if(width>=1000) await click(".graph-action [data-a=Map]");
      else {
        await tab("Graph");
        await click('[role=tabpanel] [data-a=Map]');
      }
      await p.waitForSelector("#map[data-ready=true]");
    };
    await p.waitForSelector(".dreams-globe canvas");
    await shot("explore");
    if(width>=1000){
      await p.keyboard.press("Meta+k");
      await p.waitForSelector("#finder input");
      await p.fill("#finder input","ocean");
      await p.waitForSelector('#finder [cmdk-item][data-value^="dream-"]');
      await shot("finder");
      await p.keyboard.press("Enter");
      await p.waitForSelector("#reader .rmc-card");
      await click("[data-a=Exit]");
      await nav("Universe");
      await p.keyboard.press("Meta+k");
      await p.waitForSelector("#finder input");
      await p.keyboard.press("Escape");
      await p.waitForSelector("dialog",{state:"hidden"});
    }else{
    await tab("Dreams");
    await p.locator('[role=tab][aria-label=Dreams]').press("ArrowRight");
    await p.keyboard.press("Enter");
    await p.waitForSelector('[role=tabpanel][aria-label=Themes]');
    await p.keyboard.press("Escape");
    await p.waitForSelector('[role=tabpanel]',{state:"hidden"});
    await tab("Settings");
    await tab("Timeline");
    await shot("tools");
    await p.mouse.click(5,100);
    await p.waitForSelector('[role=tabpanel]',{state:"hidden"});
    }
    await graph();
    const first = await fit(30);
    await p.waitForSelector(".oneir-dock");
    await shot("graph");
    await outside(30);
    await click("[data-a=Legend]");
    assert.equal(await p.locator(".guide canvas").count(),0);
    await shot("guide");
    await click('[aria-controls="guide-1"]');
    await p.waitForSelector("#guide-1[aria-hidden=false]");
    await shot("guide-movement");
    await click(".guide-close");
    await p.waitForSelector("dialog", { state: "hidden" });
    for (let step = 0; step < 5; step++) {
      await click("[data-a=In]");
      await p.waitForFunction(() => !g.flying);
    }
    await shot("zoom");
    assert(
      await p.evaluate(
        () =>
          g.camera.position.length() < 1e-6 && g.cloud.material.uniforms.uZoom.value > 2 &&
          !Array.from(g.labelElements.keys()).some((k) => k.startsWith("root")),
      ),
    );
    await click("[data-a=Fit]");
    assert.deepEqual(await fit(30), first);
    await click("[data-a=In]");
    await p.waitForTimeout(160);
    await click("[data-a=Fit]");
    assert.deepEqual(await fit(30), first);
    await p.reload();
    await graph();
    await fit(30);
    const point = await p.evaluate(() =>
      g.points
        .flatMap((_, i) => g.onFacingSide(i) ? [g.project(g.position(i))] : [])
        .find(
          ({ x, y, z }) =>
            Math.abs(z) <= 1 && document.elementFromPoint(x, y) === g.canvas,
        ),
    );
    if (width < 1000) await p.touchscreen.tap(point.x, point.y);
    else await p.mouse.click(point.x, point.y);
    await p.waitForSelector("#reader .rmc-card");
    await click("[data-a=Exit]");
    await p.waitForSelector("#reader", {state:"hidden"});
    await fit(30);
    await p.locator("#map").focus();
    await p.keyboard.press("ArrowRight");
    await p.waitForSelector("#reader .rmc-card");
    await p.keyboard.press("Escape");
    await p.waitForSelector("#reader", { state: "hidden" });
    await fit(30);
    await p.fill("#query", "ocean");
    await p.waitForSelector("#matches button");
    await shot("search");
    await click("#matches button");
    await shot("reader");
    const card = p.locator(".rmc-card");
    if(width<1000) await card.tap(); else await card.hover();
    await p.waitForSelector(".rmc-card[data-open=true]");
    await p.waitForTimeout(950);
    await click('[aria-label="Next scene"]');
    await p.waitForTimeout(850);
    await shot("morph");
    await click(".rmc-btn");
    await p.waitForSelector("#reader .prose");
    await click("#favorite");
    await p.waitForSelector("#favorite[aria-pressed=true]");
    await shot("details");
    await click("[data-a=More]");
    await p.waitForSelector("#extra section");
    await click("[data-a=Exit]");
    await click("[data-a=Filter]");
    await p.fill("dialog #q", "ocean");
    await click("dialog .primary");
    await p.waitForSelector("dialog", { state: "hidden" });
    await nav("Timeline");
    await shot("timeline");
    await nav("Universe");
    await graph();
    await click("[data-a=Index]");
    await shot("index");
    await nav("Favorites");
    await p.waitForSelector(".favorites-gallery canvas");
    await shot("favorites");
    await click(".favorites-gallery [role=button]");
    await p.waitForSelector("#reader .rmc-card");
    await click("[data-a=Exit]");
    await nav("Journal");
    assert.equal(await p.locator(".dreams-globe").count(),0);
    await click("#library section:nth-child(2) .entry");
    await p.waitForSelector(".entry[aria-expanded=true] canvas");
    await shot("journal");
    if (width>=1000) {
      const active='.journal-excerpt[aria-hidden=false] ';
      await p.selectOption('#filters select[name=order]',{index:1});
      await click("#library section:nth-child(6) .entry");
      await p.waitForSelector("#library section:nth-child(6) .entry[aria-expanded=true]");
      const star=p.locator(active+".star-entry");
      const previous=await star.getAttribute("aria-pressed");
      await star.click();
      await p.waitForSelector(active+'.star-entry[aria-pressed="'+(previous!=="true")+'"]');
      await click(active+'[data-a^="Read:"]');
      await p.waitForSelector("#reader .rmc-card");
      await click("[data-a=Exit]");
      await p.waitForSelector("#library section:nth-child(6) .entry[aria-expanded=true]");
      assert.equal(await p.inputValue('#filters select[name=order]'),'Oldest first');
      await star.click();
      await p.waitForSelector(active+'.star-entry[aria-pressed="'+previous+'"]');
    }
    await nav("Universe");
    if(width>=1000){
      await click("#quick button");
      await p.fill("#finder input","recurring themes");
      await click('#finder [cmdk-item][data-value="Connections:3"]');
      await p.waitForSelector(".tabs button:nth-child(4).current");
      await nav("Universe");
      await graph();
    }else{
    await tab("Themes");
    await click('[role=tabpanel] [data-a="Connections:3"]');
    await p.waitForSelector(".tabs button:nth-child(4).current");
    await nav("Universe");
    await tab("Graph");
    await p.keyboard.press("Escape");
    }
    await nav("Connections");
    await p.waitForTimeout(550);
    await click(".gf-hit");
    await shot("folders");
    assert(await p.locator(".gf-root").first().getAttribute("data-open"));
    await click("#folders section>button");
    await p.waitForSelector("dialog .item");
    assert((await p.locator("dialog .item").count()) > 4);
    await p.keyboard.press("Escape");
    await p.waitForSelector("dialog", { state: "hidden" });
    await nav("Ask");
    await click('[data-a="Example:0"]');
    await p.waitForSelector("#answer section");
    await shot("ask");
    await nav("Insights");
    await shot("insights");
    const rect = await p.locator("#statistics canvas").boundingBox();
    assert(
      Math.abs(rect.x) < 1 && Math.abs(rect.width - width) < 1,
      JSON.stringify(rect),
    );
    await click("#range .lgt button");
    await click("#range .lgt button:last-child");
    await p.waitForSelector("#range .lgt button:last-child[aria-pressed=true]");
    await p.locator("#statistics [role=region]").press("ArrowRight");
    await p.waitForSelector(
      '#statistics [aria-live]:has-text("Days with entries")',
      { state: "attached" },
    );
    await click('[aria-label="Previous statistic"]');
    await p.waitForSelector('.stat-controls span:has-text("Dreams recorded")');
    await click("[data-a=SaveIssue]");
    await shot("reports");
    await nav("Settings");
    await shot("settings");
    await click(".workspace");
    await click('[data-a="Preset:1000"]');
    await graph();
    await fit(1000);
    await shot("1000");
    await outside(1000);
    const fps = await p.evaluate(async () => {
      let start = performance.now(),
        n = window.framesDrawn;
      await new Promise((r) => setTimeout(r, 2200));
      return ((window.framesDrawn - n) * 1000) / (performance.now() - start);
    });
    console.log(width, "1000 cores, rendered fps", fps.toFixed(1));
    await p.setViewportSize({ width: width - 26, height: height - 32 });
    await p.waitForTimeout(180);
    await fit(1000);
    await p.setViewportSize(viewport);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.goto(base + "index.html");
    await click("#compose button");
    if (width === (mac ? 1280 : 1440)) {
      await p.fill("#setup input", "Test only");
      await click("#setup button");
    }
    await p.fill("#edit .title", "Moon crossing " + width);
    await p.fill(".story", "The train was crossing an ocean at night.");
    await shot("record");
    await click("#edit button.primary");
    await p.waitForSelector("#reader .rmc-card");
    await click(".rmc-btn");
    await click('[data-a^="Record:"]');
    await p.fill(".story", "The train crossed the ocean twice.");
    await click("#edit button.primary");
    await click(".rmc-btn");
    await p.waitForSelector('#reader .prose:text("twice")');
    await click("[data-a=Exit]");
    await nav("Settings");
    await p.selectOption("[name=material]", "Opaque");
    await click("#prefs .primary");
    await p.waitForSelector("html[data-opaque=true]");
    await click("[data-a=Backup]");
    await p.waitForSelector('aside:text("verified")');
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      click("[data-a=Export]"),
    ]);
    assert(file.suggestedFilename().endsWith(".json"));
    await p.reload();
    await nav("Journal");
    await p.waitForSelector('#library section:has-text("twice")');
    const video = p.video();
    await p.close();
    if (video) await rename(await video.path(), out + "/walkthrough.webm");
    console.log(width, "passed");
  }
  assert.deepEqual(errors, []);
} finally {
  server.kill();
  await browser.close();
}
