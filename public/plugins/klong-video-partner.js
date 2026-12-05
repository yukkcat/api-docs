// Klong AI Official Downstream Video Plugin for New API (API v1)
// 小恐龙 API（https://api.klong.lat）官方全系视频下游对接插件 v1.0.0
//
// 快速安装（下游 New API 站长仅需 3 步）：
// 1. 在 New API 管理后台「任务插件」上传本文件并点击「启用」。
// 2. 在「渠道」新建渠道 -> 类型选「任务插件」，绑定「小恐龙视频官方插件」：
//    - 接口地址（Base URL）：https://api.klong.lat
//    - 密钥（API Key）：填入你在 https://api.klong.lat 创建的「视频分组」令牌
//    - 模型：一键填入全部 11 款模型并保存
// 3. 在「模型定价」中为各模型设置你的对外售价即可开卖（自动支持本地文件直传、Base64、按秒/按次计费、失败自动退费与后台制品预览）。

const DEFAULT_BASE_URL = "https://api.klong.lat";

const MAX_IMAGE_BYTES = 30 * 1024 * 1024;
const MAX_VIDEO_BYTES = 80 * 1024 * 1024;
const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
const MAX_TOTAL_UPLOAD_BYTES = 100 * 1024 * 1024;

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
    minSeconds: 3,
    maxSeconds: 15,
    resolutions: ["480p", "768p", "1088p", "1440p"],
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
    billing: "per_second",
    defaultSeconds: 4,
    minSeconds: 4,
    maxSeconds: 30,
    resolutions: ["480p", "720p", "1080p", "4k"],
    defaultResolution: "480p",
  },
  "muse-video": {
    billing: "per_request",
    defaultSeconds: 6,
    minSeconds: 1,
    maxSeconds: 30,
    resolutions: ["720p", "1080p"],
    defaultResolution: "720p",
  },
  "seedance2.5-flash-fixed": {
    billing: "per_request",
    defaultSeconds: 5,
    minSeconds: 4,
    maxSeconds: 30,
    resolutions: ["720p"],
    defaultResolution: "720p",
  },
  "magi2": {
    billing: "per_request",
    defaultSeconds: 5,
    minSeconds: 4,
    maxSeconds: 30,
    resolutions: ["1080p"],
    defaultResolution: "1080p",
  },
};

const ALL_MODELS = Object.keys(MODEL_SPECS);
const MODEL_CASES = new Map(ALL_MODELS.map((m) => [m.toLowerCase(), m]));

const ALLOWED_FIELDS = new Set([
  "model", "prompt", "seconds", "duration", "size", "resolution", "ratio", "aspect_ratio", "orientation", "n",
  "task_mode", "mode", "video_url",
  "input_reference", "image", "image_url", "reference_image",
  "first_frame", "firstFrame", "start_image_url",
  "last_frame", "lastFrame", "end_image_url",
  "images", "reference_images", "referenceImages",
  "video", "videos", "reference_videos", "referenceVideos",
  "audio", "audios", "reference_audios", "referenceAudios",
  "references", "filePaths", "file_paths",
  "seed", "style", "extra", "metadata",
]);

const ARRAY_FORM_FIELDS = new Set([
  "images", "reference_images", "referenceImages",
  "videos", "reference_videos", "referenceVideos",
  "audios", "reference_audios", "referenceAudios",
  "filePaths", "file_paths",
]);

const JSON_FORM_FIELDS = new Set([
  "references", "extra", "metadata",
  "images", "reference_images", "referenceImages",
  "videos", "reference_videos", "referenceVideos",
  "audios", "reference_audios", "referenceAudios",
  "filePaths", "file_paths",
]);

const SINGLE_FILE_FIELDS = new Set([
  "input_reference", "image", "reference_image",
  "first_frame", "firstFrame", "start_image_url",
  "last_frame", "lastFrame", "end_image_url",
  "video", "video_url", "audio",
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
const SCHEMA_SD_4 = {seconds: SECONDS_FIELD, resolution: makeResEnum(["480p", "720p", "1080p", "4k"])};
const SCHEMA_STD_3 = {seconds: SECONDS_FIELD, resolution: makeResEnum(["480p", "720p", "1080p"])};
const SCHEMA_H3_4 = {seconds: SECONDS_FIELD, resolution: makeResEnum(["480p", "768p", "1088p", "1440p"])};
const SCHEMA_PER_REQ = {requests: REQUESTS_FIELD};
const SCHEMA_ALL = {
  seconds: SECONDS_FIELD,
  requests: REQUESTS_FIELD,
  resolution: makeResEnum(["480p", "720p", "768p", "1080p", "1088p", "1440p", "4k"]),
};

export const meta = {
  apiVersion: 1,
  key: "klong-video-partner",
  name: {en: "Klong Video Official", zh: "小恐龙视频官方插件"},
  description: {
    en: "Official Klong API downstream video plugin supporting all 11 models, direct file uploads, Base64, and tiered billing.",
    zh: "小恐龙 API（api.klong.lat）官方全系视频下游对接插件，一键支持全部 11 款模型、本地文件直传、Base64、阶梯计费与制品预览。",
  },
  version: "1.0.0",
  author: {name: "Klong AI"},
  baseUrl: DEFAULT_BASE_URL,
  upstreams: ["vendor", "new_api"],
  models: ALL_MODELS,
  fetchMode: "per_task",
  protocols: ["openai_video"],
  auth: "api_key",
  usageSchema: SCHEMA_ALL,
  usageProfiles: [
    {models: ["seedance2.0-mini", "seedance2.0-fast", "seedance2.5-flash"], schema: SCHEMA_SD_2},
    {models: ["seedance2.0", "seedance2.5"], schema: SCHEMA_SD_4},
    {models: ["grok-imagine-video-1.5", "wan-3.0"], schema: SCHEMA_STD_3},
    {models: ["minimax-h3"], schema: SCHEMA_H3_4},
    {models: ["muse-video", "seedance2.5-flash-fixed", "magi2"], schema: SCHEMA_PER_REQ},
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
  const raw = requiredString(v, "model");
  const hit = MODEL_CASES.get(raw.toLowerCase());
  if (!hit) throw new Error("Unsupported video model: " + raw);
  return hit;
}

function parsePositiveInt(v, name) {
  if (typeof v !== "number" && !(typeof v === "string" && /^\d+$/.test(v.trim()))) {
    throw new Error(name + " must be a positive integer");
  }
  const n = Number(v);
  if (!Number.isSafeInteger(n) || n <= 0) throw new Error(name + " must be a positive integer");
  return n;
}

function inferFileCategoryAndMime(file) {
  const field = typeof file.field === "string" ? file.field.replace(/\[\]$/, "") : "";
  const rawMime = typeof file.mimeType === "string" ? file.mimeType.split(";")[0].trim().toLowerCase() : "";
  const fname = typeof file.filename === "string" ? file.filename.toLowerCase() : "";

  if (field === "video" || field === "video_url" || field === "videos" || field === "reference_videos" || field === "referenceVideos") {
    const mime = rawMime.startsWith("video/") ? rawMime : (fname.endsWith(".mov") ? "video/quicktime" : (fname.endsWith(".webm") ? "video/webm" : "video/mp4"));
    return {category: "video", mime, limit: MAX_VIDEO_BYTES};
  }
  if (field === "audio" || field === "audios" || field === "reference_audios" || field === "referenceAudios") {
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
  const m = /^(\d{2,5})x(\d{2,5})$/.exec(s);
  if (!m) return undefined;
  const shortEdge = Math.min(Number(m[1]), Number(m[2]));
  if (shortEdge >= 2000 && spec.resolutions.includes("4k")) return "4k";
  if (shortEdge >= 1400 && spec.resolutions.includes("1440p")) return "1440p";
  if (shortEdge >= 1084 && spec.resolutions.includes("1088p")) return "1088p";
  if (shortEdge >= 1000 && spec.resolutions.includes("1080p")) return "1080p";
  if (shortEdge >= 750 && spec.resolutions.includes("768p")) return "768p";
  if (shortEdge >= 700 && spec.resolutions.includes("720p")) return "720p";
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
      } else {
        throw new Error(key + " must be JSON encoded in form requests");
      }
    } else {
      if (values.length !== 1) throw new Error("Each scalar form field must occur once: " + key);
      out[key] = values[0];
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
        throw new Error("Total uploaded media size exceeds 100 MiB");
      }
      const placeholder = {
        __fileRef: file.ref,
        encoding: "dataUrl",
        mimeType: info.mime,
        maxBytes: info.limit,
      };

      if (SINGLE_FILE_FIELDS.has(cleanField)) {
        if (cleanField === "input_reference" && out.input_reference !== undefined) {
          // Multiple files passed under input_reference -> promote to reference_images array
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
    const sec = parsePositiveInt(rawSec, "seconds");
    if (sec < spec.minSeconds || sec > spec.maxSeconds) {
      throw new Error("seconds must be between " + spec.minSeconds + " and " + spec.maxSeconds + " for " + model);
    }
    payload.seconds = sec;
  }
  if (payload.n !== undefined && parsePositiveInt(payload.n, "n") !== 1) {
    throw new Error("Only n=1 is supported");
  }
  return payload;
}

function computeUsageFacts(rawBody, modelValue) {
  const model = canonicalModel(modelValue || (rawBody && rawBody.model));
  const spec = MODEL_SPECS[model];
  if (spec.billing === "per_request") {
    return {billing: "per_request", requests: 1};
  }
  const rawSec = rawBody && (rawBody.seconds !== undefined ? rawBody.seconds : rawBody.duration);
  const seconds = rawSec !== undefined ? parsePositiveInt(rawSec, "seconds") : spec.defaultSeconds;

  let resolution = rawBody && typeof rawBody.resolution === "string" && rawBody.resolution.trim()
    ? rawBody.resolution.trim().toLowerCase()
    : undefined;
  if (!resolution && rawBody && rawBody.size !== undefined) {
    resolution = deriveResolutionFromSize(String(rawBody.size), spec);
  }
  if (!resolution || !spec.resolutions.includes(resolution)) {
    resolution = spec.defaultResolution;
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
  if (isObject(raw) && isObject(raw.data) && (raw.data.id || raw.data.task_id)) {
    return raw.data;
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

function failureMessage(body) {
  if (isObject(body.error) && typeof body.error.message === "string" && body.error.message.trim()) {
    return body.error.message.trim().slice(0, 600);
  }
  if (typeof body.fail_reason === "string" && body.fail_reason.trim()) {
    return body.fail_reason.trim().slice(0, 600);
  }
  if (typeof body.error === "string" && body.error.trim()) {
    return body.error.trim().slice(0, 600);
  }
  if (typeof body.message === "string" && body.message.trim()) {
    return body.message.trim().slice(0, 600);
  }
  return "Video generation failed";
}

function inferAction(payload) {
  if (payload.task_mode === "edit" || payload.mode === "edit") return "video_edit";
  if (payload.task_mode === "extend" || payload.mode === "extend") return "video_extend";
  if (payload.reference_videos || payload.referenceVideos || payload.videos || payload.reference_audios || payload.referenceAudios || payload.audios || payload.reference_images || payload.referenceImages || payload.images || payload.references) {
    return "reference_to_video";
  }
  if (payload.input_reference || payload.image || payload.image_url || payload.first_frame || payload.start_image_url) {
    return "image_to_video";
  }
  return "text_to_video";
}

export function buildSubmitRequest(ctx) {
  const model = canonicalModel(ctx.upstreamModel || ctx.model);
  const body = sanitizeAndNormalizeRequest(ctx.requestBody || {}, model);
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

export function parseTaskResult(ctx, value, response) {
  if (isObject(response)) {
    checkHTTP(response.status !== undefined ? response.status : response.statusCode);
  }
  const body = responseObject(value, requiredString(ctx.taskId, "taskId"));
  const status = statusName(body.status);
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
  return {seconds: u.seconds, resolution: u.resolution};
}

export function extractUsageOnSubmit(ctx) {
  return extractUsage(ctx);
}

export function extractUsageOnComplete(task, result, data) {
  const saved = isObject(task) && isObject(task.state) && isObject(task.state.klong_partner)
    ? task.state.klong_partner.usage
    : null;
  const isFailure = result && result.status === "FAILURE";

  if (saved && saved.billing === "per_request") {
    return {requests: isFailure ? 0 : 1};
  }

  const baseRes = saved && saved.resolution ? saved.resolution : "480p";
  if (isFailure) {
    return {seconds: 0, resolution: baseRes};
  }

  const body = unwrapBody(data || (task && task.data));
  let finalSeconds = saved && Number.isFinite(Number(saved.seconds)) ? Number(saved.seconds) : 5;
  let finalRes = baseRes;
  if (isObject(body)) {
    const repSec = Number(body.seconds);
    if (Number.isFinite(repSec) && repSec > 0 && repSec <= 60) {
      finalSeconds = repSec;
    }
    if (typeof body.resolution === "string" && body.resolution.trim()) {
      finalRes = body.resolution.trim().toLowerCase();
    }
  }
  return {seconds: finalSeconds, resolution: finalRes};
}

export function listArtifacts(task) {
  if (!task || task.status !== "SUCCESS") return [];
  return [{key: "video", type: "video", mimeType: "video/mp4"}];
}

export function buildContentRequest(ctx) {
  if (ctx.artifactKey !== "video") throw new Error("artifact_not_found");
  const method = (ctx.clientRequest && ctx.clientRequest.method) || "GET";
  if (method !== "GET" && method !== "HEAD") throw new Error("Content method must be GET or HEAD");
  const upstreamId = requiredString(ctx.upstreamTaskId, "upstreamTaskId");
  return {
    url: endpoint(ctx, "/v1/videos/" + encodeURIComponent(upstreamId) + "/content"),
    method,
    headers: authHeaders(ctx),
  };
}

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
        model: ctx.model,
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
      for (const field of ["created_at", "completed_at", "progress", "resolution", "aspect_ratio"]) {
        if (data[field] !== undefined) result[field] = data[field];
      }
      if (data.seconds !== undefined) result.seconds = String(data.seconds);
      if (task.status === "SUCCESS") {
        const origin = ctx && typeof ctx.serverAddress === "string" && /^https?:\/\//i.test(ctx.serverAddress.trim())
          ? ctx.serverAddress.trim().replace(/\/+$/, "")
          : "";
        const contentUrl = origin + "/v1/videos/" + encodeURIComponent(task.task_id) + "/content";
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
