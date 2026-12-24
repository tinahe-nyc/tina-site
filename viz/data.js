/* Viz: one entry per saved piece, newest first. To add one, copy an entry to the top.
   title, via (who shared it), url (where the opened title links), note (one line, optional),
   media: [url, width, height] for the picture (a still, or the first frame of the clip).
   mp4: optional clip that plays on hover, saved in viz/clips/.
   list: optional lines of text shown when the tile is open. */
var VIZ = [
  { title: "A dashboard that isn't boring", via: "Renalda Aji (@renald_aji)",
    url: "https://x.com/renald_aji/status/2136118541913129308",
    media: ["https://pbs.twimg.com/amplify_video_thumb/2136118303118737409/img/px5Z01ujamQobzJg?format=jpg&name=small", 680, 510],
    mp4: "clips/email-dashboard.mp4",
    note: "A soft pink and lavender email-marketing dashboard: an A/B funnel, revenue bars with hover tooltips, and a ranked list of top links." },
  { title: "A paper with interactive figures", via: "Marcin Junczys-Dowmunt (@emjotde)",
    url: "https://x.com/emjotde/status/2135896998746431493",
    media: ["https://pbs.twimg.com/amplify_video_thumb/2135896899706368001/img/KsQu45ZogFKSGSSl?format=jpg&name=small", 680, 437],
    mp4: "clips/interactive-paper.mp4",
    note: "A neon-style HTML paper with a fully interactive 3D figure on a dark page. The author argues this should replace the PDF for scientific publishing." },
  { title: "36 ways to change a number", via: "Isk (@iskunzhenbai)",
    url: "https://x.com/iskunzhenbai/status/2135660935322734935",
    media: ["https://pbs.twimg.com/amplify_video_thumb/2135644057087131648/img/GRencF9Rhvr1W33S?format=jpg&name=small", 544, 680],
    mp4: "clips/change-a-number.mp4",
    note: "A dark grid of animated numbers, counting, flipping and rolling like a slot machine. The post lists 8 open-source libraries for it (in Chinese).",
    list: ["pqina/flip", "barvian/number-flow", "inorganik/countUp.js", "almond-bongbong/react-slot-counter", "objectivehtml/FlipClock",
      "glennreyes/react-countup", "vydimitrov/use-count-up", "Rednegniw/number-flow-react-native"] },
  { title: "Matrix transforms, with a cat", via: "shuai chen (@shuaichen66cxy)",
    url: "https://x.com/shuaichen66cxy/status/2135563291535585772",
    media: ["https://pbs.twimg.com/tweet_video_thumb/HaKIHfUawAAPpPQ?format=jpg&name=small", 358, 202],
    mp4: "clips/matrix-cat.mp4",
    note: "Linear algebra in ten seconds: a cat is rotated, shrunk and shifted as each matrix changes beneath it." },
  { title: "16 ways data should move", via: "Guanmo (@guanmo_ai)",
    url: "https://x.com/guanmo_ai/status/2135704724468838894",
    media: ["https://pbs.twimg.com/amplify_video_thumb/2135692828705722368/img/-Ylq-SY7n9YieU88?format=jpg&name=small", 544, 680],
    mp4: "clips/data-should-move.mp4",
    note: "A grid of animated charts in a muted palette with orange accents, each easing into place with smooth physics." }
];
