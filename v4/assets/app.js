/* ══════════════════════════════════════════════════════════════════════════
   v uncommon — app.js
   Three independent effects, each with a graceful failure path:
     1. fxGrain   WebGL ordered-dither field (hand-written shader, no deps)
     2. fxAscii   three.js AsciiEffect rendering the winged-head mark as text
     3. hero UI   scramble text, reveal-on-scroll, station rails, bot dialog
   No CDN: three is loaded from ./assets/three (vendored) with a dynamic import,
   so a missing file cannot break the rest of the page.
   ══════════════════════════════════════════════════════════════════════════ */
(() => {
  "use strict";
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const D = window.GUIDE, B = window.BODIES;
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ── 1. hero copy from data ─────────────────────────────────────────── */
  function paintHero() {
    $(".hero .k").innerHTML = '<span class="rule"></span>' + esc(D.meta.kicker);
    $(".vtag .v-word").textContent = D.meta.versionBadge;
    $(".lead").innerHTML = esc(D.lead).replace(
      /^(New to Hermes\?|Already running\?)/g,
      "<b>$1</b>"
    );
    $("#startcmd").textContent = D.sendPrompt;
    $(".startnote").innerHTML = D.sendNotes
      .map((n, i) => `<div><b>${String(i + 1).padStart(2, "0")}</b>${esc(n)}</div>`)
      .join("");
    $("#cta").innerHTML = D.cta
      .map(
        (c) =>
          `<a class="btn${c.solid ? " solid" : ""}" href="${esc(c.href)}">${esc(c.label)}</a>`
      )
      .join("");
    $("#stats").innerHTML = D.stats
      .map((s) => {
        const v = /^\$/.test(s.value)
          ? `<em>${esc(s.value[0])}</em>${esc(s.value.slice(1))}`
          : esc(s.value);
        return `<div><b data-count="${esc(s.value)}">${v}</b><span>${esc(s.label)}</span></div>`;
      })
      .join("");
    $("#tocGrid").innerHTML = D.parts
      .map(
        (p) => `<a href="#${p.id}"><span class="k">${esc(p.lvl)}</span><b>${esc(
          p.title
        )}</b><p>${esc(p.desc)}</p><span class="num">${esc(p.n)}</span></a>`
      )
      .join("");
    $("#foot").innerHTML =
      `<div class="wrap"><span>${D.footer.left}</span><div class="foot-links">` +
      D.footer.links
        .map(
          (l) =>
            `<a href="${esc(l.href)}"${
              /^https?:/.test(l.href) ? ' target="_blank" rel="noopener"' : ""
            }>${esc(l.label)}</a>`
        )
        .join("") +
      `</div></div>`;

    // stations: side rail + verbatim body, wrapped in a reveal container
    $("#stations").innerHTML = D.parts
      .map(
        (p) => `<section class="sec" id="${p.id}" data-tone="${p.tone}">
  <div class="side"><div class="n">${esc(p.n)}</div><h2>${esc(p.title)}</h2>
    <div class="src">${esc(p.src)}</div><span class="lvl">${esc(p.lvl)}</span>
    <div class="rail"></div></div>
  <div class="body">${B[p.id] || ""}</div>
</section>`
      )
      .join("");
  }

  /* ── 2. scramble text ───────────────────────────────────────────────── */
  // ASCII only: VT323 has no box-drawing/block glyphs, so the "cool" ramps
  // (▚░▒▓) render as tofu boxes mid-animation. Keep the ramp inside the font's range.
  const GLYPHS = "/\\|<>[]{}#$%&*+=-_01XZNK";
  function scramble(el, final, ms = 900) {
    if (REDUCED) { el.textContent = final; return; }
    const t0 = performance.now();
    const n = final.length;
    el.setAttribute("aria-label", final);
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / ms);
      const settled = Math.floor(p * n);
      let out = final.slice(0, settled);
      for (let i = settled; i < n; i++) {
        out += final[i] === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = final;
    };
    requestAnimationFrame(tick);
    // a hidden/background tab never fires rAF, which would leave the headline blank.
    // Paint the settled text immediately and let the animation refine it if it runs.
    el.textContent = final;
  }
  function runScrambles(root = document) {
    $$("[data-scramble]", root).forEach((el) => {
      const final = el.textContent.trim();
      el.setAttribute("aria-label", final);
      if (REDUCED) return;
      el.textContent = "";
      // settle after one frame if the tab is visible, otherwise land on the final text
      // immediately so no state depends on animation having run.
      if (document.visibilityState === "visible") {
        const i = [...$$("[data-scramble]", root)].indexOf(el);
        setTimeout(() => scramble(el, final, 700 + i * 160), 120 + i * 140);
      } else {
        el.textContent = final;
      }
    });
  }

  /* ── 3. reveal on scroll + nav highlight + progress + rails ─────────── */
  function wireScroll() {
    const nav = $("#nav"), prog = $("#prog");
    const links = $$("a", nav);
    const secs = links.map((a) => $(a.getAttribute("href")));

    const io = new IntersectionObserver(
      (ents) => {
        ents.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add("in");
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    const revealables = $$("[data-anim], .reveal, .sec, .toc-grid a, .stat, .fig, .bot, .cell, .note");
    revealables.forEach((el, i) => {
      el.classList.add("reveal");
      el.style.transitionDelay = `${Math.min(i % 6, 5) * 45}ms`;
      io.observe(el);
    });
    // FAIL-SAFE: an IntersectionObserver in a hidden/background tab (or any engine
    // that never fires it) would leave the ENTIRE page below the fold invisible.
    // Content must never depend on an animation having run.
    const revealAll = () => revealables.forEach((el) => el.classList.add("in"));
    if (document.visibilityState !== "visible") revealAll();
    setTimeout(revealAll, 2500);

    function onScroll() {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      prog.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
      let k = -1;
      secs.forEach((s, i) => {
        if (s && s.getBoundingClientRect().top < 160) k = i;
      });
      links.forEach((a, i) => a.classList.toggle("on", i === k));
      // station rails: fill while the station is in view
      $$(".side .rail").forEach((r) => {
        const sec = r.closest(".sec");
        const b = sec.getBoundingClientRect();
        const p = Math.max(0, Math.min(1, (window.innerHeight * 0.45 - b.top) / (b.height * 0.8)));
        r.style.setProperty("--p", p.toFixed(3));
      });
    }
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll, { passive: true });
    onScroll();
  }

  /* ── 4. mobile menu ─────────────────────────────────────────────────── */
  function wireMenu() {
    const nav = $("#nav"), menu = $("#menu");
    const close = () => {
      nav.classList.remove("open");
      menu.setAttribute("aria-expanded", "false");
      menu.textContent = "Menu";
    };
    menu.onclick = () => {
      const o = nav.classList.toggle("open");
      menu.setAttribute("aria-expanded", String(o));
      menu.textContent = o ? "Close" : "Menu";
    };
    nav.addEventListener("click", (e) => { if (e.target.tagName === "A") close(); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("open")) { close(); menu.focus(); }
    });
    document.addEventListener("click", (e) => {
      if (nav.classList.contains("open") && !e.target.closest(".bar")) close();
    });
  }

  /* ── 5. copy buttons ────────────────────────────────────────────────── */
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const a = document.createElement("textarea");
      a.value = text; document.body.appendChild(a); a.select();
      document.execCommand("copy"); a.remove();
    }
  }
  function wireCopy() {
    $$(".cp").forEach((btn) => {
      btn.onclick = async () => {
        const scope = btn.closest(".fig") || btn.closest(".startblock");
        await copy(scope.querySelector("pre").textContent);
        const old = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(() => (btn.textContent = old), 1500);
      };
    });
  }

  /* ── 6. bots grid + dialog ──────────────────────────────────────────── */
  function wireBots() {
    const grid = $("#botGrid");
    if (!grid || typeof BOTS === "undefined") return;
    const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const toText = (b) =>
      "<prompt>\n\n" + b.prompt.map(([t, x]) => `<${t}> ${x} </${t}>`).join("\n\n") + "\n\n</prompt>";
    const toHtml = (b) => {
      const tag = (t) => `<span class="t">${esc(t)}</span>`;
      const body = b.prompt
        .map(([t, x]) =>
          tag(`<${t}>`) + " " +
          esc(x).replace(/\[[A-Z][A-Z0-9 _/-]*\]/g, (m) => `<span class="p">${m}</span>`) +
          " " + tag(`</${t}>`)
        )
        .join("\n\n");
      return tag("<prompt>") + "\n\n" + body + "\n\n" + tag("</prompt>");
    };

    grid.innerHTML = BOTS.map(
      (b, i) =>
        `<button class="bot" data-i="${i}"><span class="top"><span>Bot ${b.n}</span>` +
        `<span>${b.steps.length} steps</span></span><b>${esc(b.name)}</b>` +
        `<span class="s">${esc(b.short)}</span><span class="go">Open prompt →</span></button>`
    ).join("");
    grid.addEventListener("click", (e) => {
      const c = e.target.closest(".bot");
      if (c) openBot(+c.dataset.i);
    });

    const dlg = $("#dlg"), copyBtn = $("#copyBtn");
    let cur = null;
    function openBot(i) {
      const b = BOTS[i]; cur = b;
      $("#dFile").textContent = `bot_${b.n} / ${slug(b.name)}.xml`;
      $("#dNum").textContent = "Bot " + b.n;
      $("#dTitle").textContent = b.name;
      $("#dDesc").textContent = b.desc;
      $("#dSteps").innerHTML = b.steps
        .map(
          ([t, s], k) =>
            `<div class="chip"><b>${String(k + 1).padStart(2, "0")} ${esc(t)}</b>${esc(s)}</div>`
        )
        .join("");
      $("#dPrompt").innerHTML = toHtml(b);
      copyBtn.textContent = "Copy prompt";
      if (!dlg.open) dlg.showModal();
      $(".dbody", dlg).scrollTop = 0;
      history.replaceState(null, "", "#bot-" + b.n);
    }
    $("#closeBtn").onclick = () => dlg.close();
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", () => {
      if (location.hash.startsWith("#bot-")) history.replaceState(null, "", "#bots");
    });
    copyBtn.onclick = async () => {
      await copy(toText(cur));
      copyBtn.textContent = "Copied";
      setTimeout(() => (copyBtn.textContent = "Copy prompt"), 1500);
    };
    const m = location.hash.match(/^#bot-(\d+)$/);
    if (m) {
      const i = BOTS.findIndex((b) => b.n === m[1]);
      if (i >= 0) openBot(i);
    }
  }

  /* ── 7. WebGL ordered-dither field (no libraries) ───────────────────── */
  function ditherField(canvas) {
    const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: false });
    if (!gl) return false;
    const vs = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
    // 4x4 Bayer matrix + a slow drift so the field breathes without a texture
    const fs = `
precision mediump float;
uniform vec2 uRes;uniform float uT;uniform vec3 uInk;
float bayer(vec2 c){
  int x=int(mod(c.x,4.0)),y=int(mod(c.y,4.0));
  float m[16];
  m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;
  m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;
  m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;
  m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
  int i=y*4+x;
  for(int k=0;k<16;k++){ if(k==i) return m[k]/16.0; }
  return 0.0;
}
void main(){
  vec2 uv=gl_FragCoord.xy;
  vec2 cell=floor(uv/3.0);
  vec2 q=(cell*3.0)/uRes;
  // three drifting radial sources -> a grainy aurora-like density field
  float d=0.0;
  for(int i=0;i<3;i++){
    float fi=float(i);
    vec2 c=vec2(0.5+0.34*sin(uT*0.13+fi*2.1), 0.5+0.30*cos(uT*0.11+fi*1.7));
    float r=length((q-c)*vec2(uRes.x/uRes.y,1.0));
    d+=0.055/(r*r+0.010);
  }
  d=clamp(d*0.62,0.0,1.0);
  float th=bayer(cell);
  float on=step(th,d);
  float edge=smoothstep(0.0,0.55,d);
  gl_FragColor=vec4(uInk, on*(0.06+0.20*edge));
}`;
    const mk = (t, src) => {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    };
    const v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return false;
    const prog = gl.createProgram();
    gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const uRes = gl.getUniformLocation(prog, "uRes");
    const uT = gl.getUniformLocation(prog, "uT");
    const uInk = gl.getUniformLocation(prog, "uInk");
    gl.uniform3f(uInk, 0.83, 1.0, 0.31); // --volt

    const dpr = Math.min(2, devicePixelRatio || 1);
    function size() {
      const w = Math.floor(canvas.clientWidth * dpr), h = Math.floor(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uRes, w, h);
    }
    let raf = 0;
    const t0 = performance.now();
    function frame(t) {
      size();
      gl.uniform1f(uT, (t - t0) / 1000);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(frame);
    }
    addEventListener("resize", size, { passive: true });
    if (REDUCED) { size(); gl.uniform1f(uT, 12); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES,0,3); }
    else raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }

  /* ── 8. ASCII wing (three.js AsciiEffect over the REAL brand mark) ────
     Instead of modelling a head (which reads as a generic robot), the actual
     hermes-wing.svg is rasterised to a canvas and used as a texture, so the
     ASCII output is literally the brand mark put through a text pipeline.
     That is the "logo as a test artifact" idea, and it cannot drift from the brand. */
  async function asciiWing(canvas) {
    let THREE, AsciiEffect;
    try {
      THREE = await import("./three/three.module.js");
      ({ AsciiEffect } = await import("./three/AsciiEffect.js"));
    } catch (e) {
      console.info("[v uncommon] three not vendored — ascii layer off:", e.message);
      return false;
    }
    if (!canvas.parentElement) return false;
    const S = (n) => { window.__stage = n; };

    // ── rasterise the brand SVG at high contrast (white mark on black) ──
    const mark = new Image();
    mark.crossOrigin = "anonymous";
    const ready = await new Promise((res) => {
      mark.onload = () => res(true);
      mark.onerror = () => res(false);
      mark.src = "assets/hermes-wing.svg";
    });
    S("svg-loaded");
    if (!ready) { console.info("[v uncommon] wing svg missing — ascii layer off"); return false; }

    const texW = 400, texH = Math.round((texW / mark.width) * mark.height) || 800;
    const tc = document.createElement("canvas");
    tc.width = texW; tc.height = texH;
    const tx = tc.getContext("2d");
    tx.fillStyle = "#000"; tx.fillRect(0, 0, texW, texH);
    tx.drawImage(mark, 0, 0, texW, texH);
    // the mark ships light-grey etched line art; key it to pure white so the ASCII
    // ramp uses its full range, then crop to the mark's own bounding box so the
    // plane fills the frame instead of floating in empty space.
    const px = tx.getImageData(0, 0, texW, texH);
    const d = px.data;
    for (let i = 0; i < d.length; i += 4) {
      const l = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
      const v = Math.round((l * d[i + 3]) / 255);
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
    tx.putImageData(px, 0, 0);

    let minX = texW, minY = texH, maxX = -1, maxY = -1;
    for (let y = 0; y < texH; y++) {
      for (let x = 0; x < texW; x++) {
        if (d[(y * texW + x) * 4] > 24) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < 0) { minX = 0; minY = 0; maxX = texW - 1; maxY = texH - 1; }
    const cw = maxX - minX + 1, ch = maxY - minY + 1;
    const cropped = document.createElement("canvas");
    cropped.width = cw; cropped.height = ch;
    cropped.getContext("2d").drawImage(tc, minX, minY, cw, ch, 0, 0, cw, ch);

    S("texture-ready");
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(1);
    const W = () => canvas.clientWidth || 520;
    const H = () => canvas.clientHeight || 520;
    renderer.setSize(W(), H());

    // probe-ascii.html ranked these four: normal (not inverted) with the 10-step ramp at
    // resolution .18/'high' kept the silhouette; blocks lost the face. These are those.
    const effect = new AsciiEffect(renderer, " .:-=+*#%@", {
      invert: false,
      resolution: 0.18,
      strResolution: "low",
    });
    effect.domElement.className = "ascii-out";
    effect.setSize(W(), H());
    canvas.parentElement.appendChild(effect.domElement);

    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    cam.position.z = 4;

    const tex = new THREE.CanvasTexture(cropped);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;

    const aspect = cw / ch;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
    );
    plane.scale.set(aspect > 1 ? 1.9 : 1.9 * aspect, aspect > 1 ? 1.9 / aspect : 1.9, 1);
    scene.add(plane);

    let mx = 0, my = 0, txg = 0, tyg = 0;
    addEventListener("pointermove", (e) => {
      txg = (e.clientX / innerWidth - 0.5) * 2;
      tyg = (e.clientY / innerHeight - 0.5) * 2;
    }, { passive: true });

    function resize() {
      const w = W(), h = H();
      renderer.setSize(w, h);
      effect.setSize(w, h);
      const a = w / h;
      cam.left = -a; cam.right = a; cam.top = 1; cam.bottom = -1;
      cam.updateProjectionMatrix();
      plane.scale.set(aspect > 1 ? 1.86 : 1.86 * aspect, aspect > 1 ? 1.86 / aspect : 1.86, 1);
    }
    resize();
    S("mounted");
    addEventListener("resize", resize, { passive: true });

    // AsciiEffect rebuilds a ~7k-character DOM frame per render; at 60fps that locks
    // the main thread. 12fps still reads as motion and costs a fraction.
    const FRAME_MS = 1000 / 12;
    let raf = 0, last = 0; const t0 = performance.now();
    let visible = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (e) => { visible = e[0].isIntersecting; },
        { threshold: 0 }
      ).observe(canvas);
    }
    function loop(t) {
      try {
        if (!visible) { raf = requestAnimationFrame(loop); return; }
        if (t - last < FRAME_MS) { raf = requestAnimationFrame(loop); return; }
        last = t;
        const s = (t - t0) / 1000;
        mx += (txg - mx) * 0.06; my += (tyg - my) * 0.06;
        // a slow lateral turn so the flat mark reads as an object, plus a hover bob
        plane.rotation.y = mx * 0.42 + Math.sin(s * 0.45) * 0.1;
        plane.rotation.x = my * 0.16 + Math.sin(s * 0.33) * 0.035;
        plane.rotation.z = Math.sin(s * 0.24) * 0.012;
        plane.position.y = Math.sin(s * 0.7) * 0.02;
        effect.render(scene, cam);
        window.__asciiFrames = (window.__asciiFrames || 0) + 1;
      } catch (e) {
        window.__asciiFrameError = e && e.message ? e.message : String(e);
        return; // stop the loop rather than throw every frame
      }
      raf = requestAnimationFrame(loop);
    }
    if (REDUCED) effect.render(scene, cam);
    else {
      // paint one frame synchronously: rAF is throttled in a hidden/background tab,
      // and a blank hero is worse than a still one.
      try { effect.render(scene, cam); window.__asciiFrames = 1; } catch (e) {
        window.__asciiFrameError = String(e && e.message || e);
      }
      raf = requestAnimationFrame(loop);
    }
    return () => cancelAnimationFrame(raf);
  }

  /* ── boot ───────────────────────────────────────────────────────────── */
  paintHero();
  runScrambles();
  wireScroll();
  wireMenu();
  wireCopy();
  wireBots();

  const grain = $("#fxGrain"), ascii = $("#fxAscii");
  if (grain) ditherField(grain);
  // ASCII layer runs even under prefers-reduced-motion — it just paints one static
  // frame instead of animating (a missing logo is not a reduced-motion win).
  if (ascii) {
    const stage = ascii.closest(".stage");
    const box = () => {
      // size to the narrower of (stage height, the gutter the hero reserves on the right)
      const h = Math.max(320, Math.min(720, stage.clientHeight * 0.86));
      ascii.style.width = ascii.style.height = h + "px";
      ascii.style.top = Math.max(0, (stage.clientHeight - h) / 2) + "px";
    };
    box();
    addEventListener("resize", box, { passive: true });
    asciiWing(ascii).catch((e) => {
      window.__asciiError = e && e.message ? e.message : String(e);
      console.error("[v uncommon] ascii layer failed:", e);
    });
  }
})();
