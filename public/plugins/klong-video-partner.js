// Klong AI Official Downstream Video Plugin for New API (API v1)
// 小恐龙 API（https://api.klong.lat）官方全系视频下游对接插件 v1.20.0
//
// 快速安装（下游 New API 站长仅需 3 步）：
// 1. 在 New API 管理后台「任务插件」上传本文件并点击「启用」。
// 2. 在「渠道」新建渠道 -> 类型选「任务插件」，绑定「小恐龙视频官方插件」：
//    - 接口地址（Base URL）：https://api.klong.lat
//    - 密钥（API Key）：填入你在 https://api.klong.lat 创建的「视频分组」令牌
//    - 模型：一键填入全部 28 款模型并保存
// 3. 在「模型定价」中为各模型设置你的对外售价即可开卖（自动支持本地文件直传、Base64、按秒/一口价/参考视频实测补差计费、失败自动退费与后台制品预览）。

const DEFAULT_BASE_URL = "https://api.klong.lat";

const MAX_IMAGE_BYTES = 30 * 1024 * 1024;
const MAX_VIDEO_BYTES = 200 * 1024 * 1024;
const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
const MAX_TOTAL_UPLOAD_BYTES = 200 * 1024 * 1024;

const MODEL_SPECS = {
  "grok-imagine-video-1.5": {
    billing: "per_second",
    defaultSeconds: 6,
    minSeconds: 1,
    maxSeconds: 15,
    resolutions: ["480p", "720p", "1080p"],
    defaultResolution: "480p",
  },
  "minimax-h3": {
    billing: "per_second",
    defaultSeconds: 5,
    minSeconds: 2,
    maxSeconds: 30,
    resolutions: ["480p", "768p", "1088p"],
    defaultResolution: "480p",
  },
  "seedance2.0-mini": {
    billing: "per_second",
    defaultSeconds: 4,
    minSeconds: 4,
    maxSeconds: 15,
    resolutions: ["480p", "720p"],
    defaultResolution: "480p",
  },
  "seedance2.0-fast": {
    billing: "per_second",
    defaultSeconds: 4,
    minSeconds: 4,
    maxSeconds: 15,
    resolutions: ["480p", "720p"],
    defaultResolution: "480p",
  },
  "wan-3.0": {
    billing: "per_second",
    defaultSeconds: 5,
    minSeconds: 2,
    maxSeconds: 30,
    resolutions: ["480p", "720p", "1080p"],
    defaultResolution: "480p",
  },
  "happywan": {
    billing: "per_second_plus_ref",
    defaultSeconds: 5,
    minSeconds: 4,
    maxSeconds: 45,
    resolutions: ["480p", "720p", "1080p"],
    defaultResolution: "480p",
  },
  "happywan-官方满血": {
    billing: "per_second_plus_ref",
    defaultSeconds: 5,
    minSeconds: 4,
    maxSeconds: 45,
    allowAutoDuration: true,
    resolutions: ["480p", "720p", "1080p"],
    defaultResolution: "720p",
  },
  "happywan-fixed": {
    billing: "per_request_res",
    defaultSeconds: 5,
    minSeconds: 5,
    clampMinSecondsFrom: 4,
    maxSeconds: 45,
    resolutions: ["480p", "720p"],
    defaultResolution: "720p",
  },
  "seedance2.0": {
    billing: "per_second",
    defaultSeconds: 4,
    minSeconds: 4,
    maxSeconds: 15,
    resolutions: ["480p", "720p", "1080p", "4k"],
    defaultResolution: "480p",
  },
  "seedance2.5-flash": {
    billing: "per_second",
    defaultSeconds: 4,
    minSeconds: 4,
    maxSeconds: 30,
    resolutions: ["480p", "720p"],
    defaultResolution: "480p",
  },
  "seedance2.5": {
    billing: "per_second_video_ref",
    defaultSeconds: 4,
    minSeconds: 4,
    maxSeconds: 30,
    resolutions: ["480p", "720p", "1080p", "4k"],
    defaultResolution: "480p",
  },
  "seedance2.6": {
    billing: "per_second_video_ref",
    defaultSeconds: 5,
    minSeconds: 4,
    maxSeconds: 30,
    resolutions: ["720p", "1080p", "4k"],
    defaultResolution: "720p",
  },
  "seedance2.6-flash": {
    billing: "per_second_video_ref",
    defaultSeconds: 5,
    minSeconds: 4,
    maxSeconds: 30,
    resolutions: ["480p", "720p", "1080p"],
    defaultResolution: "720p",
  },
  "seedance2.5-eco": {
    billing: "per_second_plus_ref",
    defaultSeconds: 10,
    minSeconds: 10,
    maxSeconds: 30,
    resolutions: ["480p", "720p", "1080p"],
    defaultResolution: "480p",
  },
  "seedance2.6-eco": {
    billing: "per_second_plus_ref",
    defaultSeconds: 10,
    minSeconds: 10,
    maxSeconds: 30,
    resolutions: ["720p", "1080p", "4k"],
    defaultResolution: "720p",
  },
  "muse-video": {
    billing: "per_second_only",
    defaultSeconds: 4,
    minSeconds: 4,
    maxSeconds: 30,
    resolutions: ["720p", "1080p"],
    defaultResolution: "720p",
  },
  "seedance2.5-fixed": {
    billing: "per_request",
    defaultSeconds: 5,
    minSeconds: 4,
    maxSeconds: 30,
    resolutions: ["720p"],
    defaultResolution: "720p",
  },
  "seedance2.0-fixed": {
    billing: "flat_plus_ref",
    defaultSeconds: 4,
    minSeconds: 4,
    maxSeconds: 15,
    resolutions: ["480p", "720p", "1080p", "4k"],
    defaultResolution: "480p",
  },
  "seedance2.0-fast-fixed": {
    billing: "flat_plus_ref",
    defaultSeconds: 4,
    minSeconds: 4,
    maxSeconds: 15,
    resolutions: ["480p", "720p"],
    defaultResolution: "480p",
  },
  "seedance2.5-flash-fixed": {
    billing: "flat_plus_ref",
    defaultSeconds: 5,
    minSeconds: 4,
    maxSeconds: 30,
    resolutions: ["480p", "720p"],
    defaultResolution: "480p",
  },
  "seedance2.6-flash-fixed": {
    billing: "flat_plus_ref",
    defaultSeconds: 5,
    minSeconds: 4,
    maxSeconds: 30,
    resolutions: ["720p"],
    defaultResolution: "720p",
  },
  "magi2": {
    billing: "per_second",
    defaultSeconds: 5,
    minSeconds: 2,
    maxSeconds: 30,
    resolutions: ["480p", "768p", "1088p"],
    defaultResolution: "480p",
  },
  "magi2-fixed": {
    billing: "per_request",
    defaultSeconds: 5,
    minSeconds: 5,
    clampMinSecondsFrom: 4,
    maxSeconds: 30,
    resolutions: ["1080p"],
    defaultResolution: "1080p",
  },
  "magi2.5-fixed": {
    billing: "per_request",
    defaultSeconds: 5,
    minSeconds: 4,
    maxSeconds: 30,
    resolutions: ["1080p"],
    defaultResolution: "1080p",
  },
  "kling-4.5": {
    billing: "per_second",
    defaultSeconds: 5,
    minSeconds: 4,
    maxSeconds: 45,
    resolutions: ["480p", "1080p"],
    defaultResolution: "1080p",
  },
  "pixverse-v7": {
    billing: "per_second_plus_ref",
    defaultSeconds: 5,
    minSeconds: 4,
    maxSeconds: 60,
    resolutions: ["480p", "720p", "1080p", "2k"],
    defaultResolution: "480p",
  },
  "gemini-omni-1.2-flash": {
    billing: "per_second",
    defaultSeconds: 5,
    minSeconds: 3,
    maxSeconds: 15,
    resolutions: ["360p", "720p", "1080p", "4k"],
    defaultResolution: "720p",
  },
  "视频超分": {
    billing: "per_second_only",
    multipartVideoOnly: true,
    defaultSeconds: 1,
    minSeconds: 1,
    maxSeconds: 7200,
    resolutions: [],
    defaultResolution: "",
  },
};

const ALL_MODELS = Object.keys(MODEL_SPECS);
const MODEL_CASES = new Map(ALL_MODELS.map((m) => [m.toLowerCase(), m]));
MODEL_CASES.set("muse-video-2.0", "muse-video");
MODEL_CASES.set("muse-video-2", "muse-video");

const ALLOWED_FIELDS = new Set([
  "model", "prompt", "content", "negative_prompt", "seconds", "duration", "size", "resolution", "ratio", "aspect_ratio", "orientation", "width", "height", "n",
  "count", "num_outputs", "sample_count", "user", "quality", "response_format",
  "enable_audio", "generate_audio", "generateAudio", "camera_fixed", "fps", "extra_parameters", "watermark",
  "mute_voice", "mute_speech", "mute_character", "silent_speech", "no_speech", "mute",
  "camera_motion", "motion", "style_preset", "custom_style", "skill_preset", "skills", "transition_skill", "custom_skill", "prompt_policy",
  "draft", "draft_task_id", "return_last_frame", "omni_reference_task_type",
  "task", "task_mode", "mode", "video_url", "previous_video", "previousVideo",
  "input_reference", "image", "image_url", "reference_image",
  "first_frame", "firstFrame", "start_image_url", "first_image", "first_frame_url", "first_image_url", "start_frame",
  "last_frame", "lastFrame", "end_image_url", "last_image", "last_frame_url", "last_image_url", "end_frame", "end_image",
  "images", "reference_images", "referenceImages", "reference_image_urls", "image_urls",
  "video", "videos", "reference_videos", "referenceVideos", "video_urls", "file", "input_video", "idempotency_key",
  "audio", "audios", "reference_audios", "referenceAudios", "audio_urls", "audio_url",
  "driving_audio", "drivingAudio", "driving_audio_url",
  "references", "filePaths", "file_paths",
  "seed", "style", "extra", "metadata",
]);

const ARRAY_FORM_FIELDS = new Set([
  "images", "reference_images", "referenceImages", "reference_image_urls", "image_urls",
  "videos", "reference_videos", "referenceVideos", "video_urls",
  "audios", "reference_audios", "referenceAudios", "audio_urls",
  "filePaths", "file_paths",
]);

const JSON_FORM_FIELDS = new Set([
  "content", "references", "extra", "extra_parameters", "metadata",
  "previous_video", "previousVideo", "skill_preset", "skills", "transition_skill",
  "images", "reference_images", "referenceImages", "reference_image_urls", "image_urls",
  "videos", "reference_videos", "referenceVideos", "video_urls",
  "audios", "reference_audios", "referenceAudios", "audio_urls",
  "filePaths", "file_paths",
]);

const SINGLE_FILE_FIELDS = new Set([
  "input_reference", "image", "reference_image",
  "first_frame", "firstFrame", "start_image_url", "first_frame_url", "first_image", "first_image_url", "start_frame",
  "last_frame", "lastFrame", "end_image_url", "last_frame_url", "last_image", "last_image_url", "end_frame", "end_image",
  "video", "video_url", "previous_video", "previousVideo", "file", "input_video", "audio",
  "driving_audio", "drivingAudio", "driving_audio_url",
]);

const MULTI_FILE_FIELDS = new Set([
  "images", "reference_images", "referenceImages",
  "videos", "reference_videos", "referenceVideos",
  "audios", "reference_audios", "referenceAudios",
]);

const SECONDS_FIELD = {
  type: "number",
  unit: "second",
  description: {en: "Billable video seconds", zh: "计费视频秒数"},
};

const REQUESTS_FIELD = {
  type: "number",
  unit: "count",
  description: {en: "Video generation requests", zh: "视频生成次数"},
};

const REQUESTS_CLIP_FIELD = {
  type: "number",
  unit: "count",
  unitLabel: {en: "clip", zh: "条"},
  description: {en: "Flat price", zh: "一口价"},
};

const SECONDS_GEN_FIELD = {
  type: "number",
  unit: "second",
  description: {en: "Generation price", zh: "生成单价"},
};

const VIDEO_REF_SECONDS_FIELD = {
  type: "number",
  unit: "second",
  description: {
    en: "+ Ref video extra charge (added per ref sec, $0 if omitted)",
    zh: "+ 参考视频额外收费（按时长叠加，未传不收）",
  },
};

const EXAMPLES_SD_FIXED_4 = [
  {label: "480P 一口价 1 条（无参考视频）", facts: {resolution: "480p", requests: 1, video_ref_seconds: 0}},
  {label: "720P 一口价 1 条（无参考视频）", facts: {resolution: "720p", requests: 1, video_ref_seconds: 0}},
  {label: "1080P 一口价 1 条 + 参考视频 10s（额外加收）", facts: {resolution: "1080p", requests: 1, video_ref_seconds: 10}},
  {label: "4K 一口价 1 条（无参考视频）", facts: {resolution: "4k", requests: 1, video_ref_seconds: 0}},
];

const EXAMPLES_SD_FIXED_2 = [
  {label: "480P 一口价 1 条（无参考视频）", facts: {resolution: "480p", requests: 1, video_ref_seconds: 0}},
  {label: "480P 一口价 1 条 + 参考视频 10s（额外加收）", facts: {resolution: "480p", requests: 1, video_ref_seconds: 10}},
  {label: "720P 一口价 1 条（无参考视频）", facts: {resolution: "720p", requests: 1, video_ref_seconds: 0}},
  {label: "720P 一口价 1 条 + 参考视频 10s（额外加收）", facts: {resolution: "720p", requests: 1, video_ref_seconds: 10}},
];

const EXAMPLES_SD_FIXED_720P = [
  {label: "720P 一口价 1 条（无参考视频）", facts: {resolution: "720p", requests: 1, video_ref_seconds: 0}},
  {label: "720P 一口价 1 条 + 参考视频 10s（额外加收）", facts: {resolution: "720p", requests: 1, video_ref_seconds: 10}},
];

const EXAMPLES_HW_FIXED = [
  {label: "480P 一口价 1 条（5-45s 同价，含参考视频不加收）", facts: {resolution: "480p", requests: 1}},
  {label: "720P 一口价 1 条（5-45s 同价，含参考视频不加收）", facts: {resolution: "720p", requests: 1}},
];

const EXAMPLES_HW_SEC = [
  {label: "480P 生成 5s（无参考视频）", facts: {resolution: "480p", seconds: 5, video_ref_seconds: 0}},
  {label: "480P 生成 5s + 参考视频 5s（叠加收费）", facts: {resolution: "480p", seconds: 5, video_ref_seconds: 5}},
  {label: "720P 生成 10s（无参考视频）", facts: {resolution: "720p", seconds: 10, video_ref_seconds: 0}},
  {label: "720P 生成 10s + 参考视频 5s（叠加收费）", facts: {resolution: "720p", seconds: 10, video_ref_seconds: 5}},
];

const EXAMPLES_PIXVERSE_SEC = [
  {label: "480P 生成 5s（无参考视频）", facts: {resolution: "480p", seconds: 5, video_ref_seconds: 0}},
  {label: "480P 生成 5s + 参考视频 5s（叠加收费）", facts: {resolution: "480p", seconds: 5, video_ref_seconds: 5}},
  {label: "720P 生成 10s（无参考视频）", facts: {resolution: "720p", seconds: 10, video_ref_seconds: 0}},
  {label: "720P 生成 10s + 参考视频 5s（叠加收费）", facts: {resolution: "720p", seconds: 10, video_ref_seconds: 5}},
];

const EXAMPLES_SD25_ECO = [
  {label: "480P 生成 10s（无参考视频）", facts: {resolution: "480p", seconds: 10, video_ref_seconds: 0}},
  {label: "720P 生成 10s（无参考视频）", facts: {resolution: "720p", seconds: 10, video_ref_seconds: 0}},
  {label: "720P 生成 10s + 参考视频 10s（叠加收费）", facts: {resolution: "720p", seconds: 10, video_ref_seconds: 10}},
  {label: "1080P 生成 15s（无参考视频）", facts: {resolution: "1080p", seconds: 15, video_ref_seconds: 0}},
];

const EXAMPLES_SD26_ECO = [
  {label: "720P 生成 10s（无参考视频）", facts: {resolution: "720p", seconds: 10, video_ref_seconds: 0}},
  {label: "1080P 生成 10s（无参考视频）", facts: {resolution: "1080p", seconds: 10, video_ref_seconds: 0}},
  {label: "1080P 生成 10s + 参考视频 10s（叠加收费）", facts: {resolution: "1080p", seconds: 10, video_ref_seconds: 10}},
  {label: "4K 生成 15s（无参考视频）", facts: {resolution: "4k", seconds: 15, video_ref_seconds: 0}},
];

function makeResEnum(values) {
  const enumLabels = {};
  for (const v of values) enumLabels[v] = {en: v.toUpperCase(), zh: v.toUpperCase()};
  return {
    enum: values,
    description: {en: "Output video resolution tier", zh: "输出视频分辨率档位"},
    enumLabels,
  };
}

const SCHEMA_SD_2 = {seconds: SECONDS_FIELD, resolution: makeResEnum(["480p", "720p"])};
const SCHEMA_KLING_2 = {seconds: SECONDS_FIELD, resolution: makeResEnum(["480p", "1080p"])};
const SCHEMA_SD_4 = {seconds: SECONDS_FIELD, resolution: makeResEnum(["480p", "720p", "1080p", "4k"])};
const SCHEMA_SD25_8 = {
  seconds: SECONDS_FIELD,
  resolution: makeResEnum(["480p", "720p", "1080p", "4k"]),
  video_ref: {
    enum: ["none", "with_video"],
    description: {en: "Whether reference video assets are included", zh: "是否携带参考视频素材"},
    enumLabels: {
      none: {en: "Standard (No Ref Video)", zh: "普通（无参考视频）"},
      with_video: {en: "With Ref Video", zh: "含参考视频"},
    },
  },
};
const SCHEMA_SD26_6 = {
  seconds: SECONDS_FIELD,
  resolution: makeResEnum(["720p", "1080p", "4k"]),
  video_ref: {
    enum: ["none", "with_video"],
    description: {en: "Whether reference video assets are included", zh: "是否携带参考视频素材"},
    enumLabels: {
      none: {en: "Standard (No Ref Video)", zh: "普通（无参考视频）"},
      with_video: {en: "With Ref Video", zh: "含参考视频"},
    },
  },
};
const SCHEMA_SD26_FLASH_6 = {
  seconds: SECONDS_FIELD,
  resolution: makeResEnum(["480p", "720p", "1080p"]),
  video_ref: {
    enum: ["none", "with_video"],
    description: {en: "Whether reference video assets are included", zh: "是否携带参考视频素材"},
    enumLabels: {
      none: {en: "Standard (No Ref Video)", zh: "普通（无参考视频）"},
      with_video: {en: "With Ref Video", zh: "含参考视频"},
    },
  },
};
const SCHEMA_GEMINI_OMNI_4 = {seconds: SECONDS_FIELD, resolution: makeResEnum(["360p", "720p", "1080p", "4k"])};
const SCHEMA_STD_3 = {seconds: SECONDS_FIELD, resolution: makeResEnum(["480p", "720p", "1080p"])};
const SCHEMA_H3_3 = {seconds: SECONDS_FIELD, resolution: makeResEnum(["480p", "768p", "1088p"])};
const SCHEMA_PER_REQ = {requests: REQUESTS_FIELD};
const SCHEMA_PER_SEC_ONLY = {seconds: SECONDS_FIELD};
const SCHEMA_SD_FIXED_4_REF = {
  resolution: makeResEnum(["480p", "720p", "1080p", "4k"]),
  requests: REQUESTS_CLIP_FIELD,
  video_ref_seconds: VIDEO_REF_SECONDS_FIELD,
};
const SCHEMA_SD_FIXED_REF = {
  resolution: makeResEnum(["480p", "720p"]),
  requests: REQUESTS_CLIP_FIELD,
  video_ref_seconds: VIDEO_REF_SECONDS_FIELD,
};
const SCHEMA_SD_FIXED_720P_REF = {
  resolution: makeResEnum(["720p"]),
  requests: REQUESTS_CLIP_FIELD,
  video_ref_seconds: VIDEO_REF_SECONDS_FIELD,
};
const SCHEMA_HW_FIXED_2 = {
  resolution: makeResEnum(["480p", "720p"]),
  requests: REQUESTS_CLIP_FIELD,
};
const SCHEMA_HW_SEC_REF = {
  resolution: makeResEnum(["480p", "720p", "1080p"]),
  seconds: SECONDS_GEN_FIELD,
  video_ref_seconds: VIDEO_REF_SECONDS_FIELD,
};
const SCHEMA_PIXVERSE_SEC_REF = {
  resolution: makeResEnum(["480p", "720p", "1080p", "2k"]),
  seconds: SECONDS_GEN_FIELD,
  video_ref_seconds: VIDEO_REF_SECONDS_FIELD,
};
const SCHEMA_SD26_ECO_REF = {
  resolution: makeResEnum(["720p", "1080p", "4k"]),
  seconds: SECONDS_GEN_FIELD,
  video_ref_seconds: VIDEO_REF_SECONDS_FIELD,
};
const SCHEMA_ALL = {
  resolution: makeResEnum(["360p", "480p", "720p", "768p", "1080p", "1088p", "2k", "4k"]),
  requests: REQUESTS_FIELD,
  seconds: SECONDS_FIELD,
  video_ref_seconds: VIDEO_REF_SECONDS_FIELD,
};

export const meta = {
  apiVersion: 1,
  key: "klong-video-partner",
  name: {en: "Klong Video Official", zh: "小恐龙视频官方插件"},
  icon: "Sora.Color",
  description: {
    en: "Official Klong API downstream video plugin for all 28 live models (OpenAI /v1/videos, Gemini :predictLongRunning & /v1beta/interactions, MAGI-2 per-second & MAGI 2 / 2.5 1080P flat-rate, Seedance 2.0/2.5-Flash/2.6-Flash flat-rate up to 4K, Seedance 2.5/2.6 Eco 10–30s up to 4K, HappyWan 45s flat-rate & full-feature edit/extend, MiniMax H3 30s multimodal, Seedance 2.6 & 2.6-Flash, 2x video upscale) with direct uploads, ref-video billing, anonymized gateway delivery & artifact preview.",
    zh: "小恐龙 API 官方全系 28 款视频下游插件（含 MAGI-2 按秒与 MAGI 2 / 2.5 1080P 全模态按条一口价、Seedance 2.0/2.0-Fast/2.5-Flash/2.6-Flash 按条一口价最高 4K、Seedance 2.5/2.6 经济版 10–30s 最高 4K、HappyWan 按条与满血编辑延长版、MiniMax H3 30s 全模态、Seedance 2.6 / 2.6-Flash、2 倍视频超分，兼容 OpenAI /v1/videos、Gemini :predictLongRunning 与 /v1beta/interactions），支持本地直传、参考视频计费、全链路脱敏网关下载与制品预览。",
  },
  version: "1.20.0",
  website: "https://docs.klong.lat/docs/video/new-api-plugin",
  author: {name: "Klong AI", url: "https://docs.klong.lat"},
  baseUrl: DEFAULT_BASE_URL,
  allowedHosts: [
    "api.klong.lat",
    "api.klong-ai.com",
    "pub-76fdb439b5fb4ae39c19aade0291a9d7.r2.lat",
    "pub-13fd1d3607a441b4a9d232b3a223f5f6.r2.lat",
    "pub-183fdb233e324f7e90061b8392756e46.r2.lat",
    "media.nexapay.icu",
  ],
  upstreams: ["vendor", "new_api"],
  models: ALL_MODELS,
  fetchMode: "per_task",
  routes: [
    {method: "POST", path: "/v1beta/models/:model", type: "submit", decode: "predictLongRunning", render: "operation"},
    {method: "GET", path: "/v1beta/models/:model/operations/:task_id", type: "query", render: "operation"},
    {method: "GET", path: "/v1beta/operations/:task_id", type: "query", render: "operation"},
    {method: "POST", path: "/v1beta/interactions", type: "submit", decode: "createInteraction", render: "interaction"},
    {method: "GET", path: "/v1beta/interactions/:task_id", type: "query", render: "interaction"},
    {method: "POST", path: "/v1/interactions", type: "submit", decode: "createInteraction", render: "interaction"},
    {method: "GET", path: "/v1/interactions/:task_id", type: "query", render: "interaction"},
  ],
  protocols: ["openai_video"],
  auth: "api_key",
  keyHint: {
    en: "Klong API key for 视频分组 (https://api.klong.lat/keys)",
    zh: "填写在小恐龙 API 创建的「视频分组」sk-... 令牌",
  },
  usageSchema: SCHEMA_ALL,
  usageProfiles: [
    {models: ["seedance2.0-mini", "seedance2.0-fast", "seedance2.5-flash"], schema: SCHEMA_SD_2},
    {models: ["kling-4.5"], schema: SCHEMA_KLING_2},
    {models: ["seedance2.0"], schema: SCHEMA_SD_4},
    {models: ["seedance2.5"], schema: SCHEMA_SD25_8},
    {models: ["seedance2.6"], schema: SCHEMA_SD26_6},
    {models: ["seedance2.6-flash"], schema: SCHEMA_SD26_FLASH_6},
    {models: ["grok-imagine-video-1.5", "wan-3.0"], schema: SCHEMA_STD_3},
    {models: ["minimax-h3", "magi2"], schema: SCHEMA_H3_3},
    {models: ["seedance2.5-fixed", "magi2-fixed", "magi2.5-fixed"], schema: SCHEMA_PER_REQ},
    {models: ["seedance2.0-fixed"], schema: SCHEMA_SD_FIXED_4_REF, examples: EXAMPLES_SD_FIXED_4},
    {models: ["seedance2.0-fast-fixed", "seedance2.5-flash-fixed"], schema: SCHEMA_SD_FIXED_REF, examples: EXAMPLES_SD_FIXED_2},
    {models: ["seedance2.6-flash-fixed"], schema: SCHEMA_SD_FIXED_720P_REF, examples: EXAMPLES_SD_FIXED_720P},
    {models: ["happywan-fixed"], schema: SCHEMA_HW_FIXED_2, examples: EXAMPLES_HW_FIXED},
    {models: ["happywan", "happywan-官方满血"], schema: SCHEMA_HW_SEC_REF, examples: EXAMPLES_HW_SEC},
    {models: ["seedance2.5-eco"], schema: SCHEMA_HW_SEC_REF, examples: EXAMPLES_SD25_ECO},
    {models: ["seedance2.6-eco"], schema: SCHEMA_SD26_ECO_REF, examples: EXAMPLES_SD26_ECO},
    {models: ["pixverse-v7"], schema: SCHEMA_PIXVERSE_SEC_REF, examples: EXAMPLES_PIXVERSE_SEC},
    {models: ["gemini-omni-1.2-flash"], schema: SCHEMA_GEMINI_OMNI_4},
    {models: ["muse-video", "视频超分"], schema: SCHEMA_PER_SEC_ONLY},
  ],
};

function isObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function requiredString(v, name) {
  if (typeof v !== "string" || !v.trim()) throw new Error(name + " must be a non-empty string");
  return v.trim();
}

function canonicalModel(v) {
  const raw = requiredString(v, "model").replace(/^models\//i, "");
  const hit = MODEL_CASES.get(raw.toLowerCase());
  if (!hit) throw new Error("Unsupported video model: " + raw);
  return hit;
}

function parsePositiveInt(v, name) {
  if (typeof v === "string") {
    const cleaned = v.trim().replace(/s$/i, "").trim();
    if (/^\d+(?:\.0+)?$/.test(cleaned)) {
      const rounded = Math.round(Number(cleaned));
      if (Number.isSafeInteger(rounded) && rounded > 0) return rounded;
    }
  }
  if (typeof v !== "number" && !(typeof v === "string" && /^\d+$/.test(v.trim()))) {
    throw new Error(name + " must be a positive integer");
  }
  const n = Number(v);
  if (!Number.isSafeInteger(n) || n <= 0) throw new Error(name + " must be a positive integer");
  return n;
}

function toRFC3339(sec) {
  const n = Number(sec);
  const ms = Number.isFinite(n) && n > 0 ? (n > 1e12 ? n : n * 1000) : Date.now();
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
}

function extractNeutralR2VideoURL(rawBody) {
  if (!isObject(rawBody)) return "";
  const body = (typeof rawBody.status === "string" && rawBody.status.trim())
    ? rawBody
    : (isObject(rawBody.data) && (rawBody.data.id || rawBody.data.task_id) ? Object.assign({}, rawBody, rawBody.data) : rawBody);
  const candidates = [
    body.r2_video_url,
    body.video_url,
    body.url,
    Array.isArray(body.data) && isObject(body.data[0]) ? body.data[0].url : undefined,
    Array.isArray(body.data) && isObject(body.data[0]) ? body.data[0].video_url : undefined,
  ];
  for (const raw of candidates) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const m = /^(https:)\/\/([^/?#\s]+)(\/[^?#\s]*)?(\?[^#\s]*)?(#.*)?$/i.exec(trimmed);
    if (!m) continue;
    const authority = m[2];
    const hash = m[5] || "";
    if (authority.indexOf("@") !== -1 || hash || authority.indexOf(":") !== -1) continue;
    const hostname = authority.toLowerCase().replace(/\.$/, "");
    if (hostname.endsWith(".r2.lat") || hostname.endsWith(".r2.dev") || hostname === "media.nexapay.icu") {
      return trimmed;
    }
  }
  return "";
}

function resolvePartnerVideoURL(ctx, task) {
  const r2Url = extractNeutralR2VideoURL(task && task.data);
  if (r2Url) return r2Url;
  const art = ctx && isObject(ctx.artifacts) && isObject(ctx.artifacts.video) && typeof ctx.artifacts.video.url === "string"
    ? ctx.artifacts.video.url.trim()
    : "";
  const origin = ctx && typeof ctx.serverAddress === "string" && /^https?:\/\//i.test(ctx.serverAddress.trim())
    ? ctx.serverAddress.trim().replace(/\/+$/, "")
    : "";
  if (art) {
    if (/^https?:\/\//i.test(art)) return art;
    return origin + (art.startsWith("/") ? art : "/" + art);
  }
  return origin + "/v1/videos/" + encodeURIComponent(task.task_id) + "/content";
}

function extractInlineOrUriString(node, label, defaultMime) {
  const fallbackMime = defaultMime || "image/jpeg";
  if (node === undefined || node === null || node === "") return null;
  if (typeof node === "string") return node.trim() || null;
  if (!isObject(node)) throw new Error(label + " must be a string or media object");
  if (node.image !== undefined && !node.inlineData && !node.inline_data && !node.fileData && !node.file_data && !node.url && !node.uri && !node.data) {
    return extractInlineOrUriString(node.image, label, "image/jpeg");
  }
  if (node.video !== undefined && !node.inlineData && !node.inline_data && !node.fileData && !node.file_data && !node.url && !node.uri && !node.data) {
    return extractInlineOrUriString(node.video, label, "video/mp4");
  }
  const inl = isObject(node.inlineData) ? node.inlineData : (isObject(node.inline_data) ? node.inline_data : null);
  if (inl && typeof inl.data === "string" && inl.data.trim()) {
    const d = inl.data.trim();
    if (d.startsWith("data:")) return d;
    const m = typeof (inl.mimeType || inl.mime_type) === "string" && (inl.mimeType || inl.mime_type).trim()
      ? (inl.mimeType || inl.mime_type).trim()
      : fallbackMime;
    return "data:" + m + ";base64," + d;
  }
  const bytesB64 = typeof (node.bytesBase64Encoded || node.bytes_base64_encoded) === "string"
    ? String(node.bytesBase64Encoded || node.bytes_base64_encoded).trim()
    : "";
  if (bytesB64) {
    if (bytesB64.startsWith("data:")) return bytesB64;
    const m = typeof (node.mime_type || node.mimeType) === "string" && (node.mime_type || node.mimeType).trim()
      ? (node.mime_type || node.mimeType).trim()
      : fallbackMime;
    return "data:" + m + ";base64," + bytesB64;
  }
  if (typeof node.data === "string" && node.data.trim()) {
    const d = node.data.trim();
    if (d.startsWith("data:")) return d;
    const m = typeof (node.mime_type || node.mimeType) === "string" && (node.mime_type || node.mimeType).trim()
      ? (node.mime_type || node.mimeType).trim()
      : fallbackMime;
    return "data:" + m + ";base64," + d;
  }
  const fd = isObject(node.fileData) ? node.fileData : (isObject(node.file_data) ? node.file_data : null);
  if (fd && typeof (fd.fileUri || fd.file_uri) === "string") return (fd.fileUri || fd.file_uri).trim();
  const u = node.uri !== undefined ? node.uri : (node.url !== undefined ? node.url : (node.image_url !== undefined ? (isObject(node.image_url) ? node.image_url.url : node.image_url) : (isObject(node.video_url) ? node.video_url.url : node.video_url)));
  if (typeof u === "string" && u.trim()) return u.trim();
  throw new Error(label + " must contain inlineData, data, fileData, or uri/url");
}

function inferFileCategoryAndMime(file) {
  const field = typeof file.field === "string" ? file.field.replace(/\[\]$/, "") : "";
  const rawMime = typeof file.mimeType === "string" ? file.mimeType.split(";")[0].trim().toLowerCase() : "";
  const fname = typeof file.filename === "string" ? file.filename.toLowerCase() : "";

  if (field === "video" || field === "video_url" || field === "previous_video" || field === "previousVideo" || field === "file" || field === "input_video" || field === "videos" || field === "reference_videos" || field === "referenceVideos") {
    const mime = rawMime.startsWith("video/") ? rawMime : (fname.endsWith(".mov") ? "video/quicktime" : (fname.endsWith(".webm") ? "video/webm" : "video/mp4"));
    return {category: "video", mime, limit: MAX_VIDEO_BYTES};
  }
  if (field === "audio" || field === "audios" || field === "reference_audios" || field === "referenceAudios" || field === "driving_audio" || field === "drivingAudio" || field === "driving_audio_url") {
    const mime = rawMime.startsWith("audio/") ? rawMime : (fname.endsWith(".wav") ? "audio/wav" : (fname.endsWith(".m4a") ? "audio/mp4" : "audio/mpeg"));
    return {category: "audio", mime, limit: MAX_AUDIO_BYTES};
  }
  if (rawMime.startsWith("video/") || /\.(mp4|mov|webm|avi|mpeg|mpg)$/.test(fname)) {
    const mime = rawMime.startsWith("video/") ? rawMime : (fname.endsWith(".mov") ? "video/quicktime" : "video/mp4");
    return {category: "video", mime, limit: MAX_VIDEO_BYTES};
  }
  if (rawMime.startsWith("audio/") || /\.(mp3|wav|m4a|aac|ogg|flac)$/.test(fname)) {
    const mime = rawMime.startsWith("audio/") ? rawMime : (fname.endsWith(".wav") ? "audio/wav" : "audio/mpeg");
    return {category: "audio", mime, limit: MAX_AUDIO_BYTES};
  }
  let imgMime = rawMime.startsWith("image/") ? rawMime : "image/jpeg";
  if (!rawMime.startsWith("image/")) {
    if (fname.endsWith(".png")) imgMime = "image/png";
    else if (fname.endsWith(".webp")) imgMime = "image/webp";
    else if (fname.endsWith(".gif")) imgMime = "image/gif";
  }
  return {category: "image", mime: imgMime, limit: MAX_IMAGE_BYTES};
}

function deriveResolutionFromSize(rawSize, spec) {
  if (typeof rawSize !== "string" || !rawSize.trim()) return undefined;
  const s = rawSize.trim().toLowerCase();
  if (spec.resolutions.includes(s)) return s;
  if (s === "1440p" && spec.resolutions.includes("2k") && !spec.resolutions.includes("1440p")) return "2k";
  if (s === "2160p" && spec.resolutions.includes("4k") && !spec.resolutions.includes("2160p")) return "4k";
  const adaptiveMatch = /^adaptive-(\d{3,4}p|2k|4k)$/.exec(s);
  if (adaptiveMatch && spec.resolutions.includes(adaptiveMatch[1])) return adaptiveMatch[1];
  const m = /^(\d{2,5})x(\d{2,5})$/.exec(s);
  if (!m) return undefined;
  const shortEdge = Math.min(Number(m[1]), Number(m[2]));
  if (shortEdge >= 2000 && spec.resolutions.includes("4k")) return "4k";
  if (shortEdge >= 1400 && spec.resolutions.includes("2k")) return "2k";
  if (shortEdge >= 1400 && spec.resolutions.includes("1440p")) return "1440p";
  if (shortEdge >= 1084 && spec.resolutions.includes("1088p")) return "1088p";
  if (shortEdge >= 1000 && spec.resolutions.includes("1080p")) return "1080p";
  if (shortEdge >= 750 && spec.resolutions.includes("768p")) return "768p";
  if (shortEdge >= 700 && spec.resolutions.includes("720p")) return "720p";
  if (shortEdge >= 420 && spec.resolutions.includes("480p")) return "480p";
  if (shortEdge <= 400 && spec.resolutions.includes("360p")) return "360p";
  return spec.defaultResolution;
}

function decodeBody(body) {
  if (!body) throw new Error("Request body is required");
  if (body.kind === "json") {
    if (!isObject(body.value)) throw new Error("JSON object body is required");
    return body.value;
  }
  if (body.kind !== "form" && body.kind !== "multipart") {
    throw new Error("A JSON or multipart/form-data body is required");
  }
  if (!isObject(body.fields)) throw new Error("Form fields are required");

  const out = {};
  for (const [rawKey, values] of Object.entries(body.fields)) {
    const key = rawKey.replace(/\[\]$/, "");
    if (!ALLOWED_FIELDS.has(key)) throw new Error("Unsupported field: " + rawKey);
    if (!Array.isArray(values) || !values.length || values.some((v) => typeof v !== "string")) {
      throw new Error("Invalid form field: " + rawKey);
    }
    if (JSON_FORM_FIELDS.has(key)) {
      if (values.length === 1) {
        const trimmed = values[0].trim();
        if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
          try {
            out[key] = JSON.parse(trimmed);
            continue;
          } catch {
            throw new Error(key + " contains invalid JSON");
          }
        }
      }
      if (ARRAY_FORM_FIELDS.has(key)) {
        out[key] = values;
      } else if (values.length === 1 && (key === "previous_video" || key === "previousVideo" || key === "skill_preset" || key === "skills" || key === "transition_skill")) {
        out[key] = values[0];
      } else {
        throw new Error(key + " must be JSON encoded in form requests");
      }
    } else {
      if (values.length !== 1) throw new Error("Each scalar form field must occur once: " + key);
      if (key === "enable_audio" || key === "generate_audio" || key === "generateAudio" || key === "camera_fixed" || key === "watermark" || key === "draft" || key === "return_last_frame" || key === "mute_voice" || key === "mute_speech" || key === "mute_character" || key === "silent_speech" || key === "no_speech" || key === "mute") {
        const low = values[0].trim().toLowerCase();
        out[key] = low === "false" || low === "0" ? false : true;
      } else {
        out[key] = values[0];
      }
    }
  }

  const uploadedFiles = body.kind === "multipart" && Array.isArray(body.files) ? body.files : [];
  if (uploadedFiles.length) {
    let totalBytes = 0;
    for (const file of uploadedFiles) {
      const cleanField = file && typeof file.field === "string" ? file.field.replace(/\[\]$/, "") : "";
      if (!isObject(file) || (!SINGLE_FILE_FIELDS.has(cleanField) && !MULTI_FILE_FIELDS.has(cleanField)) || typeof file.ref !== "string" || !file.ref.trim()) {
        throw new Error("Unsupported uploaded file field: " + (cleanField || "unknown"));
      }
      const info = inferFileCategoryAndMime(file);
      if (!Number.isSafeInteger(file.size) || file.size <= 0 || file.size > info.limit) {
        throw new Error("Uploaded " + info.category + " exceeds size limit (" + Math.round(info.limit / (1024 * 1024)) + " MiB)");
      }
      totalBytes += file.size;
      if (totalBytes > MAX_TOTAL_UPLOAD_BYTES) {
        throw new Error("Total uploaded media size exceeds 200 MiB");
      }
      const placeholder = {
        __fileRef: file.ref,
        encoding: "dataUrl",
        mimeType: info.mime,
        maxBytes: info.limit,
      };

      if (SINGLE_FILE_FIELDS.has(cleanField)) {
        if (cleanField === "input_reference" && out.input_reference !== undefined) {
          const prev = out.input_reference;
          delete out.input_reference;
          out.reference_images = (Array.isArray(out.reference_images) ? out.reference_images : []).concat([prev, placeholder]);
        } else if (out[cleanField] !== undefined) {
          throw new Error("Multiple files uploaded for scalar field: " + cleanField);
        } else {
          out[cleanField] = placeholder;
        }
      } else {
        const targetArrKey = info.category === "video"
          ? "reference_videos"
          : (info.category === "audio" ? "reference_audios" : "reference_images");
        out[targetArrKey] = (Array.isArray(out[targetArrKey]) ? out[targetArrKey] : []).concat([placeholder]);
      }
    }
  }
  return out;
}

function sanitizeAndNormalizeRequest(rawBody, modelValue) {
  if (!isObject(rawBody)) throw new Error("JSON object or multipart/form-data body is required");
  for (const key of Object.keys(rawBody)) {
    if (!ALLOWED_FIELDS.has(key)) throw new Error("Unsupported field: " + key);
  }
  const model = canonicalModel(modelValue || rawBody.model);
  const spec = MODEL_SPECS[model];

  const payload = {};
  for (const [k, v] of Object.entries(rawBody)) {
    if (v !== undefined) payload[k] = v;
  }
  payload.model = model;

  if (payload.seconds !== undefined && payload.duration !== undefined && Number(payload.seconds) !== Number(payload.duration)) {
    throw new Error("seconds conflicts with duration");
  }
  const rawSec = payload.seconds !== undefined ? payload.seconds : payload.duration;
  if (rawSec !== undefined) {
    if (spec.allowAutoDuration && (rawSec === -1 || (typeof rawSec === "string" && rawSec.trim() === "-1"))) {
      if (countRefVideos(payload) === 0) {
        throw new Error("duration/seconds=-1 仅在携带参考视频（reference_videos）时可用");
      }
      payload.seconds = -1;
    } else {
      let sec = parsePositiveInt(rawSec, "seconds");
      if (spec.clampMinSecondsFrom !== undefined && sec === spec.clampMinSecondsFrom) {
        sec = spec.minSeconds;
      }
      if (sec < spec.minSeconds || sec > spec.maxSeconds) {
        throw new Error("seconds must be between " + spec.minSeconds + " and " + spec.maxSeconds + " for " + model);
      }
      payload.seconds = sec;
    }
  }
  if (payload.n !== undefined && payload.n !== null && payload.n !== "" && parsePositiveInt(payload.n, "n") !== 1) {
    throw new Error("Only n=1 is supported");
  }
  delete payload.count;
  delete payload.num_outputs;
  delete payload.sample_count;
  delete payload.user;
  delete payload.quality;
  delete payload.response_format;
  return payload;
}

function countRefVideos(rawBody) {
  if (!isObject(rawBody)) return 0;
  let count = 0;
  if (rawBody.video !== undefined && rawBody.video !== null && rawBody.video !== "") count += 1;
  if (isObject(rawBody.input_reference) && typeof rawBody.input_reference.mimeType === "string" && rawBody.input_reference.mimeType.toLowerCase().startsWith("video/")) {
    count += 1;
  } else if (typeof rawBody.input_reference === "string" && /^data:video\//i.test(rawBody.input_reference.trim())) {
    count += 1;
  }
  for (const k of ["reference_videos", "referenceVideos", "videos", "video_urls"]) {
    if (Array.isArray(rawBody[k])) count += rawBody[k].length;
    else if (typeof rawBody[k] === "string" && rawBody[k].trim()) count += 1;
    else if (isObject(rawBody[k])) count += 1;
  }
  if (Array.isArray(rawBody.references)) {
    for (const item of rawBody.references) {
      if (isObject(item) && item.type === "video") count += 1;
    }
  }
  if (Array.isArray(rawBody.content)) {
    for (const item of rawBody.content) {
      if (isObject(item) && typeof item.type === "string" && item.type.toLowerCase() === "video_url") count += 1;
    }
  }
  if (isObject(rawBody.metadata) && Array.isArray(rawBody.metadata.media)) {
    for (const item of rawBody.metadata.media) {
      if (isObject(item) && typeof item.type === "string") {
        const t = item.type.trim().toLowerCase();
        if (t === "video" || t === "reference_video") count += 1;
      }
    }
  }
  return count;
}

function extractDraftToken(rawBody) {
  if (!isObject(rawBody)) return undefined;
  if (typeof rawBody.draft_task_id === "string" && rawBody.draft_task_id.trim()) {
    return rawBody.draft_task_id.trim();
  }
  if (Array.isArray(rawBody.content)) {
    for (const item of rawBody.content) {
      if (isObject(item) && item.type === "draft_task") {
        const id = isObject(item.draft_task) ? item.draft_task.id : item.id;
        if (typeof id === "string" && id.trim()) return id.trim();
      }
    }
  }
  return undefined;
}

function computeUsageFacts(rawBody, modelValue) {
  const model = canonicalModel(modelValue || (rawBody && rawBody.model));
  const spec = MODEL_SPECS[model];
  if (spec.billing === "per_request") {
    return {billing: "per_request", requests: 1};
  }
  const rawSec = rawBody && (rawBody.seconds !== undefined ? rawBody.seconds : rawBody.duration);
  let seconds;
  if (rawSec !== undefined && spec.allowAutoDuration && (rawSec === -1 || (typeof rawSec === "string" && rawSec.trim() === "-1"))) {
    seconds = spec.maxSeconds;
  } else {
    seconds = rawSec !== undefined ? parsePositiveInt(rawSec, "seconds") : spec.defaultSeconds;
  }

  if (spec.billing === "per_second_only") {
    return {billing: "per_second_only", seconds};
  }

  const draftToken = extractDraftToken(rawBody);
  if (rawSec === undefined && draftToken) {
    const m = /^(?:kd|sd25d)_(\d{1,2})_/.exec(draftToken);
    if (m) {
      const parsedSec = Number(m[1]);
      if (Number.isSafeInteger(parsedSec) && parsedSec >= spec.minSeconds && parsedSec <= spec.maxSeconds) {
        seconds = parsedSec;
      }
    }
  }

  let resolution = rawBody && typeof rawBody.resolution === "string" && rawBody.resolution.trim()
    ? rawBody.resolution.trim().toLowerCase()
    : undefined;
  if (resolution === "1440p" && spec.resolutions.includes("2k") && !spec.resolutions.includes("1440p")) {
    resolution = "2k";
  }
  if (resolution === "2160p" && spec.resolutions.includes("4k") && !spec.resolutions.includes("2160p")) {
    resolution = "4k";
  }
  if (!resolution && rawBody && rawBody.size !== undefined) {
    resolution = deriveResolutionFromSize(String(rawBody.size), spec);
  }
  if (!resolution && rawBody && rawBody.draft === true && spec.resolutions.includes("480p")) {
    resolution = "480p";
  }
  if (!resolution && draftToken && model === "seedance2.5" && spec.resolutions.includes("1080p")) {
    resolution = "1080p";
  }
  if (!resolution || !spec.resolutions.includes(resolution)) {
    resolution = spec.defaultResolution;
  }

  if (spec.billing === "per_request_res") {
    return {
      billing: "per_request_res",
      requests: 1,
      seconds,
      resolution,
    };
  }
  if (spec.billing === "flat_plus_ref") {
    return {
      billing: "flat_plus_ref",
      requests: 1,
      seconds,
      resolution,
      video_ref_seconds: 0,
      refVideoCount: countRefVideos(rawBody),
    };
  }
  if (spec.billing === "per_second_plus_ref") {
    return {
      billing: "per_second_plus_ref",
      seconds,
      resolution,
      video_ref_seconds: 0,
      refVideoCount: countRefVideos(rawBody),
    };
  }
  if (spec.billing === "per_second_video_ref") {
    return {
      billing: "per_second_video_ref",
      seconds,
      resolution,
      video_ref: countRefVideos(rawBody) > 0 ? "with_video" : "none",
    };
  }
  return {billing: "per_second", seconds, resolution};
}

function endpoint(ctx, path) {
  const rawBase = requiredString((ctx && ctx.baseUrl) || DEFAULT_BASE_URL, "baseUrl");
  const cleaned = rawBase.replace(/\/+$/, "").replace(/\/v1$/i, "");
  if (!/^https?:\/\/[^/?#@\s]+$/i.test(cleaned)) {
    throw new Error("Channel baseUrl must be a valid root URL such as https://api.klong.lat");
  }
  return cleaned + path;
}

function authHeaders(ctx) {
  const apiKey = ctx && typeof ctx.apiKey === "string" ? ctx.apiKey.trim() : "";
  const authHeader = ctx && typeof ctx.authHeader === "string" ? ctx.authHeader.trim() : "";
  const key = (apiKey || authHeader).replace(/^Bearer(?:\s+|$)/i, "").trim();
  if (!key) throw new Error("Klong API key is required in channel settings");
  return {Authorization: "Bearer " + key};
}

function checkHTTP(status) {
  if (status === undefined || status === null) return;
  if (!Number.isInteger(status) || status < 200 || status >= 300) {
    throw new Error("Upstream video gateway returned HTTP " + status);
  }
}

function unwrapBody(raw) {
  if (!isObject(raw)) return raw;
  if (typeof raw.status === "string" && raw.status.trim()) {
    return raw;
  }
  if (isObject(raw.data) && (raw.data.id || raw.data.task_id)) {
    return Object.assign({}, raw, raw.data);
  }
  return raw;
}

function responseObject(raw, expectedId) {
  const body = unwrapBody(raw);
  if (!isObject(body)) throw new Error("Invalid video task response");
  const id = body.id || body.task_id;
  if (typeof id !== "string" || !id.trim()) throw new Error("Video response is missing a task id");
  if (expectedId && id !== expectedId) throw new Error("Video task id mismatch");
  return body;
}

function statusName(value) {
  if (typeof value !== "string") return "QUEUED";
  const s = value.trim().toLowerCase();
  const map = {
    queued: "QUEUED",
    pending: "QUEUED",
    submitted: "QUEUED",
    not_start: "QUEUED",
    in_progress: "IN_PROGRESS",
    processing: "IN_PROGRESS",
    running: "IN_PROGRESS",
    delivering: "IN_PROGRESS",
    completed: "SUCCESS",
    succeeded: "SUCCESS",
    success: "SUCCESS",
    failed: "FAILURE",
    error: "FAILURE",
    cancelled: "FAILURE",
    canceled: "FAILURE",
  };
  return Object.prototype.hasOwnProperty.call(map, s) ? map[s] : "UNKNOWN";
}

function progressPercent(body, status) {
  if (status === "SUCCESS" || status === "FAILURE") return "100%";
  if (typeof body.progress === "string" && /^\d{1,3}%$/.test(body.progress)) {
    return Math.min(99, Number(body.progress.slice(0, -1))) + "%";
  }
  if (typeof body.progress === "number" && Number.isFinite(body.progress)) {
    return Math.min(99, Math.max(0, Math.round(body.progress))) + "%";
  }
  return status === "QUEUED" ? "0%" : undefined;
}

function isContentSafetyReason(text, body) {
  if (isObject(body) && isObject(body.error)) {
    const numCode = Number(body.error.code);
    const strCode = String(body.error.code || body.error.status || "").toLowerCase();
    if (
      numCode === 451 ||
      strCode === "content_policy_violation" ||
      strCode === "prohibited_content" ||
      strCode === "image_safety"
    ) {
      return true;
    }
  }
  return (
    typeof text === "string" &&
    /(prompt or image unsafe|image unsafe|prompt unsafe|prohibited_content|content_policy|content_filter|image_safety|safety_check|moderation|blocked by safety|violates usage guidelines|\(451\)|status_code=451|http 451|内容违规|未通过审核|审核未通过)/i.test(
      text
    )
  );
}

function failureMessage(body) {
  let msg = "";
  if (isObject(body.error) && typeof body.error.message === "string" && body.error.message.trim()) {
    msg = body.error.message.trim().slice(0, 600);
  } else if (typeof body.fail_reason === "string" && body.fail_reason.trim()) {
    msg = body.fail_reason.trim().slice(0, 600);
  } else if (typeof body.error === "string" && body.error.trim()) {
    msg = body.error.trim().slice(0, 600);
  } else if (typeof body.message === "string" && body.message.trim()) {
    msg = body.message.trim().slice(0, 600);
  } else {
    return "Video generation failed";
  }
  if (isContentSafetyReason(msg, body) && !/(\(451\)|status_code=451|http 451)/i.test(msg)) {
    return (msg + " (451)").slice(0, 600);
  }
  return msg;
}

function inferAction(payload) {
  const modeVal = String(payload.task || payload.omni_reference_task_type || payload.task_mode || payload.mode || "").trim().toLowerCase();
  if (modeVal === "edit" || modeVal === "edit_video" || modeVal === "video_edit") return "video_edit";
  if (modeVal === "extend" || modeVal === "extend_video" || modeVal === "video_extend" || payload.previous_video || payload.previousVideo) return "video_extend";
  if (payload.reference_videos || payload.referenceVideos || payload.videos || payload.video_urls || payload.reference_audios || payload.referenceAudios || payload.audios || payload.audio_urls || payload.driving_audio || payload.drivingAudio || payload.driving_audio_url || payload.reference_images || payload.referenceImages || payload.images || payload.image_urls || payload.references) {
    return "reference_to_video";
  }
  if (Array.isArray(payload.content)) {
    const hasMediaRef = payload.content.some((it) => isObject(it) && (it.type === "video_url" || it.type === "audio_url" || (it.type === "image_url" && (!it.role || it.role === "reference_image" || it.role === "reference"))));
    if (hasMediaRef) return "reference_to_video";
    const hasFrame = payload.content.some((it) => isObject(it) && it.type === "image_url" && (it.role === "first_frame" || it.role === "last_frame"));
    if (hasFrame) return "image_to_video";
  }
  if (payload.input_reference || payload.image || payload.image_url || payload.first_frame || payload.start_image_url) {
    return "image_to_video";
  }
  return "text_to_video";
}

function extractMeasuredRefVideoSeconds(savedUsage, body) {
  if (isObject(body) && isObject(body.usage)) {
    const st = typeof body.usage.state === "string" ? body.usage.state.toLowerCase() : "";
    if (st === "provisional") return null;
    if (st === "final" && typeof body.usage.reference_video_seconds === "number" && Number.isFinite(body.usage.reference_video_seconds) && body.usage.reference_video_seconds >= 0) {
      const rawRef = body.usage.reference_video_seconds;
      return rawRef > 0 ? Math.max(1, Math.round(rawRef)) : 0;
    }
  }
  if (savedUsage && savedUsage.refVideoCount > 0) {
    return null;
  }
  return 0;
}

export function buildSubmitRequest(ctx) {
  const model = canonicalModel(ctx.upstreamModel || ctx.model);
  const spec = MODEL_SPECS[model];
  const body = sanitizeAndNormalizeRequest(ctx.requestBody || {}, model);

  if (spec.multipartVideoOnly) {
    const headers = {...authHeaders(ctx)};
    if (ctx && typeof ctx.publicTaskId === "string" && /^[A-Za-z0-9_-]{1,150}$/.test(ctx.publicTaskId)) {
      headers["Idempotency-Key"] = "klong-partner-" + ctx.publicTaskId;
    }
    const files = Array.isArray(ctx && ctx.files) ? ctx.files : [];
    const filesByRef = new Map();
    for (const f of files) {
      if (isObject(f) && typeof f.ref === "string") filesByRef.set(f.ref, f);
    }
    let videoRef = null;
    for (const key of ["video", "file", "input_reference", "input_video"]) {
      const v = body[key];
      if (isObject(v) && typeof v.__fileRef === "string" && v.__fileRef.trim()) {
        videoRef = v.__fileRef.trim();
        break;
      }
    }
    if (!videoRef) {
      throw new Error("视频超分需要通过 multipart/form-data 上传本地视频文件（video 字段，最大 200 MB）");
    }
    const fileObj = filesByRef.get(videoRef);
    if (!fileObj) throw new Error("Uploaded video file reference not found: " + videoRef);
    const parts = [{name: "model", value: model}];
    if (body.seconds !== undefined) parts.push({name: "seconds", value: String(body.seconds)});
    if (body.idempotency_key !== undefined) parts.push({name: "idempotency_key", value: String(body.idempotency_key)});
    if (body.metadata !== undefined) {
      parts.push({name: "metadata", value: typeof body.metadata === "string" ? body.metadata : JSON.stringify(body.metadata)});
    }
    parts.push({
      name: "video",
      fileRef: fileObj.ref,
      filename: (typeof fileObj.filename === "string" && fileObj.filename.trim()) ? fileObj.filename.trim() : "input.mp4",
    });
    return {
      url: endpoint(ctx, "/v1/videos"),
      method: "POST",
      headers,
      bodyType: "multipart",
      parts,
    };
  }

  const headers = {
    ...authHeaders(ctx),
    "Content-Type": "application/json",
  };
  if (ctx && typeof ctx.publicTaskId === "string" && /^[A-Za-z0-9_-]{1,150}$/.test(ctx.publicTaskId)) {
    headers["Idempotency-Key"] = "klong-partner-" + ctx.publicTaskId;
  }
  return {
    url: endpoint(ctx, "/v1/videos"),
    method: "POST",
    headers,
    body,
  };
}

export function parseSubmitResponse(ctx, response) {
  if (isObject(response)) {
    checkHTTP(response.statusCode !== undefined ? response.statusCode : response.status);
  }
  const rawBody = isObject(response) && isObject(response.body) ? response.body : response;
  const body = responseObject(rawBody);
  const usage = computeUsageFacts(ctx.requestBody || {}, ctx.upstreamModel || ctx.model);
  return {
    taskId: body.id || body.task_id,
    taskData: body,
    state: {klong_partner: {usage}},
  };
}

export function buildQueryRequest(ctx) {
  const taskId = requiredString(ctx.taskId, "taskId");
  return {
    url: endpoint(ctx, "/v1/videos/" + encodeURIComponent(taskId)),
    method: "GET",
    headers: authHeaders(ctx),
  };
}

function isPrivateIPv4Host(hostname) {
  const parts = hostname.split(".");
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part))) return false;
  const octets = parts.map(Number);
  if (octets.some((part) => part > 255)) return false;
  const [a, b, c] = octets;
  return a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 168 || (b === 0 && c === 0))) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113);
}

function extractDirectJimengURL(rawBody) {
  const body = unwrapBody(rawBody);
  if (!isObject(body)) return "";
  const dataObj = isObject(rawBody && rawBody.data) ? rawBody.data : {};
  const contentObj = isObject(body.content) ? body.content : {};
  const resultObj = isObject(body.result) ? body.result : {};
  const candidates = [
    body.jm_video_url,
    dataObj.jm_video_url,
    contentObj.jm_video_url,
    resultObj.jm_video_url,
  ];
  for (const raw of candidates) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const m = /^(https?:)\/\/([^/?#\s]+)(\/[^?#\s]*)?(\?[^#\s]*)?(#.*)?$/i.exec(trimmed);
    if (!m) continue;
    const authority = m[2];
    const pathname = m[3] || "";
    const hash = m[5] || "";
    if (authority.indexOf("@") !== -1 || hash) continue;
    let hostname = authority;
    if (hostname.charAt(0) === "[") {
      continue;
    } else {
      const colonIdx = hostname.indexOf(":");
      if (colonIdx !== -1) {
        const port = hostname.slice(colonIdx + 1);
        if (!/^\d+$/.test(port) || port.indexOf(":") !== -1) continue;
        hostname = hostname.slice(0, colonIdx);
      }
    }
    hostname = hostname.toLowerCase().replace(/\.$/, "");
    if (!hostname) continue;
    const isLocal = hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local") || hostname.endsWith(".internal");
    if (isLocal || hostname.indexOf(":") !== -1 || isPrivateIPv4Host(hostname)) continue;
    if (hostname === "api.klong.lat" || hostname === "api.klong-ai.com") continue;
    if (/\/v1\/videos\/[^/]+\/content(?:$|[/?#])/i.test(pathname)) continue;
    return trimmed;
  }
  return "";
}

export function parseTaskResult(ctx, value, response) {
  if (isObject(response)) {
    checkHTTP(response.status !== undefined ? response.status : response.statusCode);
  }
  const body = responseObject(value, requiredString(ctx.taskId, "taskId"));
  const status = statusName(body.status);
  const saved = isObject(ctx.state) && isObject(ctx.state.klong_partner) ? ctx.state.klong_partner.usage : null;

  if (status === "SUCCESS" && saved && (saved.billing === "flat_plus_ref" || saved.billing === "per_second_plus_ref")) {
    const refSec = extractMeasuredRefVideoSeconds(saved, body);
    if (refSec === null) {
      return {
        status: "IN_PROGRESS",
        progress: "99%",
        taskData: body,
        state: ctx.state,
      };
    }
  }

  const result = {
    status,
    taskData: body,
    state: ctx.state,
  };
  const pct = progressPercent(body, status);
  if (pct !== undefined) result.progress = pct;
  if (status === "FAILURE") result.reason = failureMessage(body);
  if (status === "UNKNOWN") result.reason = "Unrecognized task status; keep polling";
  return result;
}

export function extractUsage(ctx) {
  const u = computeUsageFacts(ctx.requestBody || {}, ctx.upstreamModel || ctx.model);
  if (u.billing === "per_request") return {requests: 1};
  if (u.billing === "per_request_res") return {resolution: u.resolution, requests: 1};
  if (u.billing === "per_second_only") return {seconds: u.seconds};
  if (u.billing === "flat_plus_ref") {
    return {resolution: u.resolution, requests: 1, video_ref_seconds: 0};
  }
  if (u.billing === "per_second_plus_ref") {
    return {resolution: u.resolution, seconds: u.seconds, video_ref_seconds: 0};
  }
  if (u.billing === "per_second_video_ref") {
    return {resolution: u.resolution, seconds: u.seconds, video_ref: u.video_ref};
  }
  return {seconds: u.seconds, resolution: u.resolution};
}

function pickPositiveSeconds(candidates, maxSec) {
  for (const raw of candidates) {
    if (raw === undefined || raw === null || raw === "") continue;
    const cleaned = typeof raw === "string" ? raw.trim().replace(/s$/i, "").trim() : raw;
    if (cleaned === "") continue;
    const n = Number(cleaned);
    if (Number.isFinite(n) && n > 0 && n <= maxSec) {
      return n;
    }
  }
  return undefined;
}

export function extractUsageOnComplete(task, result, data) {
  if (!result || result.status !== "SUCCESS") return {};
  const saved = isObject(task) && isObject(task.state) && isObject(task.state.klong_partner)
    ? task.state.klong_partner.usage
    : null;

  if (saved && saved.billing === "per_request") {
    return {requests: 1};
  }

  const body = unwrapBody(data || (task && task.data));

  if (saved && saved.billing === "per_second_only") {
    let sec = saved && Number.isFinite(Number(saved.seconds)) ? Number(saved.seconds) : 1;
    if (isObject(body)) {
      const repSec = pickPositiveSeconds([
        isObject(body.usage) ? body.usage.seconds : undefined,
        body.duration_seconds,
        body.seconds,
        isObject(body.result) ? body.result.duration_s : undefined,
      ], 7200);
      if (repSec !== undefined) {
        sec = Math.max(1, Math.round(repSec));
      }
    }
    return {seconds: sec};
  }

  const baseRes = saved && saved.resolution ? saved.resolution : "480p";
  let finalSeconds = saved && Number.isFinite(Number(saved.seconds)) ? Number(saved.seconds) : 5;
  let finalRes = baseRes;
  if (isObject(body)) {
    const repSec = pickPositiveSeconds([
      isObject(body.usage) ? body.usage.seconds : undefined,
      body.duration_seconds,
      body.seconds,
      isObject(body.result) ? body.result.duration_s : undefined,
    ], 60);
    if (repSec !== undefined) {
      finalSeconds = repSec;
    }
    if (typeof body.resolution === "string" && body.resolution.trim()) {
      finalRes = body.resolution.trim().toLowerCase();
    }
  }

  if (saved && saved.billing === "per_request_res") {
    return {
      resolution: finalRes,
      requests: 1,
    };
  }

  if (saved && saved.billing === "flat_plus_ref") {
    const refSec = extractMeasuredRefVideoSeconds(saved, body);
    return {
      resolution: finalRes,
      requests: 1,
      video_ref_seconds: refSec !== null ? refSec : 0,
    };
  }

  if (saved && saved.billing === "per_second_plus_ref") {
    const refSec = extractMeasuredRefVideoSeconds(saved, body);
    return {
      resolution: finalRes,
      seconds: finalSeconds,
      video_ref_seconds: refSec !== null ? refSec : 0,
    };
  }

  if (saved && saved.billing === "per_second_video_ref") {
    return {
      resolution: finalRes,
      seconds: finalSeconds,
      video_ref: saved.video_ref === "with_video" ? "with_video" : "none",
    };
  }

  return {seconds: finalSeconds, resolution: finalRes};
}

export function listArtifacts(task) {
  if (!task || task.status !== "SUCCESS") return [];
  return [{key: "video", type: "video", mimeType: "video/mp4"}];
}

export function buildContentRequest(ctx) {
  if (ctx.artifactKey !== "video") throw new Error("artifact_not_found");
  const method = String((ctx.clientRequest && ctx.clientRequest.method) || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") throw new Error("Content method must be GET or HEAD");
  const r2Url = extractNeutralR2VideoURL(ctx && ctx.data);
  if (r2Url) {
    return {url: r2Url, method, credentialless: true};
  }
  const upstreamId = requiredString(ctx.upstreamTaskId, "upstreamTaskId");
  return {
    url: endpoint(ctx, "/v1/videos/" + encodeURIComponent(upstreamId) + "/content"),
    method,
    headers: authHeaders(ctx),
  };
}

export const native = {
  predictLongRunning(ctx) {
    const segment = String((ctx && ctx.params && ctx.params.model) || "");
    const sep = segment.lastIndexOf(":");
    if (sep <= 0 || segment.slice(sep + 1) !== "predictLongRunning") {
      throw new Error("Path must name models/{model}:predictLongRunning");
    }
    const model = canonicalModel(segment.slice(0, sep));
    if (!ctx.body || ctx.body.kind !== "json" || !isObject(ctx.body.value)) {
      throw new Error("JSON object body is required for :predictLongRunning");
    }
    const body = ctx.body.value;
    const instances = Array.isArray(body.instances) ? body.instances : [];
    if (instances.length !== 1 || !isObject(instances[0])) {
      throw new Error("instances must contain exactly one object");
    }
    const inst = instances[0];
    const params = isObject(body.parameters) ? body.parameters : {};
    const req = {model};
    if (typeof inst.prompt === "string" && inst.prompt.trim()) req.prompt = inst.prompt.trim();
    const rawSec = params.durationSeconds !== undefined ? params.durationSeconds : (params.seconds !== undefined ? params.seconds : params.duration);
    if (rawSec !== undefined) req.seconds = rawSec;
    if (params.resolution !== undefined) req.resolution = String(params.resolution).trim().toLowerCase();
    const ar = params.aspectRatio !== undefined ? params.aspectRatio : params.aspect_ratio;
    if (ar !== undefined) req.aspect_ratio = String(ar).trim();
    const neg = params.negativePrompt !== undefined ? params.negativePrompt : params.negative_prompt;
    if (typeof neg === "string" && neg.trim()) req.negative_prompt = neg.trim();
    const instStart = inst.image !== undefined ? inst.image : (inst.firstFrame !== undefined ? inst.firstFrame : inst.first_frame);
    if (instStart !== undefined && instStart !== null) {
      const img = extractInlineOrUriString(instStart, "instances[0].image", "image/jpeg");
      if (img) req.image = img;
    }
    const instLast = inst.lastFrame !== undefined ? inst.lastFrame : inst.last_frame;
    if (instLast !== undefined && instLast !== null) {
      const lf = extractInlineOrUriString(instLast, "instances[0].lastFrame", "image/jpeg");
      if (lf) req.last_frame = lf;
    }
    const rawRefs = Array.isArray(inst.referenceImages) ? inst.referenceImages : (Array.isArray(inst.reference_images) ? inst.reference_images : []);
    if (rawRefs.length > 0) {
      req.reference_images = rawRefs.map((r, i) => extractInlineOrUriString(r, "instances[0].referenceImages[" + i + "]", "image/jpeg")).filter(Boolean);
    }
    if (inst.video !== undefined && inst.video !== null) {
      const vid = extractInlineOrUriString(inst.video, "instances[0].video", "video/mp4");
      if (vid) req.video = vid;
    }
    const rawRefVids = Array.isArray(inst.referenceVideos) ? inst.referenceVideos : (Array.isArray(inst.reference_videos) ? inst.reference_videos : []);
    if (rawRefVids.length > 0) {
      req.reference_videos = rawRefVids.map((r, i) => extractInlineOrUriString(r, "instances[0].referenceVideos[" + i + "]", "video/mp4")).filter(Boolean);
    }
    const taskVal = inst.task !== undefined ? inst.task : params.task;
    if (typeof taskVal === "string" && taskVal.trim()) {
      req.task = taskVal.trim();
    }
    const normalized = sanitizeAndNormalizeRequest(req, model);
    return {
      kind: "submit",
      model,
      action: inferAction(normalized),
      requestBody: normalized,
    };
  },

  operation(ctx, task) {
    const data = unwrapBody(isObject(task && task.data) ? task.data : {});
    const model = (typeof data.model === "string" && data.model.trim()) || ((task && task.properties && task.properties.origin_model_name) || "gemini-omni-1.2-flash");
    const opName = "models/" + model + "/operations/" + task.task_id;
    if (task.status === "FAILURE") {
      return {
        name: opName,
        done: true,
        error: {code: 13, message: task.fail_reason || failureMessage(data)},
      };
    }
    if (task.status !== "SUCCESS") {
      return {name: opName, done: false};
    }
    return {
      name: opName,
      done: true,
      response: {
        "@type": "type.googleapis.com/google.ai.generativelanguage.v1beta.PredictLongRunningResponse",
        generateVideoResponse: {
          generatedSamples: [{video: {uri: resolvePartnerVideoURL(ctx, task), mimeType: "video/mp4"}}],
        },
      },
    };
  },

  createInteraction(ctx) {
    if (!ctx.body || ctx.body.kind !== "json" || !isObject(ctx.body.value)) {
      throw new Error("JSON object body is required for Interactions API");
    }
    const body = ctx.body.value;
    const rawModel = typeof (body.model !== undefined ? body.model : body.agent) === "string"
      ? String(body.model !== undefined ? body.model : body.agent).trim()
      : "";
    if (!rawModel) throw new Error("model or agent is required");
    const model = canonicalModel(rawModel);
    if (body.store === false && body.background === true) {
      throw new Error("store=false is incompatible with background=true");
    }
    if (body.stream === true) {
      throw new Error("Streaming SSE is not supported for asynchronous video generation; set background=true and poll GET /v1beta/interactions/{id}");
    }

    const texts = [];
    const images = [];
    const videos = [];
    function readPart(p, lbl) {
      if (p === undefined || p === null) return;
      if (typeof p === "string") {
        if (p.trim()) texts.push(p.trim());
        return;
      }
      if (!isObject(p)) return;
      const t = typeof p.type === "string" ? p.type.trim().toLowerCase() : "";
      if (t === "text" || t === "input_text" || (!t && typeof p.text === "string")) {
        if (typeof p.text === "string" && p.text.trim()) texts.push(p.text.trim());
        return;
      }
      const pMime = typeof (p.mime_type || p.mimeType) === "string" ? String(p.mime_type || p.mimeType).trim().toLowerCase() : "";
      if (t === "video" || t === "input_video" || t === "video_url" || p.video_url || pMime.startsWith("video/")) {
        const vid = extractInlineOrUriString(p, lbl, "video/mp4");
        if (vid) videos.push(vid);
        return;
      }
      if (t === "image" || t === "input_image" || t === "image_url" || p.inlineData || p.inline_data || p.fileData || p.file_data || p.data || p.uri || p.image_url) {
        const img = extractInlineOrUriString(p, lbl, "image/jpeg");
        if (img) images.push(img);
      }
    }

    if (typeof body.input === "string") {
      if (body.input.trim()) texts.push(body.input.trim());
    } else if (Array.isArray(body.input)) {
      for (let i = 0; i < body.input.length; i++) {
        const it = body.input[i];
        if (isObject(it) && it.content !== undefined) {
          const arr = Array.isArray(it.content) ? it.content : [it.content];
          for (let j = 0; j < arr.length; j++) readPart(arr[j], "input[" + i + "].content[" + j + "]");
        } else {
          readPart(it, "input[" + i + "]");
        }
      }
    } else if (isObject(body.input)) {
      readPart(body.input, "input");
    }

    const genCfg = isObject(body.generation_config) ? body.generation_config : (isObject(body.generationConfig) ? body.generationConfig : {});
    const vidCfg = isObject(genCfg.video_config) ? genCfg.video_config : (isObject(genCfg.videoConfig) ? genCfg.videoConfig : {});
    const taskVal = typeof vidCfg.task === "string" && vidCfg.task.trim() ? vidCfg.task.trim() : "";

    const req = {model};
    const prompt = texts.join("\n") || (typeof body.prompt === "string" ? body.prompt.trim() : "");
    if (prompt) req.prompt = prompt;
    if (images.length === 1) req.image = images[0];
    else if (images.length === 2 && taskVal.toLowerCase() === "image_to_video") {
      req.image = images[0];
      req.last_frame = images[1];
    } else if (images.length > 1) req.reference_images = images;
    if (videos.length > 0) {
      const lowTask = taskVal.toLowerCase();
      if (lowTask === "edit" || lowTask === "extend") {
        req.video = videos[0];
        if (videos.length > 1) req.reference_videos = videos.slice(1);
      } else {
        req.reference_videos = videos;
      }
    }
    if (taskVal) req.task = taskVal;

    const formats = Array.isArray(body.response_format)
      ? body.response_format
      : (isObject(body.response_format) ? [body.response_format] : []);
    for (const fmt of formats) {
      if (!isObject(fmt)) continue;
      if (fmt.duration !== undefined && fmt.duration !== null && fmt.duration !== "") req.seconds = fmt.duration;
      if (typeof fmt.resolution === "string" && fmt.resolution.trim()) req.resolution = fmt.resolution.trim().toLowerCase();
      const ar = fmt.aspect_ratio !== undefined ? fmt.aspect_ratio : fmt.aspectRatio;
      if (typeof ar === "string" && ar.trim()) req.aspect_ratio = ar.trim();
    }

    if (req.seconds === undefined) {
      const ds = vidCfg.duration_seconds !== undefined ? vidCfg.duration_seconds : (vidCfg.durationSeconds !== undefined ? vidCfg.durationSeconds : (body.seconds !== undefined ? body.seconds : body.duration));
      if (ds !== undefined) req.seconds = ds;
    }
    if (req.resolution === undefined && typeof (vidCfg.resolution || body.resolution) === "string") {
      req.resolution = String(vidCfg.resolution || body.resolution).trim().toLowerCase();
    }
    if (req.aspect_ratio === undefined) {
      const ar2 = vidCfg.aspect_ratio || vidCfg.aspectRatio || body.aspect_ratio || body.aspectRatio;
      if (typeof ar2 === "string" && ar2.trim()) req.aspect_ratio = ar2.trim();
    }
    const neg = vidCfg.negative_prompt || vidCfg.negativePrompt || body.negative_prompt;
    if (typeof neg === "string" && neg.trim()) req.negative_prompt = neg.trim();

    const normalized = sanitizeAndNormalizeRequest(req, model);
    return {
      kind: "submit",
      model,
      action: inferAction(normalized),
      requestBody: normalized,
    };
  },

  interaction(ctx, task) {
    const data = unwrapBody(isObject(task && task.data) ? task.data : {});
    const model = (typeof data.model === "string" && data.model.trim()) || ((task && task.properties && task.properties.origin_model_name) || "gemini-omni-1.2-flash");
    const createdSec = Number(data.created_at || (task && task.created_at)) || Math.floor(Date.now() / 1000);
    const updatedSec = Number(data.completed_at || (task && (task.finish_time || task.updated_at)) || createdSec) || createdSec;
    let status = "in_progress";
    if (task.status === "SUCCESS") status = "completed";
    else if (task.status === "FAILURE") status = "failed";

    const out = {
      id: task.task_id,
      object: "interaction",
      model,
      created: toRFC3339(createdSec),
      updated: toRFC3339(updatedSec),
      status,
    };
    if (task.status === "SUCCESS") {
      out.steps = [
        {
          type: "model_output",
          content: [{type: "video", mime_type: "video/mp4", uri: resolvePartnerVideoURL(ctx, task)}],
        },
      ];
    } else if (task.status === "FAILURE") {
      const msg = task.fail_reason || failureMessage(data);
      out.error = {code: "INTERNAL", message: msg};
      out.errors = [{code: "INTERNAL", message: msg}];
    }
    return out;
  },

  error(ctx, err) {
    return {
      error: {
        code: (err && err.httpStatus) || 400,
        message: (err && err.message) || "Invalid request",
        status: ((err && err.httpStatus) || 400) >= 500 ? "INTERNAL" : "INVALID_ARGUMENT",
      },
    };
  },
};

export const protocols = {
  openai_video: {
    decodeRequest(ctx) {
      if (ctx.operation !== "create" || ctx.stream) {
        throw new Error("Only asynchronous video creation is supported");
      }
      const decoded = decodeBody(ctx.body);
      const model = canonicalModel(ctx.upstreamModel || ctx.model || decoded.model);
      const normalized = sanitizeAndNormalizeRequest(decoded, model);
      return {
        kind: "submit",
        model: ctx.model || model,
        action: inferAction(normalized),
        requestBody: normalized,
      };
    },
    render(ctx, task) {
      const statuses = {
        NOT_START: "queued",
        SUBMITTED: "queued",
        QUEUED: "queued",
        IN_PROGRESS: "in_progress",
        SUCCESS: "completed",
        FAILURE: "failed",
      };
      const data = unwrapBody(isObject(task && task.data) ? task.data : {});
      const result = {
        id: task.task_id,
        object: "video",
        model: ctx.model,
        status: statuses[task.status] || "queued",
      };
      for (const field of ["created_at", "completed_at", "progress", "resolution", "aspect_ratio", "size", "duration_seconds", "usage", "draft", "draft_task_id", "last_frame_url"]) {
        if (data[field] !== undefined) result[field] = data[field];
      }
      if (data.seconds !== undefined) result.seconds = String(data.seconds);
      if (task.status === "SUCCESS" && isObject(result.usage) && typeof result.usage.seconds === "number" && Number.isFinite(result.usage.seconds) && result.usage.seconds > 0) {
        result.seconds = String(result.usage.seconds);
      }
      if (task.status === "SUCCESS") {
        const r2Url = extractNeutralR2VideoURL(data);
        const origin = ctx && typeof ctx.serverAddress === "string" && /^https?:\/\//i.test(ctx.serverAddress.trim())
          ? ctx.serverAddress.trim().replace(/\/+$/, "")
          : "";
        const contentUrl = r2Url || (origin + "/v1/videos/" + encodeURIComponent(task.task_id) + "/content");
        result.url = contentUrl;
        result.video_url = contentUrl;
      }
      if (task.status === "FAILURE") {
        result.error = {
          code: "video_generation_failed",
          message: task.fail_reason || failureMessage(data),
        };
      }
      return result;
    },
  },
};
