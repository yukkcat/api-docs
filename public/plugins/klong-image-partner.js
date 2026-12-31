// Klong AI Official Downstream Async Image Plugin for New API (API v1)
// 小恐龙 API（https://api.klong.lat）官方全系画图异步任务下游对接插件 v1.5.0
//
// 快速安装（下游 New API 站长仅需 3 步）：
// 1. 在 New API 管理后台「系统设置 -> 任务插件」上传本文件并确认状态为「已启用」。
// 2. 在「渠道」新建渠道 -> 类型选「任务插件」，绑定「小恐龙画图官方插件」：
//    - 接口地址（Base URL）：https://api.klong.lat（末尾不要加 /v1）
//    - 密钥（API Key）：填入你在 https://api.klong.lat 创建的对应分组令牌（如「画图分组」或「gpt-image」分组）
//    - 模型：一键填入插件支持的模型并保存
// 3. 在「模型定价」中按「生成张数（image_count）」或「分辨率档位（1k/2k/4k/8k）」设置对外售价即可开卖
//    （原生支持本地图片/PDF/MP4 视频 multipart 直传、香蕉 3 满血 8K/透明背景/无损直超分/多图层拆解/YouTube 生图，失败自动全额退费）。

const DEFAULT_BASE_URL = "https://api.klong.lat";

const MAX_FILE_BYTES = 50 * 1024 * 1024;
const MAX_TOTAL_UPLOAD_BYTES = 100 * 1024 * 1024;
const MAX_N = 10;

const SUPPORTED_MODELS = [
  "nano-banana-3",
  "nano-banana-2.1",
  "nano-banana-pro",
  "nano-banana-2",
  "nano-banana-2-lite",
  "nano-banana",
  "gemini-nano-banana-3",
  "gemini-nano-banana-2.1",
  "gemini-3-pro-image-preview",
  "gemini-3.1-flash-image-preview",
  "gemini-3.1-flash-lite-image",
  "gemini-2.5-flash-image",
  "seedream-5.5",
  "seedream-5.5-b",
  "seedream-5.0-pro",
  "grok-imagine-image-2.0",
  "midjourney-v9",
  "midjourney-v8.2",
  "flux-1.1-pro",
  "flux-1.1-ultra",
  "flux-2-pro",
  "flux-3-image",
  "muse-image",
  "gpt-image-2",
  "gpt-image-2-1k",
  "gpt-image-2-2k",
  "gpt-image-2-exact",
  "gpt-image-2-open",
  "gpt-image-2.5",
  "gpt-image-2.5-1k",
  "gpt-image-2.5-flare",
  "gpt-image-2.5-flare-open",
  "gpt-image-2.5-sunburst",
  "gpt-image-2.5-sunburst-open",
  "gpt-image-2.5-exact",
  "gpt-image-2.6",
  "gpt-image-2.6-1k",
  "gpt-image-2.6-flare",
  "gpt-image-2.6-flare-open",
  "gpt-image-2.6-sunburst",
  "gpt-image-2.6-sunburst-open",
  "gpt-image-2.6-exact",
];

const MODEL_ALIASES = new Map([
  ["nano-banana3", "nano-banana-3"],
  ["nano-banana2", "nano-banana-2"],
  ["nana-banana-2.1", "nano-banana-2.1"],
  ["gemini-3-pro-image", "gemini-3-pro-image-preview"],
  ["gemini-3.1-flash-image", "gemini-3.1-flash-image-preview"],
  ["gemini-2.5-flash-image-preview", "gemini-2.5-flash-image"],
  ["seedream-5.0", "seedream-5.0-pro"],
  ["fluxpro", "flux-1.1-pro"],
  ["flux-pro-1.1", "flux-1.1-pro"],
  ["flux-1.1", "flux-1.1-pro"],
  ["fluxultra", "flux-1.1-ultra"],
  ["flux-1.1-pro-ultra", "flux-1.1-ultra"],
  ["flux-ultra", "flux-1.1-ultra"],
  ["fluxpro-2", "flux-2-pro"],
  ["flux2-pro", "flux-2-pro"],
  ["flux-2", "flux-2-pro"],
  ["flux-3", "flux-3-image"],
  ["flux3", "flux-3-image"],
  ["flux-3-pro", "flux-3-image"],
  ["muse-image-2", "muse-image"],
  ["muse-image-2.0", "muse-image"],
  ["muse2-image", "muse-image"],
]);

const MODEL_CASES = new Map(SUPPORTED_MODELS.map((m) => [m.toLowerCase(), m]));

const IMAGE_COUNT_FIELD = {
  type: "number",
  unit: "count",
  unitLabel: {en: "image", zh: "张"},
  description: {en: "Generated image count", zh: "生成图片张数"},
};

const REQUEST_COUNT_FIELD = {
  type: "number",
  unit: "count",
  unitLabel: {en: "gen", zh: "次"},
  description: {en: "Billable generation requests (4 images / 24 in draft)", zh: "按次计费（默认每次 4 图，draft 草图 24 图）"},
};

const REQUEST_COUNT_V9_FIELD = {
  type: "number",
  unit: "count",
  unitLabel: {en: "gen", zh: "次"},
  description: {en: "Billable generation requests (fast queue, 4 images per run)", zh: "按次计费（快速队列，每次固定 4 图）"},
};

function makeTierEnum(values) {
  const enumLabels = {};
  for (const v of values) {
    enumLabels[v] = {en: v.toUpperCase(), zh: v.toUpperCase()};
  }
  return {
    enum: values,
    enumLabels,
    description: {en: "Output resolution tier", zh: "输出图片分辨率档位"},
  };
}

const SCHEMA_ALL_4 = {
  image_count: IMAGE_COUNT_FIELD,
  resolution_tier: makeTierEnum(["1k", "2k", "4k", "8k"]),
};

const SCHEMA_STD_3 = {
  image_count: IMAGE_COUNT_FIELD,
  resolution_tier: makeTierEnum(["1k", "2k", "4k"]),
};

const SCHEMA_COUNT_ONLY = {
  image_count: IMAGE_COUNT_FIELD,
};

const SCHEMA_FLUX3 = {
  image_count: IMAGE_COUNT_FIELD,
  resolution_tier: {
    enum: ["base", "hd"],
    enumLabels: {
      base: {en: "0.5K / 1K / 1.5K", zh: "0.5K / 1K / 1.5K"},
      hd: {en: "2K / 4K", zh: "2K / 4K"},
    },
    description: {en: "Output resolution tier", zh: "输出图片分辨率档位"},
  },
};

const SCHEMA_REQUEST_ONLY = {
  requests: REQUEST_COUNT_FIELD,
};

const SCHEMA_MJ_V9 = {
  requests: REQUEST_COUNT_V9_FIELD,
};

export const meta = {
  apiVersion: 1,
  key: "klong-image-partner",
  name: {en: "Klong Image Official", zh: "小恐龙画图官方插件"},
  icon: "Dalle.Color",
  description: {
    en: "Official Klong API async image plugin (/v1/images/tasks) for Nano Banana 3 8K, FLUX 3/2/1.1, Muse 2.0, Midjourney V9 / v8.2, GPT-Image, Seedream & Grok.",
    zh: "小恐龙 API 官方全系异步画图插件（/v1/images/tasks），支持香蕉 3 8K/多图层/超分、FLUX 3/2/1.1 全系、Muse 2.0、Midjourney V9 / v8.2、Seedream、Grok 与 GPT-Image。",
  },
  version: "1.5.0",
  website: "https://docs.klong.lat/docs/image/new-api-plugin",
  author: {name: "Klong AI", url: "https://docs.klong.lat"},
  baseUrl: DEFAULT_BASE_URL,
  allowedHosts: ["api.klong.lat", "api.klong-ai.com"],
  upstreams: ["vendor", "new_api"],
  models: SUPPORTED_MODELS,
  fetchMode: "per_task",
  auth: "api_key",
  usageSchema: SCHEMA_ALL_4,
  usageProfiles: [
    {
      models: ["nano-banana-3", "gemini-nano-banana-3"],
      schema: SCHEMA_ALL_4,
    },
    {
      models: ["midjourney-v9"],
      schema: SCHEMA_MJ_V9,
      examples: [
        {label: "1x Imagine (4 images)", facts: {requests: 1}},
      ],
    },
    {
      models: ["midjourney-v8.2"],
      schema: SCHEMA_REQUEST_ONLY,
    },
    {
      models: ["flux-3-image"],
      schema: SCHEMA_FLUX3,
      examples: [
        {label: "0.5K / 1K / 1.5K 标准档", facts: {image_count: 1, resolution_tier: "base"}},
        {label: "2K / 4K 超清档", facts: {image_count: 1, resolution_tier: "hd"}},
      ],
    },
    {
      models: [
        "nano-banana-2.1",
        "nano-banana-pro",
        "nano-banana-2",
        "nano-banana-2-lite",
        "nano-banana",
        "gemini-nano-banana-2.1",
        "gemini-3-pro-image-preview",
        "gemini-3.1-flash-image-preview",
        "gemini-3.1-flash-lite-image",
        "gemini-2.5-flash-image",
        "seedream-5.5",
        "seedream-5.5-b",
        "seedream-5.0-pro",
        "grok-imagine-image-2.0",
      ],
      schema: SCHEMA_STD_3,
    },
    {
      models: SUPPORTED_MODELS.filter((m) => m.startsWith("gpt-image-") || m === "flux-1.1-pro" || m === "flux-1.1-ultra" || m === "flux-2-pro" || m === "muse-image"),
      schema: SCHEMA_COUNT_ONLY,
    },
  ],
  routes: [
    {method: "POST", path: "/v1/images/tasks", type: "submit", decode: "submitTask", render: "taskSubmitted"},
    {method: "GET", path: "/v1/images/tasks/:task_id", type: "query", render: "taskStatus"},
  ],
  keyHint: {
    en: "Paste your Klong API key (e.g. Draw Group or GPT-Image Group token from https://api.klong.lat/keys)",
    zh: "粘贴在 https://api.klong.lat/keys 创建的令牌（画图分组填「画图分组」令牌；GPT-Image 系列填对应 gpt-image 分组令牌）",
  },
};

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function trimmed(value) {
  return typeof value === "string" ? value.trim() : "";
}

function requiredString(value, name) {
  const s = trimmed(value);
  if (!s) throw new Error(name + " must be a non-empty string");
  return s;
}

function canonicalModel(value) {
  const raw = requiredString(value, "model");
  const lower = raw.toLowerCase();
  if (MODEL_ALIASES.has(lower)) return MODEL_ALIASES.get(lower);
  if (MODEL_CASES.has(lower)) return MODEL_CASES.get(lower);
  return raw;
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

function parseCountN(value) {
  if (value === undefined || value === null || value === "") return 1;
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1 || num > MAX_N) {
    throw new Error("n must be an integer between 1 and " + MAX_N);
  }
  return num;
}

function isCountOnlyModel(lowerModel) {
  return (
    lowerModel.startsWith("gpt-image-") ||
    lowerModel === "flux-1.1-pro" ||
    lowerModel === "flux-1.1-ultra" ||
    lowerModel === "flux-2-pro" ||
    lowerModel === "muse-image"
  );
}

function isMidjourneyModel(lowerModel) {
  return lowerModel === "midjourney-v8.2" || lowerModel === "midjourney-v9";
}

function isFluxModel(lowerModel) {
  return (
    lowerModel === "flux-1.1-pro" ||
    lowerModel === "flux-1.1-ultra" ||
    lowerModel === "flux-2-pro" ||
    lowerModel === "flux-3-image"
  );
}

function detectFlux3Tier(body, rawModel) {
  const m = trimmed(rawModel || body.model).toLowerCase();
  if (/-(2k|4k)(?:-\d{1,2}[x:]\d{1,2})?$/.test(m)) return "hd";
  const tierCandidates = [body.image_size, body.imageSize, body.resolution, body.output_resolution, body.outputResolution];
  for (const c of tierCandidates) {
    const s = trimmed(c).toLowerCase();
    if (!s) continue;
    if (s === "2k" || s === "2048" || s === "2048px" || s === "image_size_two_k" || s === "4k" || s === "4096" || s === "4096px" || s === "image_size_four_k") {
      return "hd";
    }
    return "base";
  }
  const sizeStr = trimmed(body.size).toLowerCase();
  if (sizeStr) {
    if (sizeStr === "2k" || sizeStr === "2048" || sizeStr === "2048px" || sizeStr === "4k" || sizeStr === "4096" || sizeStr === "4096px") {
      return "hd";
    }
    const px = /^(\d{2,5})\s*[x×*]\s*(\d{2,5})$/.exec(sizeStr);
    if (px) {
      const mp = (Number(px[1]) * Number(px[2])) / 1000000;
      return mp > 2.90 ? "hd" : "base";
    }
  }
  const q = trimmed(body.quality).toLowerCase();
  if (q === "high" || q === "hd" || q === "max" || q === "xhigh") return "hd";
  return "base";
}

function detectResolutionTier(body, modelName) {
  const canon = canonicalModel(modelName || body.model || "nano-banana-2").toLowerCase();
  if (canon === "flux-3-image") {
    return detectFlux3Tier(body, modelName || body.model);
  }
  const m = trimmed(modelName).toLowerCase();
  if (m.endsWith("-1k")) return "1k";
  if (m.endsWith("-2k")) return "2k";
  const isB3 = m.includes("banana-3") || m.includes("banana3");
  const genCfg = isObject(body.generationConfig) ? body.generationConfig : (isObject(body.generation_config) ? body.generation_config : null);
  const imgCfg = genCfg && (isObject(genCfg.imageConfig) ? genCfg.imageConfig : (isObject(genCfg.image_config) ? genCfg.image_config : null));
  const nestedSize = imgCfg ? (imgCfg.imageSize || imgCfg.image_size) : undefined;
  const candidates = [body.image_size, body.imageSize, nestedSize, body.resolution, body.size, body.quality];
  for (const c of candidates) {
    const s = trimmed(c).toLowerCase();
    if (!s) continue;
    if (s === "8k" || s === "8192" || s === "image_size_eight_k" || s === "max" || s === "xhigh" || /^([6-9]\d{3}|1\d{4})x\d+$/.test(s) || /^\d+x([6-9]\d{3}|1\d{4})$/.test(s)) {
      return isB3 ? "8k" : "4k";
    }
    if (s === "4k" || s === "4096" || s === "image_size_four_k" || s === "high" || /^([3-5]\d{3})x\d+$/.test(s) || /^\d+x([3-5]\d{3})$/.test(s)) {
      return "4k";
    }
    if (s === "2k" || s === "2048" || s === "image_size_two_k" || s === "medium" || /^(2\d{3})x\d+$/.test(s) || /^\d+x(2\d{3})$/.test(s)) {
      return "2k";
    }
  }
  const promptText = trimmed(body.prompt);
  if (isB3 && /\b8k\b/i.test(promptText)) return "8k";
  if (/\b4k\b/i.test(promptText)) return "4k";
  if (/\b2k\b/i.test(promptText)) return "2k";
  return "1k";
}

function normalizeImageRequestBody(rawBody, fallbackModel) {
  if (!isObject(rawBody)) throw new Error("Request body must be an object");
  const model = canonicalModel(fallbackModel || rawBody.model);
  const taskKind = trimmed(rawBody.task).toLowerCase();
  const promptOptional =
    taskKind === "upscale" ||
    taskKind === "layer_decomposition" ||
    taskKind === "svg_layering";
  const prompt = promptOptional ? trimmed(rawBody.prompt) : requiredString(rawBody.prompt, "prompt");
  const n = parseCountN(rawBody.n);
  if (isFluxModel(model.toLowerCase()) && n !== 1) {
    throw new Error("Flux 系列单次请求固定生成 1 张图片（n=1）；如需多张请发起并发请求");
  }
  if (model.toLowerCase() === "muse-image" && n !== 1) {
    throw new Error("muse-image 单次请求固定生成 1 张图片（n=1）；如需多张请发起并发请求");
  }
  if (isMidjourneyModel(model.toLowerCase()) && n !== 1) {
    throw new Error("Midjourney 单次请求固定按次出图，仅支持 n=1");
  }

  const out = promptOptional && !prompt ? {model, n} : {model, prompt, n};
  for (const k of Object.keys(rawBody)) {
    if (k === "model" || k === "prompt" || k === "n") continue;
    const v = rawBody[k];
    if (v !== undefined && v !== null && v !== "") {
      out[k] = v;
    }
  }
  return out;
}

function decodeMultipartOrJson(bodyObj) {
  if (!bodyObj || (bodyObj.kind !== "json" && bodyObj.kind !== "multipart" && bodyObj.kind !== "form")) {
    throw new Error("JSON or multipart/form-data body is required");
  }
  if (bodyObj.kind === "json") {
    if (!isObject(bodyObj.value)) throw new Error("JSON body must be an object");
    return bodyObj.value;
  }

  const out = {};
  const fields = isObject(bodyObj.fields) ? bodyObj.fields : {};
  const multiSet = new Set([
    "image",
    "image[]",
    "images",
    "images[]",
    "image_url",
    "image_url[]",
    "reference_images",
    "reference_images[]",
    "file",
    "file[]",
    "files",
    "files[]",
    "file_url",
    "file_url[]",
    "video",
    "video[]",
    "video_url",
    "video_url[]",
    "youtube_url",
    "youtube_url[]",
  ]);

  for (const key of Object.keys(fields)) {
    const cleanKey = key.replace(/\[\]$/, "");
    const vals = Array.isArray(fields[key]) ? fields[key] : [fields[key]];
    if ((multiSet.has(key) && vals.length > 1) || key.endsWith("[]") || vals.length > 1) {
      out[cleanKey] = (out[cleanKey] || []).concat(vals);
    } else if (vals[0] !== undefined) {
      out[cleanKey] = vals[0];
    }
  }

  const files = Array.isArray(bodyObj.files) ? bodyObj.files : [];
  let totalBytes = 0;
  const imgRefs = [];
  const docRefs = [];
  const videoRefs = [];

  for (const f of files) {
    if (!isObject(f) || !trimmed(f.ref)) continue;
    const size = Number(f.size || 0);
    if (size > MAX_FILE_BYTES) throw new Error("Single uploaded file cannot exceed 50 MB");
    totalBytes += size;
    if (totalBytes > MAX_TOTAL_UPLOAD_BYTES) throw new Error("Total uploaded files cannot exceed 100 MB");
    const cleanField = String(f.field || "image").replace(/\[\]$/, "").toLowerCase();
    const defaultName = cleanField === "file" || cleanField === "files"
      ? "document.pdf"
      : (cleanField === "video" ? "clip.mp4" : "image.png");
    const defaultMime = cleanField === "file" || cleanField === "files"
      ? "application/pdf"
      : (cleanField === "video" ? "video/mp4" : "image/png");
    const refMarker = {
      __klong_upload_ref__: trimmed(f.ref),
      field: cleanField === "files" ? "file" : (cleanField === "images" ? "image" : cleanField),
      filename: trimmed(f.filename) || defaultName,
      mimeType: trimmed(f.mimeType) || defaultMime,
    };
    if (cleanField === "mask") {
      out.mask = refMarker;
    } else if (cleanField === "file" || cleanField === "files") {
      docRefs.push(refMarker);
    } else if (cleanField === "video") {
      videoRefs.push(refMarker);
    } else {
      imgRefs.push(refMarker);
    }
  }

  if (imgRefs.length === 1 && !out.images && !out.image) {
    out.image = imgRefs[0];
  } else if (imgRefs.length > 0) {
    out.images = (Array.isArray(out.images) ? out.images : []).concat(imgRefs);
  }
  if (docRefs.length === 1 && !out.files && !out.file) {
    out.file = docRefs[0];
  } else if (docRefs.length > 0) {
    out.files = (Array.isArray(out.files) ? out.files : []).concat(docRefs);
  }
  if (videoRefs.length === 1 && !out.video) {
    out.video = videoRefs[0];
  } else if (videoRefs.length > 0) {
    out.video = (Array.isArray(out.video) ? out.video : (out.video ? [out.video] : [])).concat(videoRefs);
  }
  return out;
}

function buildPartnerSubmitDescriptor(ctx, normalizedBody) {
  const targetUrl = endpoint(ctx, "/v1/images/tasks");
  const headers = {
    ...authHeaders(ctx),
    Accept: "application/json",
  };
  if (ctx && typeof ctx.publicTaskId === "string" && /^[A-Za-z0-9_-]{1,150}$/.test(ctx.publicTaskId)) {
    headers["Idempotency-Key"] = "klong-img-partner-" + ctx.publicTaskId;
  }

  const fileParts = [];
  const seenRefs = new Set();

  function addFileMarker(marker, fallbackField) {
    const ref = trimmed(marker.__klong_upload_ref__);
    if (!ref || seenRefs.has(ref)) return;
    seenRefs.add(ref);
    const fieldName = trimmed(marker.field) || fallbackField || "image";
    fileParts.push({
      name: fieldName,
      fileRef: ref,
      filename: trimmed(marker.filename) || "upload.bin",
    });
  }

  function stripMarkers(val, keyHint) {
    if (isObject(val) && val.__klong_upload_ref__) {
      addFileMarker(val, keyHint);
      return undefined;
    }
    if (Array.isArray(val)) {
      const rest = [];
      for (const item of val) {
        const cleaned = stripMarkers(item, keyHint);
        if (cleaned !== undefined) rest.push(cleaned);
      }
      return rest.length > 0 ? rest : undefined;
    }
    if (isObject(val)) {
      const copy = {};
      for (const k of Object.keys(val)) {
        const cleaned = stripMarkers(val[k], k === "files" ? "file" : (k === "images" ? "image" : k));
        if (cleaned !== undefined) copy[k] = cleaned;
      }
      return copy;
    }
    return val;
  }

  const cleanPayload = stripMarkers(normalizedBody, "") || {};

  if (Array.isArray(ctx && ctx.files)) {
    for (const f of ctx.files) {
      if (!isObject(f) || !trimmed(f.ref) || seenRefs.has(trimmed(f.ref))) continue;
      seenRefs.add(trimmed(f.ref));
      const rawField = String(f.field || "image").replace(/\[\]$/, "").toLowerCase();
      const fieldName = rawField === "files" ? "file" : (rawField === "images" ? "image" : (rawField || "image"));
      const defaultName = fieldName === "file" ? "document.pdf" : (fieldName === "video" ? "clip.mp4" : "image.png");
      fileParts.push({
        name: fieldName,
        fileRef: trimmed(f.ref),
        filename: trimmed(f.filename) || defaultName,
      });
    }
  }

  if (fileParts.length > 0) {
    const formParts = [];
    for (const [k, v] of Object.entries(cleanPayload)) {
      if (v === undefined || v === null || v === "") continue;
      if (Array.isArray(v)) {
        for (const elem of v) {
          if (elem !== undefined && elem !== null && elem !== "") {
            formParts.push({name: k, value: typeof elem === "object" ? JSON.stringify(elem) : String(elem)});
          }
        }
      } else if (typeof v === "object") {
        formParts.push({name: k, value: JSON.stringify(v)});
      } else {
        formParts.push({name: k, value: String(v)});
      }
    }
    return {
      url: targetUrl,
      method: "POST",
      headers,
      bodyType: "multipart",
      parts: formParts.concat(fileParts),
    };
  }

  return {
    url: targetUrl,
    method: "POST",
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    body: cleanPayload,
  };
}

function statusName(value) {
  const s = trimmed(value).toLowerCase();
  const map = {
    queued: "QUEUED",
    pending: "QUEUED",
    submitted: "QUEUED",
    not_start: "QUEUED",
    in_progress: "IN_PROGRESS",
    processing: "IN_PROGRESS",
    running: "IN_PROGRESS",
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

function sanitizeErrorText(text) {
  if (typeof text !== "string" || !text.trim()) return "Image generation failed";
  return text
    .replace(/\s*\(request id:\s*[A-Za-z0-9_-]{8,80}\)/gi, "")
    .slice(0, 500);
}

function unwrapTaskBody(raw) {
  if (isObject(raw) && isObject(raw.data) && (raw.data.id || raw.data.task_id) && !Array.isArray(raw.data)) {
    return raw.data;
  }
  return raw;
}

function extractImageEntries(dataObj) {
  if (!isObject(dataObj) || !Array.isArray(dataObj.data)) return [];
  const out = [];
  for (const item of dataObj.data) {
    if (!isObject(item)) continue;
    const hasUrl = typeof item.url === "string" && item.url.trim();
    const hasB64 = typeof item.b64_json === "string" && item.b64_json.trim();
    if (!hasUrl && !hasB64) continue;
    const entry = {};
    if (hasUrl) entry.url = item.url.trim();
    if (hasB64) entry.b64_json = item.b64_json.trim();
    if (typeof item.revised_prompt === "string" && item.revised_prompt.trim()) {
      entry.revised_prompt = item.revised_prompt.trim();
    }
    if (typeof item.mime_type === "string" && item.mime_type.trim()) {
      entry.mime_type = item.mime_type.trim();
    }
    if (typeof item.format === "string" && item.format.trim()) {
      entry.format = item.format.trim();
    }
    if (typeof item.layer_index === "number" && Number.isFinite(item.layer_index)) {
      entry.layer_index = item.layer_index;
    }
    if (typeof item.layer_name === "string" && item.layer_name.trim()) {
      entry.layer_name = item.layer_name.trim();
    }
    out.push(entry);
  }
  return out;
}

export const native = {
  submitTask(ctx) {
    const raw = decodeMultipartOrJson(ctx.body);
    const normalized = normalizeImageRequestBody(raw, "");
    const hasRef = Boolean(
      normalized.image ||
      normalized.images ||
      normalized.image_url ||
      normalized.reference_images ||
      normalized.file ||
      normalized.files ||
      normalized.file_url ||
      normalized.video ||
      normalized.video_url ||
      normalized.youtube_url
    );
    return {
      kind: "submit",
      model: normalized.model,
      action: hasRef ? "edit" : "generate",
      requestBody: normalized,
    };
  },
  taskSubmitted(ctx, task) {
    const data = isObject(task && task.data) ? unwrapTaskBody(task.data) : {};
    return {
      id: task.task_id,
      object: "image.task",
      model: ctx.model || (isObject(data) && data.model) || "",
      status: "queued",
      progress: "0%",
      created_at: (isObject(data) && data.created_at) || Math.floor(Date.now() / 1000),
    };
  },
  taskStatus(ctx, task) {
    const statusMap = {
      NOT_START: "queued",
      SUBMITTED: "queued",
      QUEUED: "queued",
      IN_PROGRESS: "in_progress",
      SUCCESS: "completed",
      FAILURE: "failed",
    };
    const rawData = isObject(task && task.data) ? unwrapTaskBody(task.data) : {};
    const data = isObject(rawData) ? rawData : {};
    const out = {
      id: task.task_id,
      object: "image.task",
      model: task.model || data.model || "",
      status: statusMap[task.status] || "in_progress",
      progress: task.status === "SUCCESS" || task.status === "FAILURE" ? "100%" : (task.progress || data.progress || "10%"),
    };
    if (data.created_at !== undefined) out.created_at = data.created_at;
    if (data.completed_at !== undefined) out.completed_at = data.completed_at;
    if (task.status === "SUCCESS") {
      out.data = extractImageEntries(data);
      if (typeof data.grid_image_url === "string" && data.grid_image_url.trim()) {
        out.grid_image_url = data.grid_image_url.trim();
      }
    } else if (task.status === "FAILURE") {
      const errObj = isObject(data.error) ? data.error : {};
      out.error = {
        code: trimmed(errObj.code) || "image_generation_failed",
        message: sanitizeErrorText(task.fail_reason || errObj.message || "Image generation failed"),
      };
    }
    return out;
  },
};

export function buildSubmitRequest(ctx) {
  const model = canonicalModel((ctx && (ctx.upstreamModel || ctx.model)) || (ctx && ctx.requestBody && ctx.requestBody.model));
  const normalized = normalizeImageRequestBody((ctx && ctx.requestBody) || {}, model);
  return buildPartnerSubmitDescriptor(ctx, normalized);
}

export function parseSubmitResponse(ctx, response) {
  const status = isObject(response) ? (response.statusCode !== undefined ? response.statusCode : response.status) : 200;
  if (Number.isInteger(status) && (status < 200 || status >= 300)) {
    throw new Error("Upstream Klong image gateway returned HTTP " + status);
  }
  const rawBody = isObject(response) && isObject(response.body) ? response.body : response;
  const body = unwrapTaskBody(rawBody);
  if (!isObject(body)) throw new Error("Invalid async image submission response");
  const taskId = trimmed(body.id || body.task_id);
  if (!taskId) throw new Error("Async image response did not return a task id");
  const reqBody = (ctx && ctx.requestBody) || {};
  const usage = {
    image_count: parseCountN(reqBody.n),
    resolution_tier: detectResolutionTier(reqBody, (ctx && (ctx.upstreamModel || ctx.model)) || reqBody.model),
  };
  return {
    taskId,
    taskData: body,
    state: {klong_image_partner: {usage}},
  };
}

export function buildQueryRequest(ctx) {
  const taskId = requiredString(ctx && ctx.taskId, "taskId");
  return {
    url: endpoint(ctx, "/v1/images/tasks/" + encodeURIComponent(taskId)),
    method: "GET",
    headers: {
      ...authHeaders(ctx),
      Accept: "application/json",
    },
  };
}

export function parseTaskResult(ctx, value, response) {
  const httpStatus = isObject(response) ? (response.status !== undefined ? response.status : response.statusCode) : 200;
  if (Number.isInteger(httpStatus) && (httpStatus < 200 || httpStatus >= 300)) {
    throw new Error("Upstream Klong image query returned HTTP " + httpStatus);
  }
  const body = unwrapTaskBody(value);
  if (!isObject(body)) {
    return {status: "UNKNOWN", reason: "Invalid async image task payload"};
  }
  const status = statusName(body.status);
  const result = {status, taskData: body, state: ctx && ctx.state};
  if (typeof body.progress === "string" && /^\d{1,3}%$/.test(body.progress)) {
    result.progress = status === "SUCCESS" || status === "FAILURE" ? "100%" : body.progress;
  } else if (status === "SUCCESS" || status === "FAILURE") {
    result.progress = "100%";
  }
  if (status === "FAILURE") {
    const errObj = isObject(body.error) ? body.error : {};
    result.reason = sanitizeErrorText(errObj.message || body.fail_reason || body.message || "Image generation failed");
  }
  return result;
}

export function extractUsage(ctx) {
  const body = (ctx && ctx.requestBody) || {};
  const rawModel = (ctx && (ctx.upstreamModel || ctx.model)) || body.model || "";
  const lowerModel = canonicalModel(rawModel || "nano-banana-2").toLowerCase();
  const n = parseCountN(body.n);
  if (isFluxModel(lowerModel) && n !== 1) {
    throw new Error("Flux 系列单次请求固定生成 1 张图片（n=1）；如需多张请发起并发请求");
  }
  if (lowerModel === "muse-image" && n !== 1) {
    throw new Error("muse-image 单次请求固定生成 1 张图片（n=1）；如需多张请发起并发请求");
  }
  if (isMidjourneyModel(lowerModel)) {
    if (n !== 1) {
      throw new Error("Midjourney 单次请求固定按次出图，仅支持 n=1");
    }
    return {requests: 1};
  }
  if (isCountOnlyModel(lowerModel)) {
    return {image_count: n};
  }
  return {
    image_count: n,
    resolution_tier: detectResolutionTier(body, rawModel),
  };
}

export function extractUsageOnSubmit(ctx) {
  return extractUsage(ctx);
}

export function extractUsageOnComplete(task, result, data) {
  const modelName = canonicalModel(((task && task.model) || "nano-banana-2")).toLowerCase();
  if (isMidjourneyModel(modelName)) {
    return result && result.status === "FAILURE" ? {requests: 0} : {requests: 1};
  }
  const stored =
    isObject(task) &&
    isObject(task.state) &&
    isObject(task.state.klong_image_partner) &&
    isObject(task.state.klong_image_partner.usage)
      ? task.state.klong_image_partner.usage
      : {image_count: 1, resolution_tier: modelName === "flux-3-image" ? "base" : "1k"};
  const tier = stored.resolution_tier || (modelName === "flux-3-image" ? "base" : "1k");
  const countOnly = isCountOnlyModel(modelName);

  if (result && result.status === "FAILURE") {
    return countOnly ? {image_count: 0} : {image_count: 0, resolution_tier: tier};
  }
  const rawSnap = isObject(data) ? data : (isObject(task) && isObject(task.data) ? task.data : {});
  const snap = unwrapTaskBody(rawSnap);
  const items = extractImageEntries(snap);
  const actualCount = items.length > 0 ? items.length : Number((isObject(snap) && snap.image_count) || stored.image_count || 1);
  return countOnly
    ? {image_count: actualCount}
    : {image_count: actualCount, resolution_tier: tier};
}
