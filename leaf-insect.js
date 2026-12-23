/* Leaf insect for the notebook. The source is a dorsal texture, 1536 x 1024
   in model coordinates. Each joint is posed separately in 3D above the paper. */
(() => {
  const list = document.getElementById("quests-list");
  if (!list || list.querySelector(".leaf-insect")) return;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx || !window.Path2D) return;
  canvas.className = "leaf-insect";
  canvas.setAttribute("aria-hidden", "true");
  // Center the insect 10% of its width left of the rule's end and 10% of
  // its height above it. Limit the overhang when the page margin narrows.
  canvas.style.cssText = "position:absolute;pointer-events:none;top:-1px;right:0;" +
    "width:clamp(128px,20vw,224px);height:auto;z-index:1;" +
    "transform:translate(min(40%,calc(8% + max(18px,50vw - 500px))),-60%) rotate(79deg)";
  if (getComputedStyle(list).position === "static") list.style.position = "relative";
  list.append(canvas);

  const detail = list.hasAttribute("data-detail");
  canvas.width = detail ? 1188 : 324;
  canvas.height = canvas.width * 2 / 3;
  const unit = canvas.width / 1980;
  ctx.scale(unit, unit);
  ctx.imageSmoothingQuality = "high";
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const texture = new Image();
  const src = new URL(detail ? "textures/phyllium.png" : "textures/phyllium.webp", document.currentScript.src);
  texture.onload = () => start(texture);
  texture.onerror = () => canvas.remove();
  texture.src = src.href;

  function start(image) {
    const { sin, cos, hypot, PI, sqrt, atan2 } = Math;
    // Each cut is cached once. A small overlap at the pivots covers the joint capsule.
    function part(path) {
      const coords = path.match(/[0-9]+/g).map(Number);
      const x = coords.filter((_, i) => i % 2 === 0);
      const y = coords.filter((_, i) => i % 2 === 1);
      // Leave room around the cut for the soft penumbra of a lifted leg.
      const pad = Math.max(...x)-Math.min(...x) < 120 ? 58 : 104;
      const left = Math.min(...x)-pad, top = Math.min(...y)-pad;
      const w = Math.max(...x)-left+pad, h = Math.max(...y)-top+pad;
      const plate = document.createElement("canvas");
      const scale = image.naturalWidth / 1536;
      plate.width = Math.ceil(w * scale);
      plate.height = Math.ceil(h * scale);
      const g = plate.getContext("2d");
      g.scale(scale, scale);
      g.translate(-left, -top);
      g.clip(new Path2D(path));
      g.drawImage(image, 0, 0, 1536, 1024);
      return { plate, left, top, w: plate.width / scale, h: plate.height / scale };
    }

    const body = part("M348 451 L368 456 404 437 465 439 511 442 536 418 561 395 583 407 " +
      "L682 364 705 365 722 371 784 338 858 292 938 236 989 177 1535 177 1535 863 963 872 " +
      "L805 716 714 655 690 664 565 604 572 611 540 619 496 559 424 572 376 543 347 552Z");
    const head = part("M231 480 L256 428 327 432 369 456 374 510 359 542 318 556 252 560 229 511Z");
    const feelers = [
      part("M151 411 L194 405 248 471 240 490 159 454Z"),
      part("M154 543 L238 501 242 521 179 580 154 572Z")
    ];
    // Positions in the reference pose, the three surfaces of each leg, and the
    // instant at which the foot leaves the paper in each of two short steps.
    function leg(hip, knee, ankle, tip, upper, lower, foot, t1, t2) {
      return { hip, knee, ankle, tip, upper: part(upper), lower: part(lower), foot: part(foot), t1, t2 };
    }
    const legs = [
      leg([394,451],[233,228],[108,220],[28,183],
        "M177 259 L213 229 243 208 360 182 466 266 459 390 399 457 373 463 181 341Z",
        "M92 222 L108 183 226 183 250 218 214 236 185 263 105 252Z",
        "M0 151 L89 185 119 213 105 229 0 218Z", .01, 2.02),
      leg([392,548],[193,749],[73,797],[17,859],
        "M136 666 L294 554 381 537 414 555 445 707 261 792 182 761 155 735Z",
        "M59 800 L95 749 193 739 206 765 119 812 73 814Z",
        "M0 801 L72 786 84 803 37 880 0 890Z", 1.01, 3.02),
      leg([567,400],[707,210],[612,137],[575,83],
        "M544 404 L566 277 685 198 729 203 716 299 625 374 581 416Z",
        "M596 146 L608 114 689 131 730 198 715 219 676 209 620 179Z",
        "M542 58 L604 61 622 138 606 153 551 114Z", 1.15, 3.14),
      leg([554,604],[621,804],[512,860],[454,937],
        "M528 599 L555 578 675 729 640 811 603 820 523 710Z",
        "M495 856 L599 801 637 787 637 835 527 876 500 873Z",
        "M425 920 L501 851 524 867 479 968 425 956Z", .16, 2.17),
      leg([690,371],[911,214],[1034,82],[1119,18],
        "M677 369 L791 217 906 180 927 222 844 303 789 334 726 372 707 367 696 372Z",
        "M898 211 L1017 59 1049 81 956 210 913 229Z",
        "M1020 72 L1096 0 1162 0 1141 70 1031 99Z", .31, 2.31),
      leg([696,649],[834,808],[968,928],[1046,1000],
        "M682 648 L705 641 769 688 788 703 865 805 819 837 719 753Z",
        "M819 812 L841 788 984 920 964 948 854 866Z",
        "M951 930 L971 914 1075 943 1078 1024 1003 1024Z", 1.30, 3.29)
    ];

    const ease = x => .5 - .5 * cos(PI * Math.max(0, Math.min(1, x)));
    const dot = (a,b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
    const between = (a,b) => [b[0]-a[0], b[1]-a[1], b[2]-a[2]];
    const along = (a,b,s) => [a[0]+b[0]*s, a[1]+b[1]*s, a[2]+b[2]*s];
    const length = v => hypot(...v);
    const normalize = v => v.map(n => n / length(v));

    // The two leg lengths constrain the knee to a circle. Use its natural bend
    // to pick a point on that circle, with the tarsus anchored during stance.
    function solve(leg, hip, ankle, rear) {
      // The hind knees sit higher, leaving the long rear legs a little bend
      // even at the farthest forward lean.
      const femur = [...between(leg.hip,leg.knee).slice(0,2), rear ? 129 : 97];
      const shin = [...between(leg.knee,leg.ankle).slice(0,2), rear ? -195 : -155];
      const stride = between(hip, ankle);
      const d = length(stride), axis = normalize(stride);
      const pole = normalize(along(femur, axis, -dot(femur,axis)));
      const reach = (dot(femur,femur)-dot(shin,shin)+d*d)/(2*d);
      const height = sqrt(Math.max(0, dot(femur,femur) - reach*reach));
      return along(along(hip, axis, reach), pole, height);
    }
    // Camera tilted just far enough above the page for raised limbs to foreshorten.
    const c = cos(.185), s = sin(.185);
    function project([x,y,z]) {
      return [679 + c*(x-520) + s*(y-505), 743 + .964*(c*(y-505) - s*(x-520)) - .266*z];
    }
    function pose(piece, from, to, start, end, width = 1) {
      const a = project(start), b = project(end);
      const u = to[0]-from[0], v = to[1]-from[1];
      const dx = b[0]-a[0], dy = b[1]-a[1];
      const height = (start[2]+end[2]) / 2;
      ctx.save();
      ctx.translate(...a);
      ctx.rotate(atan2(dy,dx));
      ctx.scale(hypot(dx,dy)/hypot(u,v), width);
      ctx.rotate(-atan2(v,u));
      ctx.translate(-from[0], -from[1]);
      ctx.shadowColor = root.dataset.ed === "night" ? "#050a08a0" : "#31261358";
      ctx.shadowBlur = unit * (5 + height * .41);
      ctx.shadowOffsetX = unit * height * .18;
      ctx.shadowOffsetY = unit * height * .42;
      ctx.drawImage(piece.plate, piece.left, piece.top, piece.w, piece.h);
      ctx.restore();
    }
    // Four uneven weight transfers. In the Short the front feet fold and
    // reach in turn, while the insect leans forward, checks itself, then goes.
    const duration = 5.25;
    const beats = [.16, 1.27, 2.24, 3.46, 4.49, duration];
    function gait(t) {
      const i = beats.findIndex(time => time > t);
      if (i === 0) return 0;
      if (i < 0) return beats.length - 1;
      return i - 1 + (t - beats[i-1]) / (beats[i] - beats[i-1]);
    }
    function draw(t, walking, curious, side) {
      const p = gait(t);
      const wake = ease(t/.55) * ease((duration-t)/1.05);
      const explore = curious ? side * ease(t/.91) * ease((3.9-t)/1.27) : 0;
      const wind = wake * (.76*sin(t*3.68-.63) + .24*sin(t*5.1+.33));
      const step = walking ? ease((p-.23)/1.52) + ease((p-2.21)/1.61) : 2;
      // Forward travel and rocking are independent, so planted feet take the load.
      const active = walking ? wake * ease((4.48-p)/.88) : 0;
      const surge = active * (.83*sin(2*PI*(p-.24)) + .17*sin(4*PI*(p-.18)));
      const weight = active * sin(PI*(p+.08));
      const shift = (2-step)*68 - 51*surge + (walking ? 0 : 12*wind);
      const yaw = .034*wind - .045*explore - .05*weight;
      const roll = .056*wind + .105*weight;
      const lift = 84 + 8*wind + 13*surge;
      const drift = 9*wind + 10*explore + 33*weight;
      const pitch = .044 + .032*wind - .049*surge;
      // Rigid thorax and wing covers tilt together. The head turns at the neck.
      function bodyPoint([x,y]) {
        const u = x-520, v = y-505;
        return [520+shift + u*cos(yaw)-v*sin(yaw)*cos(roll),
          505+drift + u*sin(yaw)+v*cos(yaw)*cos(roll), lift+v*sin(roll)+u*pitch];
      }

      ctx.clearRect(0,0,1980,1320);
      legs.forEach((leg,i) => {
        const sign = i%2 ? 1 : -1;
        const first = walking ? ease((p-leg.t1)/.58) : 1;
        const last = walking ? ease((p-leg.t2)/.64) : 1;
        const arc = sin(PI*first) + sin(PI*last);
        const front = i < 2;
        const tap = curious && front && side === sign ? ease((t-.13)/.82) * ease((2.52-t)/.89) : 0;
        // The leading leg lifts in toward the face before unfolding. Its opposite
        // stays down. The middle and rear pairs follow on shorter, lower arcs.
        const fold = front ? arc : 0;
        const swing = sin(2*PI*first) + sin(2*PI*last);
        const forward = 68*(2-first-last) - 36*tap + (front ? 65 : 12)*swing;
        const outward = sign * (17*arc - 91*fold + 17*tap);
        const rise = 54*arc + 73*fold + 37*tap;
        const hip = bodyPoint(leg.hip);
        const ankle = [leg.ankle[0]+forward, leg.ankle[1]+outward, 15+rise];
        const tip = [leg.tip[0]+forward+18*arc+21*fold, leg.tip[1]+outward*1.18, 1+rise*1.12];
        const knee = solve(leg, hip, ankle, i >= 4);
        pose(leg.foot,leg.ankle,leg.tip,ankle,tip);
        pose(leg.lower,leg.knee,leg.ankle,knee,ankle);
        pose(leg.upper,leg.hip,leg.knee,hip,knee);
      });

      const back = [1480,508], shoulder = [520,505];
      pose(body, shoulder, back, bodyPoint(shoulder), bodyPoint(back), cos(roll+.269));
      const neck = [363,498], hinge = bodyPoint(neck);
      const turn = yaw - .143*explore + .048*wind + .088*weight;
      function face([x,y]) {
        const u=x-neck[0], v=y-neck[1];
        return [hinge[0]+u*cos(turn)-v*sin(turn), hinge[1]+u*sin(turn)+v*cos(turn), hinge[2]-6];
      }
      const nose = [235,496];
      for (const [i,sign] of [[0,-1],[1,1]]) {
        const base = [236, i ? 510 : 478];
        const end = i ? [176,557] : [165,433];
        const pivot = face(base);
        const flick = wake * (.19*sin(7*t+sign) + .12*sin(11.3*t-2*sign) + .095*sign);
        const a = turn + flick, u = end[0]-base[0], v = end[1]-base[1];
        const probe = [pivot[0]+u*cos(a)-v*sin(a), pivot[1]+u*sin(a)+v*cos(a), pivot[2]+26*flick];
        pose(feelers[i],base,end,pivot,probe,detail ? 1 : 1.35);
      }
      pose(head,neck,nose,hinge,face(nose),.97);
    }

    // A short walk once, then long rests between small movements. No idle frame loop.
    let inView = false, walked = false, timer, frame, near = false;
    let started, walking, curious, side, replay = false;
    // The sizing preview can request a fresh walk without reloading the notebook.
    canvas.addEventListener("leaf-replay", () => {
      if (calm.matches) return;
      replay = true;
      if (awake()) move(0);
    });
    const awake = () => inView && !document.hidden && !calm.matches;
    function stop() {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      frame = 0;
    }
    function animate(now) {
      const time = (now - started) / 1000;
      if (time < duration) {
        draw(time, walking, curious, side);
        frame = requestAnimationFrame(animate);
      } else {
        frame = 0;
        draw(0, false, false, 0);
        timer = setTimeout(() => move(0), 9500 + Math.random() * 9500);
      }
    }
    function move(direction) {
      if (!awake()) return;
      stop();
      walking = !walked || replay;
      replay = false;
      walked = true;
      curious = !walking && !!direction;
      side = direction;
      started = performance.now();
      frame = requestAnimationFrame(animate);
    }
    function rest() {
      stop();
      near = false;
      draw(0, !walked && !calm.matches, false, 0);
      if (awake()) timer = setTimeout(() => move(0), replay ? 0 : walked ? 1900 : 600);
    }
    function notice(event) {
      if (!awake() || (frame && walking) || canvas.matches(":active")) return;
      const r = canvas.getBoundingClientRect();
      const x = event.clientX - r.left - r.width / 2, y = event.clientY - r.top - r.height / 2;
      const close = Math.hypot(x, y) < r.width * .85;
      if (close && !near && (!frame || !curious)) move(y > 0 ? 1 : -1);
      near = close && event.pointerType !== "touch";
    }
    new MutationObserver(() => {
      if (!frame) draw(0, !walked && !calm.matches, false, 0);
    }).observe(root, { attributes: true, attributeFilter: ["data-ed"] });
    document.addEventListener("visibilitychange", rest);
    calm.addEventListener("change", rest);
    document.addEventListener("pointermove", notice, { passive: true });
    document.addEventListener("pointerdown", notice, { passive: true });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        rest();
      }).observe(canvas);
    } else {
      inView = true;
    }
    rest();
  }
})();
