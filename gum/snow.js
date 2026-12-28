"use strict";
(() => {
  // Only the glass is outdoors. Follow the perspective of the new photo
  // and cut around the fan, mullions, and two rails in front of the windows.
  const canvas=document.getElementById("snow");
  const ctx=canvas.getContext("2d");
  if(!ctx)return;
  const panes=new Path2D(`
    M0 110 L100 99 L111 432 L0 438 Z
    M182 92 L414 67 L419 416 L191 428 Z
    M454 62 L669 39 C627 82 636 180 698 232 L704 401 L471 414 Z
    M995 12 L1031 8 V387 L1000 388 Z
    M0 505 L113 501 L125 837 L0 835 Z
    M187 498 L353 492 L364 835 L197 834 Z
    M385 490 L426 489 L436 838 L396 837 Z
    M458 487 L648 478 L658 839 L467 838 Z
    M682 476 L706 475 L718 842 L694 840 Z
    M995 467 L1031 465 V844 L1005 843 Z`);
  const rails=new Path2D(`
    M0 0 H1031 V850 H0 Z
    M0 633 L714 615 V634 L0 654 Z
    M0 760 L720 747 V767 L0 780 Z
    M990 611 H1031 V632 H990 Z
    M990 749 H1031 V772 H990 Z`);
  const spanX=canvas.width+64,spanY=canvas.height+32;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const flakes = Array.from({length: 325}, () => {
    const depth = Math.random() ** 2;
    return {
      x: Math.random() * spanX, y: Math.random() * spanY,
      radius: 2.1 + depth * 4.9, speed: 24 + depth * 55 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2, alpha: .75 + Math.random() * .25
    };
  });

  // Use a soft rim so the closest flakes stay out of focus.
  const dot = document.createElement("canvas");
  dot.width = dot.height = 28;
  const brush = dot.getContext("2d");
  const light = brush.createRadialGradient(14,14,0,14,14,14);
  light.addColorStop(0, "#fff");
  light.addColorStop(.57, "#fffffffa");
  light.addColorStop(1, "#ffffff00");
  brush.fillStyle = light;
  brush.fillRect(0,0,28,28);

  let frame, last = -Infinity, time = 0;
  function paint(now) {
    if (!reduce.matches) frame = requestAnimationFrame(paint);
    if (now - last < 32) return;
    time += Math.min(now - last, 70) / 1000;
    last = now;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.clip(panes);
    ctx.clip(rails, "evenodd");
    // Slightly cool the daylight so white flakes read against snowy branches.
    ctx.fillStyle="rgba(75, 111, 162, .115)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const wind = 10 * Math.sin(time * .72);
    for (const f of flakes) {
      const x = -32 + (f.x + time * f.speed * .18) % spanX
        + wind + 9 * Math.sin(time * .95 + f.phase);
      const y = -16 + (f.y + time * f.speed) % spanY;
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
