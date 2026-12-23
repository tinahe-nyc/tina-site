/* Resources: one entry per saved link, newest first. To add one, copy an entry to the top.
   title, via (who shared it), url (where a click goes), note (one line, optional),
   media: [url, width, height] for the picture (a still, or the first frame of the clip).
   mp4: optional clip that plays on hover, saved in resources/clips/.
   list: optional lines of text shown under the tile. */
var RESOURCES = [
  { title: "14 techniques to make LLM inference cheaper and faster", via: "Kalyan KS (@kalyan_kpl)",
    url: "https://x.com/kalyan_kpl/status/2135322263465459831",
    media: ["https://pbs.twimg.com/tweet_video_thumb/HaIv5sAbYAAw7mY?format=jpg&name=small", 544, 680],
    mp4: "clips/llm-inference.mp4",
    note: "A looping black-and-white diagram for each technique, laid out as a grid of small animations.",
    list: ["KV cache", "Prompt caching", "Speculative decoding", "Continuous batching", "Paged attention", "Flash attention", "Quantization",
      "Mixture of Experts (MoE)", "Sliding window", "Distillation", "Model routing", "Semantic cache", "Parallel tool calls", "Context trimming"] },
  { title: "9 LLM optimization concepts", via: "Yarchi (@undefinedki)",
    url: "https://x.com/undefinedki/status/2135793178758246724",
    media: ["https://pbs.twimg.com/amplify_video_thumb/2135793144012713984/img/8egwJnGn0f75ENwh?format=jpg&name=small", 544, 680],
    mp4: "clips/llm-optimization.mp4",
    note: "An animated explainer of how to run models faster and cheaper. Engines like vLLM and SGLang bundle most of these.",
    list: ["KV cache", "PagedAttention", "Quantization", "FlashAttention", "Speculative decoding", "Sliding window attention", "Continuous batching",
      "Mixture of Experts (MoE)", "Tensor parallelism"] },
  { title: "Slop Sans", via: "Michael (@michael_chomsky)",
    url: "https://x.com/michael_chomsky/status/2135554079753711864",
    media: ["https://pbs.twimg.com/amplify_video_thumb/2135551558842753024/img/atBPeYkXdcLBmK4b?format=jpg&name=small", 680, 383],
    mp4: "clips/slop-sans.mp4",
    note: "A 697 KB font that underlines AI cliches as you type, with no JavaScript. A 9B-parameter model was distilled into OpenType positioning tables." },
  { title: "Community Sans", via: "Clement Rog (@clementrog)",
    url: "https://communitysans.com",
    media: ["https://pbs.twimg.com/amplify_video_thumb/2135160936675606528/img/ebdjE0qO4ODre71c?format=jpg&name=small", 544, 680],
    mp4: "clips/community-sans.mp4",
    note: "A free font where every letter is the average of everyone who drew it. 160,000 drawings came in over 6 days, and you can add yours." },
  { title: "14 repos that teach your AI agent motion", via: "Ethan (@Ethanm876)",
    url: "https://x.com/Ethanm876/status/2134425469118452122",
    media: ["https://pbs.twimg.com/amplify_video_thumb/2134425445647159296/img/WlnlBX7YDuQ_gO-9?format=jpg&name=small", 544, 680],
    mp4: "clips/motion-nav.mp4",
    note: "Animation and motion libraries to point an AI coding agent at. The post cuts off several repo names, so the full links are in the post.",
    list: ["flohoeller/aff…", "airbnb/lottie-…", "motion-canvas/…", "juliangarnier/…", "mattdesl/gifenc", "remotion-dev/s…", "konvajs/konva",
      "franciscop/ola", "motiondivision…", "jonobr1/two.js", "lume/lume", "ManimCommunity…", "CreateJS/Tween…", "jeremyckahn/sh…"] }
];
