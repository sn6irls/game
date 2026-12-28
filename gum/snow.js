"use strict";
(() => {
  // Panes in classroom.webp coordinates (887 × 1774). The two rails sit in front of the glass.
  const ctx = document.getElementById("snow").getContext("2d");
  if (!ctx) return;
  const panes = new Path2D(`
    M269 345 L396 328 L398 518 L273 527 Z
    M422 324 L563 304 L564 509 L423 518 Z
    M609 299 L770 278 L769 496 L609 506 Z
    M795 273 L887 260 V488 L795 494 Z
    M270 565 L398 558 L400 746 L271 744 Z
    M424 557 L564 549 L564 750 L425 747 Z
    M609 548 L768 539 V753 L610 751 Z
    M794 538 L887 533 V756 L794 754 Z`);
  const rails = new Path2D(`
    M255 250 H887 V770 H255 Z
    M255 636 L887 626 V643 L255 651 Z
    M255 697 L887 700 V717 L255 714 Z`);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const flakes = Array.from({length: 155}, () => {
    const depth = Math.random() ** 2;
    return {
      x: Math.random() * 680, y: Math.random() * 540,
      radius: 1.6 + depth * 3.7, speed: 28 + depth * 62 + Math.random() * 19,
      phase: Math.random() * Math.PI * 2, alpha: .55 + Math.random() * .43
    };
  });

  // Use a soft rim so the closest flakes stay out of focus.
  const dot = document.createElement("canvas");
  dot.width = dot.height = 28;
  const brush = dot.getContext("2d");
  const light = brush.createRadialGradient(14,14,0,14,14,14);
  light.addColorStop(0, "#fff");
  light.addColorStop(.58, "#fffffff0");
  light.addColorStop(1, "#ffffff00");
  brush.fillStyle = light;
  brush.fillRect(0,0,28,28);

  let frame, last = -Infinity, time = 0;
  function paint(now) {
    if (!reduce.matches) frame = requestAnimationFrame(paint);
    if (now - last < 32) return;
    time += Math.min(now - last, 70) / 1000;
    last = now;
    ctx.clearRect(255, 250, 632, 520);
    ctx.save();
    ctx.clip(panes);
    ctx.clip(rails, "evenodd");
    const wind = 10 * Math.sin(time * .72);
    for (const f of flakes) {
      const x = 240 + (f.x + time * f.speed * .18) % 680
        + wind + 9 * Math.sin(time * .95 + f.phase);
      const y = 240 + (f.y + time * f.speed) % 540;
      const r = f.radius;
      ctx.globalAlpha = f.alpha;
      ctx.drawImage(dot, x-r, y-r, r*2, r*2);
    }
    ctx.restore();
  }
  reduce.addEventListener("change", () => {
    cancelAnimationFrame(frame);
    paint(performance.now());
  });
  paint(performance.now());
})();
