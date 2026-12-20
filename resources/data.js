/* Resources: one entry per saved link, newest first. To add one, copy an entry to the top.
   title, via (who shared it), url (where a click goes), note (one line, optional),
   media: [url, width, height] for the picture (a still, or the first frame of the clip).
   mp4: optional clip that plays on hover, saved in resources/clips/.
   list: optional lines of text shown under the tile. */
var RESOURCES = [
  { title: "14 repos that teach your AI agent motion", via: "Ethan (@Ethanm876)",
    url: "https://x.com/Ethanm876/status/2134425469118452122",
    media: ["https://pbs.twimg.com/amplify_video_thumb/2134425445647159296/img/WlnlBX7YDuQ_gO-9?format=jpg&name=small", 544, 680],
    mp4: "clips/motion-nav.mp4",
    note: "Animation and motion libraries to point an AI coding agent at. The post cuts off several repo names, so the full links are in the post.",
    list: ["flohoeller/aff…", "airbnb/lottie-…", "motion-canvas/…", "juliangarnier/…", "mattdesl/gifenc", "remotion-dev/s…", "konvajs/konva",
      "franciscop/ola", "motiondivision…", "jonobr1/two.js", "lume/lume", "ManimCommunity…", "CreateJS/Tween…", "jeremyckahn/sh…"] }
];
