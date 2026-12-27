/* Leaf insect for the notebook. The source is a dorsal texture, 1536 x 1024
   in model coordinates. Each joint is posed separately in 3D above the paper. */
(() => {
  const list = document.getElementById("quests-list");
  if (!list) return;
  const title = list.hasAttribute("data-full") && document.querySelector(".mast h1");
  const host = title || list;
  if (host.querySelector(".leaf-insect")) return;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx || !window.Path2D) return;
  canvas.className = "leaf-insect";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;pointer-events:none;height:auto;z-index:1;";
  if (title) {
    // Fit beside the title even on narrow screens, without moving the lettering.
    canvas.style.cssText += "left:100%;top:35%;width:min(21vw,calc(40vw - 40%),2em);" +
      "transform:translateY(-50%) rotate(38deg)";
  } else {
    // In the Almanac the insect still straddles the section rule.
    canvas.style.cssText += "top:-1px;right:0;width:clamp(128px,20vw,224px);" +
      "transform:translate(min(40%,calc(8% + max(18px,50vw - 500px))),-60%) rotate(79deg)";
  }
  if (getComputedStyle(host).position === "static") host.style.position = "relative";
  host.append(canvas);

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
    // Positions in the reference pose and the three surfaces of each leg.
    function leg(hip, knee, ankle, tip, upper, lower, foot) {
      return { hip, knee, ankle, tip, upper: part(upper), lower: part(lower), foot: part(foot) };
    }
    const legs = [
      leg([394,451],[233,228],[108,220],[28,183],
        "M177 259 L213 229 243 208 360 182 466 266 459 390 399 457 373 463 181 341Z",
        "M92 222 L108 183 226 183 250 218 214 236 185 263 105 252Z",
        "M0 151 L89 185 119 213 105 229 0 218Z"),
      leg([392,548],[193,749],[73,797],[17,859],
        "M136 666 L294 554 381 537 414 555 445 707 261 792 182 761 155 735Z",
        "M59 800 L95 749 193 739 206 765 119 812 73 814Z",
        "M0 801 L72 786 84 803 37 880 0 890Z"),
      leg([567,400],[707,210],[612,137],[575,83],
        "M544 404 L566 277 685 198 729 203 716 299 625 374 581 416Z",
        "M596 146 L608 114 689 131 730 198 715 219 676 209 620 179Z",
        "M542 58 L604 61 622 138 606 153 551 114Z"),
      leg([554,604],[621,804],[512,860],[454,937],
        "M528 599 L555 578 675 729 640 811 603 820 523 710Z",
        "M495 856 L599 801 637 787 637 835 527 876 500 873Z",
        "M425 920 L501 851 524 867 479 968 425 956Z"),
      leg([690,371],[911,214],[1034,82],[1119,18],
        "M677 369 L791 217 906 180 927 222 844 303 789 334 726 372 707 367 696 372Z",
        "M898 211 L1017 59 1049 81 956 210 913 229Z",
        "M1020 72 L1096 0 1162 0 1141 70 1031 99Z"),
      leg([696,649],[834,808],[968,928],[1046,1000],
        "M682 648 L705 641 769 688 788 703 865 805 819 837 719 753Z",
        "M819 812 L841 788 984 920 964 948 854 866Z",
        "M951 930 L971 914 1075 943 1078 1024 1003 1024Z")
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
    // Keep the near wing covers attached to the thorax. The distal abdomen
    // follows a constant-length arc in the insect's vertical plane. Project
    // adjoining cross sections onto one surface so it casts a single shadow.
    let shell;
    function backPose(shoulder, back, bodyPoint, yaw, pitch, roll, bend) {
      const base = bodyPoint(shoulder), tip0 = bodyPoint(back);
      const width = cos(roll+.269);
      if (bend < .001) {
        pose(body, shoulder, back, base, tip0, width);
        return tip0;
      }
      const a=project(base), b=project(tip0);
      const heading=atan2(b[1]-a[1],b[0]-a[0])-atan2(3,960);
      const across=[-sin(heading)*width,cos(heading)*width];
      const axial=hypot(b[0]-a[0],b[1]-a[1])/hypot(960,3);
      // Difference between a bent spine and a flat one at the same arc length.
      // The first 300 units behind the shoulder move with the chest.
      const radius=660/bend;
      function rib(x) {
        const d=Math.max(0,x-820), theta=pitch+d/radius;
        const dx=radius*(sin(theta)-sin(pitch))-d*cos(pitch);
        const dz=radius*(cos(pitch)-cos(theta))-d*sin(pitch);
        const p=[dx*cos(yaw),dx*sin(yaw),dz];
        const x0=(x-520)*axial;
        return [a[0]+cos(heading)*x0+c*p[0]+s*p[1],
          a[1]+sin(heading)*x0+.964*(c*p[1]-s*p[0])-.266*dz,dz,dx];
      }
      const last=rib(1480);
      const tip=[tip0[0]+last[3]*cos(yaw),tip0[1]+last[3]*sin(yaw),tip0[2]+last[2]];
      if(!shell) {
        const buf=document.createElement("canvas");
        buf.width=canvas.width; buf.height=canvas.height;
        shell=buf.getContext("2d");
        shell.imageSmoothingQuality="high";
      }
      const g=shell, tex=body.plate, k=tex.width/body.w;
      g.setTransform(1,0,0,1,0,0);
      g.clearRect(0,0,canvas.width,canvas.height);
      // Quads share a cross axis. A half-pixel overlap hides sampling seams.
      let lo=body.left, start=rib(lo);
      const count=22, finish=body.left+body.w;
      for(let j=0;j<=count;++j) {
        const hi=820+(finish-820)*j/count, end=rib(hi), span=hi-lo;
        const u=(end[0]-start[0])/span, v=(end[1]-start[1])/span;
        g.setTransform(unit*u,unit*v,unit*across[0],unit*across[1],unit*start[0],unit*start[1]);
        const extra=Math.min(finish-hi,.95/unit);
        g.drawImage(tex,(lo-body.left)*k,0,(span+extra)*k,tex.height,
          0,body.top-505,span+extra,body.h);
        lo=hi; start=end;
      }
      g.setTransform(1,0,0,1,0,0);
      const e=rib(820);
      const light=g.createLinearGradient(unit*e[0],unit*e[1],unit*last[0],unit*last[1]);
      light.addColorStop(0,"rgba(40,59,10,0)");
      light.addColorStop(.38,"rgba(47,55,7,"+bend*.08+")");
      light.addColorStop(.78,"rgba(255,240,147,"+bend*.13+")");
      light.addColorStop(1,"rgba(255,247,175,"+bend*.24+")");
      g.globalCompositeOperation="source-atop";
      g.fillStyle=light;g.fillRect(0,0,canvas.width,canvas.height);
      g.globalCompositeOperation="source-over";
      const high=(base[2]+tip0[2])*.5 + last[2]*.16;
      ctx.save();
      ctx.shadowColor = root.dataset.ed === "night" ? "#050a08a0" : "#31261358";
      ctx.shadowBlur=unit*(5+high*.41);
      ctx.shadowOffsetX=unit*high*.18;
      ctx.shadowOffsetY=unit*high*.42;
      ctx.drawImage(g.canvas,0,0,1980,1320);
      ctx.restore();
      return tip;
    }
    // Time in seconds, displacement along the midrib (forward is positive).
    // Hermite segments share velocities at each passing pose. At an actual
    // reversal the speed drops to zero. Flat sections are real holds.
    const duration = 5.25;
    function track(keys) {
      const slopes = keys.map(([x, y], i) => {
        if (!i || i === keys.length-1) return 0;
        const [l, a] = keys[i-1], [r, b] = keys[i+1];
        const u = (y-a)/(x-l), v = (b-y)/(r-x);
        return u*v <= 0 ? 0 : 2*u*v/(u+v);
      });
      return t => {
        if (t <= keys[0][0]) return keys[0][1];
        for (let i=1; i<keys.length; ++i) {
          const [r, b] = keys[i];
          if (t > r) continue;
          const [l, a] = keys[i-1], w = r-l, p = (t-l)/w;
          return a + p*p*(3-2*p)*(b-a) +
            p*(1-p)*w*((1-p)*slopes[i-1] - p*slopes[i]);
        }
        return keys[keys.length-1][1];
      };
    }
    // In the overhead reference (~5.8–8.2 s), the head moves ahead,
    // checks back, then travels farther while the other forefoot reaches.
    // Compress travel to the notebook margin and keep the support feet fixed.
    const walk = track([[0,0],[.19,-7],[.45,24],[.70,60],[.82,62],[1.1,17],
      [1.20,10],[1.36,36],[1.59,87],[1.83,115],[1.94,116],[2.22,65],
      [2.30,60],[2.53,95],[2.87,147],[3.02,149],[3.43,95],[3.58,92],
      [3.91,150],[4.14,180],[4.24,179],[4.69,145],[5.03,152]]);
    const balance = track([[0,0],[.30,-.33],[.87,.47],[1.29,.18],[1.64,-.71],
      [2.11,-.61],[2.39,-.82],[2.82,.52],[3.34,.34],[3.77,-.62],[4.24,-.51],
      [4.58,.17],[5.08,0]]);
    const steer = track([[0,0],[.45,.68],[1.14,-.57],[1.52,.22],[1.87,-.11],
      [2.26,-.73],[2.90,.82],[3.40,.37],[4.03,-.63],[4.64,.12],[5.10,0]]);
    // Hover in place. The uneven reversals follow the timing of the Short,
    // removing the net walk. Roll and height trail the weight transfer.
    const rock = track([[0,0],[.17,.08],[.40,.57],[.53,.47],[.66,-.31],
      [.78,-.69],[.91,-.44],[1.03,.16],[1.19,.67],[1.36,1],[1.49,.96],
      [1.65,.17],[1.78,-.66],[1.85,-.72],[2.01,-.33],[2.26,.52],
      [2.44,.74],[2.57,.64],[2.94,-.45],[3.06,-.48],[3.48,.23],
      [3.56,.23],[3.94,-.11],[4.37,.024],[4.64,0]]);
    const lean = track([[0,0],[.27,-.33],[.50,-.56],[.79,.46],[1.06,.93],
      [1.50,.17],[1.85,-.62],[2.15,-.15],[2.59,.32],[3.02,-.23],
      [3.56,.25],[4.19,-.06],[4.53,0]]);
    const trim = track([[0,0],[.41,.5],[.76,-.44],[1.08,.71],[1.43,.1],
      [1.81,.91],[2.06,.52],[2.41,-.95],[2.82,-.21],[3.17,.28],
      [3.65,-.09],[4.15,0]]);
    const quiet = track([[0,0],[.52,0],[.82,.22],[1.23,-.28],[1.72,.11],
      [2.10,0],[2.82,0],[3.29,.47],[3.69,-.09],[4.2,0]]);
    // Each leg has two swing phases [takeoff, duration, next ground x offset].
    const steps = [
      [[.14,.49,89],[2.12,.55,0]], [[1.09,.53,50],[3.38,.42,0]],
      [[1.29,.33,53],[3.49,.33,0]], [[.31,.30,97],[2.39,.32,0]],
      [[.36,.36,88],[2.56,.36,0]], [[1.38,.29,48],[3.64,.36,0]]
    ];
    const pulse = (t, a, b, c) => ease((t-a)/(b-a)) * ease((c-t)/(c-b));
    // Three responses to a visitor. Body sway remains small. A leg can
    // search for a new foothold while the rest of the insect waits.
    const actions = [
      {clock: track([[0,0],[.4,.31],[1.05,.9],[1.58,1.36],[2.1,1.83],[3.17,2.74],[4.94,4.88]]),
       strength:1,
       lead:track([[0,0],[.20,0],[.44,.24],[.69,.89],[.85,1],[1.12,.63],[1.23,.63],[1.48,.85],[1.79,.30],[2.03,0]]),
       other:track([[0,0],[1.93,0],[2.28,.56],[2.46,.39],[2.85,0]]),
       bend:track([[0,0],[1.29,0],[1.67,.13],[2.11,.29],[2.62,.09],[3.14,0]])},
      {clock:track([[0,0],[.48,.48],[.91,.77],[1.53,1.24],[2.25,1.75],[2.68,1.87],[3.36,2.39],[3.85,2.94],[5.05,4.84]]),
       strength:.85,
       lead:track([[0,0],[.48,0],[.85,.57],[1.1,.64],[1.43,0]]),
       other:track([[0,0],[2.62,0],[3.15,.75],[3.34,.71],[3.88,0]]),
       bend:track([[0,0],[.68,0],[1.23,.22],[1.74,.77],[2.12,.96],[2.41,.92],[2.96,.47],[3.37,.12],[3.88,0]])},
      {clock:track([[0,0],[.46,.56],[.81,.78],[1.04,.85],[1.96,.85],[2.72,1.37],[3.17,1.85],[3.85,2.51],[5.11,4.94]]),
       strength:.72,
       lead:track([[0,0],[.28,0],[.61,.39],[.93,.22],[1.96,.22],[2.29,.74],[2.47,.90],[2.73,.65],[3.02,.70],[3.36,0]]),
       other:()=>0, bend:()=>0}
    ];
    const REACH = 0, CURL = 1, HESITATE = 2;
    let response = REACH, previous = null;
    function nextResponse() {
      // Start with a reach. Save the curl for occasional visits and avoid repeats.
      if (previous === null) response = REACH;
      else if (previous === CURL) response = Math.random() < .5 ? REACH : HESITATE;
      else if (Math.random() < .2) response = CURL;
      else response = previous === REACH ? HESITATE : REACH;
      previous = response;
    }
    function draw(t, walking, curious, side, h = t) {
      const go = walking ? 1 : 0;
      const standing = walking ? ease((t-4.16)/.86) : 1;
      const interest = curious ? ease(h/.24)*ease((duration-h)/.46) : 0;
      const mix = (1-standing)*interest;
      const action=actions[response];
      const beat=curious ? action.clock(h) : h;
      const gust = curious ? (.53 + .47*standing)*action.strength : 0;
      const bend=curious ? standing*action.bend(h) : 0;
      const still = walking ? 0 : quiet(t) * (curious ? 1-ease(h/.26) : 1);
      const bias = go*balance(t)*(1-.5*mix);
      const lead = gust*rock(beat);
      const lateral = gust*side*lean(beat);
      const turnIn = go*steer(t)*(1-.5*mix) + gust*side*trim(beat);
      const load = go*(walk(t) - walk(t-.24))/54;
      // During a walk, a new sway progressively takes over the rocking
      // component. Keep the footfall schedule and the overall travel.
      const travel = walk(t) + .55*mix*(152*ease((t+.23)/4.5)-walk(t));
      const shift = go*(152-travel) - 78*lead - 9*still;
      const drift = 22*bias + 29*lateral + 4*still;
      const yaw = .067*turnIn + .016*still;
      const roll = .11*go*balance(t-.1) + .14*gust*side*lean(beat-.09) + .028*still;
      const lift = 84 + 11*load + 15*gust*rock(beat-.08) + 4*still;
      const pitch = .044 - .039*load + .081*gust*rock(beat-.14) + .024*still;
      const cy=cos(yaw), sy=sin(yaw), cr=cos(roll), sr=sin(roll);
      const cp=cos(pitch), sp=sin(pitch);
      function bodyPoint([x,y]) {
        const u = (x-520)*cp - (y-505)*sr*sp, v = (y-505)*cr;
        return [520+shift + u*cy-v*sy, 505+drift + u*sy+v*cy,
          lift+(x-520)*sp+(y-505)*sr*cp];
      }

      ctx.clearRect(0,0,1980,1320);
      legs.forEach((leg,i) => {
        const sign = i%2 ? 1 : -1, front = i < 2;
        let forward = 152*go, arc = 0, flex = 0;
        if (walking) for (const [start, span, to] of steps[i]) {
          const u = ease((t-start)/span);
          forward += (to-forward)*u;
          arc += sin(PI*u);
          flex += sin(2*PI*u);
        }
        // A front foot first unloads and folds inward, then unfolds.
        // The opposing middle foot remains planted on the paper.
        const first=side===sign;
        const search=front && curious ? (first ? action.lead(h) : action.other(h))*standing : 0;
        const tuck=front ? 47*arc : -9*arc;
        forward += (front ? 14 : 3)*flex;
        const outward=-sign*tuck, rise=(front ? 96 : i<4 ? 49 : 39)*arc;
        const hip = bodyPoint(leg.hip);
        let ankle = [leg.ankle[0]+forward, leg.ankle[1]+outward, 15+rise];
        let tip = [leg.tip[0]+forward + (front ? 24 : 9)*arc,
          leg.tip[1]+outward*1.16, 1+rise*1.11];
        if (search>0) {
          // Reach by rotating the leg about its hip. The tarsus trails the
          // shin, then opens a little as if testing for contact.
          const sweep=sign*(first ? .48 : .39)*search;
          const footAngle=sweep+sign*search*(.19+.17*sin(8*h+i));
          const x=ankle[0]-hip[0], y=ankle[1]-hip[1];
          const u=tip[0]-ankle[0], v=tip[1]-ankle[1];
          const reduce=1-.04*search;
          const up=search*(119+13*cos(7*h));
          ankle=[hip[0]+(x*cos(sweep)-y*sin(sweep))*reduce,
            hip[1]+(x*sin(sweep)+y*cos(sweep))*reduce,ankle[2]+up];
          const tilt=search*(.28+.14*sin(7*h));
          tip=[ankle[0]+(u*cos(footAngle)-v*sin(footAngle))*cos(tilt),
            ankle[1]+(u*sin(footAngle)+v*cos(footAngle))*cos(tilt),
            ankle[2]-14+hypot(u,v)*sin(tilt)];
        }
        const knee = solve(leg, hip, ankle, i >= 4);
        pose(leg.foot,leg.ankle,leg.tip,ankle,tip);
        pose(leg.lower,leg.knee,leg.ankle,knee,ankle);
        pose(leg.upper,leg.hip,leg.knee,hip,knee);
      });

      const back = [1480,508], shoulder = [520,505];
      const tipBack=backPose(shoulder,back,bodyPoint,yaw,pitch,roll,bend);
      const neck = [363,498], hinge = bodyPoint(neck);
      const attend=curious ? side*(action.lead(h)-action.other(h))*standing : 0;
      const turn = yaw*.6 + .071*bias - .085*lateral + .086*still - .094*attend;
      function face([x,y]) {
        const u=x-neck[0], v=y-neck[1];
        return [hinge[0]+u*cos(turn)-v*sin(turn), hinge[1]+u*sin(turn)+v*cos(turn), hinge[2]-6];
      }
      const nose = [235,496];
      for (const [i,sign] of [[0,-1],[1,1]]) {
        const base = [236, i ? 510 : 478];
        const end = i ? [176,557] : [165,433];
        const pivot = face(base);
        const probeAngle = probeTime => sign*(.29*pulse(probeTime,.08+i*.22,.35+i*.18,.85+i*.28)
          - .19*pulse(probeTime,1.59+i*.55,1.90+i*.52,2.34+i*.49)
          + .24*pulse(probeTime,3.53-i*.17,3.72-i*.21,4.41-i*.23));
        const flick = (1-interest)*probeAngle(t) + interest*probeAngle(beat) + .09*turnIn - .11*lateral + interest*sign*(sign===side ? .28 : -.11)*pulse(h,1.27,1.57,1.82);
        const a = turn + flick, u = end[0]-base[0], v = end[1]-base[1];
        const probe = [pivot[0]+u*cos(a)-v*sin(a), pivot[1]+u*sin(a)+v*cos(a), pivot[2]+26*flick];
        pose(feelers[i],base,end,pivot,probe,detail ? 1 : 1.35);
      }
      pose(head,neck,nose,hinge,face(nose),.97);
    }

    // A short walk once, then long rests between small movements. No idle frame loop.
    let inView = false, walked = false, timer, frame, near = false;
    let started = -Infinity, stirred = -Infinity, walking = false, side = 1, replay = false;
    // The sizing preview can request a fresh walk without reloading the notebook.
    canvas.addEventListener("leaf-replay", () => {
      if (calm.matches) return;
      replay = true;
      if (awake()) move();
    });
    const awake = () => inView && !document.hidden && !calm.matches;
    function stop() {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      frame = 0;
    }
    function animate(now) {
      // A hover can arrive mid-stride. Keep the feet on their original clock
      // while the gust starts at zero and continues after the last step.
      const time = Math.max(0, (now - started) / 1000);
      const h = Math.max(0, (now - stirred) / 1000);
      if (time < duration || h < duration) {
        draw(Math.min(time, duration), walking, h < duration, side, Math.min(h, duration));
        frame = requestAnimationFrame(animate);
      } else {
        frame = 0;
        draw(0, false, false, 0);
        timer = setTimeout(move, 9500 + Math.random() * 9500);
      }
    }
    function move() {
      if (!awake()) return;
      stop();
      walking = !walked || replay;
      replay = false;
      walked = true;
      stirred = -Infinity;
      started = performance.now();
      frame = requestAnimationFrame(animate);
    }
    function rest() {
      stop();
      started = stirred = -Infinity;
      walking = false;
      near = false;
      draw(0, !walked && !calm.matches, false, 0);
      if (awake()) timer = setTimeout(move, replay ? 0 : walked ? 1900 : 600);
    }
    function notice(event) {
      const tap = event.pointerType === "touch";
      if (!awake() || (tap && event.type !== "pointerup") || canvas.matches(":active, .moving")) return;
      const r = canvas.getBoundingClientRect();
      const x = event.clientX - r.left - r.width / 2, y = event.clientY - r.top - r.height / 2;
      if (Math.abs(x) > r.width/2 || Math.abs(y) > r.height/2) {
        near = false;
        return;
      }
      // Test in the rotated insect's coordinates, leaving the underlying
      // notebook links clickable. A small dead band prevents edge chatter.
      const transform = getComputedStyle(canvas).transform;
      const {a,b} = transform === "none" ? {a:1,b:0} : new DOMMatrixReadOnly(transform);
      const u = (a*x + b*y) / canvas.offsetWidth;
      const v = (a*y - b*x) / canvas.offsetHeight;
      const d = hypot(u/.44, v/.4);
      const entered = d < 1 && (!near || tap);
      near = !tap && d < (near ? 1.12 : 1);
      if (!entered || performance.now() - stirred < duration*1000) return;
      if (!walked) move();
      clearTimeout(timer);
      nextResponse();
      side = v > 0 ? -1 : 1;
      stirred = performance.now();
      if (!frame) frame = requestAnimationFrame(animate);
    }
    new MutationObserver(() => {
      if (!frame) draw(0, !walked && !calm.matches, false, 0);
    }).observe(root, { attributes: true, attributeFilter: ["data-ed"] });
    document.addEventListener("visibilitychange", rest);
    calm.addEventListener("change", rest);
    document.addEventListener("pointermove", notice, { passive: true });
    document.addEventListener("pointerdown", notice, { passive: true });
    document.addEventListener("pointerup", notice, { passive: true });
    document.addEventListener("pointerout", event => {
      if (!event.relatedTarget) near = false;
    }, { passive: true });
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
