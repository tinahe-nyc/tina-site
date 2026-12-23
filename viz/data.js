/* Viz: one entry per saved piece, newest first. To add one, copy an entry to the top.
   title, via (who shared it), url (where a click goes), note (one line, optional),
   media: [url, width, height] for the picture (a still, or the first frame of the clip).
   mp4: optional clip that plays on hover, saved in viz/clips/.
   list: optional lines of text shown under the tile. */
var VIZ = [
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
