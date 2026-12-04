function animateTerrain(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const rows = 84;
  const columns = 96;
  const crossLines = new Float32Array(rows * columns);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let width, height, scale, ridge;
  let phase = 0;
  let frame = 0;
  let previousTime = null;
  let visible = false;

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const drift = Math.sin(phase);
    const sway = Math.sin(phase * 2);
    const mainX = -.15 + .12 * drift;
    const mainY = -.27 + .06 * sway;
    const sideX = .44 - .09 * drift;
    const sideY = .12 + .08 * drift;
    const crossPath = new Path2D();

    for (let row = 0; row < rows; row++) {
      const y = 2 * row / (rows - 1) - 1;
      const mainHeight = (.73 + .075 * sway) * Math.exp(-((y - mainY) ** 2) / .18);
      const sideHeight = (.47 - .08 * sway) * Math.exp(-((y - sideY) ** 2) / .12);
      const lowHeight = .34 * Math.exp(-((y - .22) ** 2) / .09);
      const fold = .035 * Math.cos(9 * y - phase);
      ctx.beginPath();
      for (let col = 0; col < columns; col++) {
        const x = 2 * col / (columns - 1) - 1;
        const z = mainHeight * Math.exp(-((x - mainX) ** 2) / .18)
          + sideHeight * Math.exp(-((x - sideX) ** 2) / .12)
          + lowHeight * Math.exp(-((x + .58) ** 2) / .09);
        const ripple = fold * Math.sin(12 * x + 6 * y + 2 * phase) * (z + .22);
        const px = width * .51 + scale * (.70 * x - .34 * y);
        const py = height * .62 + scale * (.21 * x + .42 * y - z - ripple);
        if (col === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        if (col % 4 === 0) {
          const index = row * columns + col;
          if (row > 0) {
            crossPath.moveTo(px + scale * .68 / (rows - 1), crossLines[index - columns]);
            crossPath.lineTo(px, py);
          }
          crossLines[index] = py;
        }
      }
      ctx.strokeStyle = ridge;
      ctx.lineWidth = row % 5 === 0 ? 1.55 : .77;
      ctx.stroke();
    }
    ctx.strokeStyle = "#aadb773b";
    ctx.lineWidth = .7;
    ctx.stroke(crossPath);
  }

  function tick(time) {
    if (previousTime === null) previousTime = time;
    const elapsed = time - previousTime;
    if (elapsed >= 1000 / 30 - 1) {
      phase += Math.min(elapsed, 100) * Math.PI * 2 / 14000;
      previousTime = time;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function syncPlayback() {
    cancelAnimationFrame(frame);
    previousTime = null;
    if (width && visible && !document.hidden && !reducedMotion.matches) {
      frame = requestAnimationFrame(tick);
    }
  }

  new ResizeObserver(([entry]) => {
    ({width, height} = entry.contentRect);
    const dpi = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpi);
    canvas.height = Math.round(height * dpi);
    ctx.setTransform(dpi, 0, 0, dpi, 0, 0);
    scale = Math.min(width / 2.2, height / 1.55);
    ridge = ctx.createLinearGradient(0, height * .19, 0, height * .91);
    ridge.addColorStop(0, "#e8ffb3");
    ridge.addColorStop(.55, "#a4d576");
    ridge.addColorStop(1, "#4c7956");
    draw();
    syncPlayback();
  }).observe(canvas);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  }).observe(canvas);
  document.addEventListener("visibilitychange", syncPlayback);
  reducedMotion.addEventListener("change", syncPlayback);
}

animateTerrain(document.querySelector("#terrain"));

const filters = document.querySelector(".filters");
const projects = [...document.querySelectorAll("[data-category]")];
filters.hidden = false;
for (const control of filters.querySelectorAll("button")) {
  control.addEventListener("click", () => {
    for (const button of filters.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button === control));
    for (const project of projects) project.hidden = control.dataset.filter !== "all" && !project.dataset.category.split(" ").includes(control.dataset.filter);
    document.querySelector("#results").textContent = projects.filter(project => !project.hidden).length + " projects shown";
  });
}
const screens = document.querySelectorAll("[data-screen]");
for (const control of screens) {
  control.addEventListener("click", () => {
    for (const button of screens) button.setAttribute("aria-pressed", String(button === control));
    const path = "assets/" + control.dataset.screen;
    const image = document.querySelector("#screen");
    image.src = path;
    image.alt = "NeuroVision AI — " + control.textContent;
    document.querySelector("#screen-link").href = path;
    document.querySelector("#screen-caption").textContent = control.textContent + " · Open image for full size";
  });
}


if (["127.0.0.1", "localhost", "[::1]"].includes(location.hostname) || location.protocol === "file:") {
  for (const link of document.querySelectorAll("[data-local-cv]")) link.hidden = false;
}
