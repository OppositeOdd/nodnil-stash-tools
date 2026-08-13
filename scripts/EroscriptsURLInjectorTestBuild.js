// ==UserScript==
// @name         Eroscripts Funscript Heatmap (URL-Injector FULL test build)
// @namespace    local-test
// @version      202608122218
// @description  Full heatmap+merge+URL-injection test build, rebuilt with matched Bun 1.2.22
// @match        https://discuss.eroscripts.com/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
// src/lib/generated.ts
var THEME_ID = "discourse-funscript-heatmap";
var THEME_VERSION = "2.0.0";
var settingsYml = {
  disable_heatmaps: {
    description: "Disable funscript heatmap generation entirely",
    type: "bool",
    default: false,
  },
  solid_background: {
    description: "Use solid background color instead of gradient in heatmaps",
    type: "bool",
    default: false,
  },
  cache_heatmaps: {
    description: "Cache heatmaps for faster loading",
    type: "bool",
    default: true,
  },
  merge_heatmaps: {
    description: "Merge heatmaps of multi-axis funscripts",
    type: "bool",
    default: true,
  },
  multiaxis_download_format: {
    description: "How to download multi-axis funscripts",
    type: "enum",
    default: "v1.1",
    choices: ["v2.0", "v1.1", "v1.0"],
    choiceDescriptions: {
      "v2.0":
        "2.0 - Download as 2.0 funscript, supported since MFP v1.33.9 & XTP v0.55b",
      "v1.1": "1.1 - Download as 1.1 funscript, supported by MFP since forever",
      "v1.0":
        "1.0 (separate) - Download all axis scripts as separate files. Saves you some clicking.",
    },
  },
  stamp_topic_metadata: {
    description:
      "When downloading a script, add the topic URL/tags/creator/date into its metadata",
    type: "bool",
    default: true,
  },
  multiaxis_extension: {
    description: "File extension for merged multi-axis funscripts",
    type: "enum",
    default: ".funscript",
    choices: [".max.funscript", ".funscript"],
    choiceDescriptions: {
      ".max.funscript":
        "Use .max.funscript extension (requires video to be renamed to .max.mp4)",
      ".funscript": "Use .funscript extension",
    },
  },
};
var settings = {};
// src/lib/user_settings.ts
var settingsTitle = "Heatmap Settings";
var USER_SETTINGS_UPDATED_EVENT = `${THEME_ID}-user-settings`;
var userSettings = new Proxy(settings, {
  get(target, prop) {
    const value = localStorage.getItem(`${THEME_ID}-${String(prop)}`);
    try {
      if (value) return JSON.parse(value);
    } catch (e) {
      console.error(e);
    }
    return settings[prop] ?? settingsYml[prop]?.default;
  },
  set(target, prop, value) {
    localStorage.setItem(`${THEME_ID}-${String(prop)}`, JSON.stringify(value));
    return true;
  },
});
function makeSettingsEdits() {
  const container = document.createElement("div");
  container.id = `${THEME_ID}-user-settings`;
  container.style.marginTop = "2em";
  const h3 = document.createElement("h3");
  h3.textContent = settingsTitle;
  container.appendChild(h3);
  for (const [key, config] of Object.entries(settingsYml)) {
    let set = function (value) {
      let prev = userSettings[key];
      userSettings[key] = value;
      document.dispatchEvent(
        new CustomEvent(USER_SETTINGS_UPDATED_EVENT, {
          detail: { key, value, prev, ...config },
        }),
      );
    };
    const label = document.createElement("label");
    label.style.display = "block";
    label.style.marginBottom = "0.5em";
    let input = document.createElement("input");
    if (config.type !== "enum") {
      input.id = `${THEME_ID}-user-${key}`;
      input.style.marginRight = "0.5em";
    }
    if (config.type === "bool") {
      input.type = "checkbox";
      input.checked = !!userSettings[key];
      input.addEventListener("change", () => set(input.checked));
    } else if (config.type === "string") {
      input.type = "text";
      input.value = String(userSettings[key]);
      input.addEventListener("input", () => set(input.value));
    } else if (config.type === "number") {
      input.type = "number";
      input.value = String(userSettings[key]);
      input.addEventListener("input", () => set(+input.value || 0));
    } else if (config.type === "enum") {
      input = document.createElement("select");
      input.style.width = "600px";
      input.style.display = "block";
      for (const choice of config.choices ?? []) {
        const option = document.createElement("option");
        option.value = choice;
        option.textContent = config.choiceDescriptions?.[choice] ?? choice;
        input.appendChild(option);
      }
      input.value = String(userSettings[key]);
      input.addEventListener("change", () => set(input.value));
    }
    if (config.type === "enum") {
      label.append(config.description, input);
    } else {
      label.append(input, config.description);
    }
    container.appendChild(label);
  }
  return container;
}
function injectSettings(url) {
  if (url.startsWith("/u/") && url.includes("/preferences")) {
    requestAnimationFrame(() => {
      if (document.getElementById(`${THEME_ID}-user-settings`)) return;
      const preferences = document.querySelector(".user-preferences");
      if (preferences) {
        preferences.appendChild(makeSettingsEdits());
      }
    });
  }
}

// ../funlib/node_modules/colorizr/dist/index.mjs
var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var COLOR_KEYS = {
  hsl: ["h", "s", "l"],
  oklab: ["l", "a", "b"],
  oklch: ["l", "c", "h"],
  rgb: ["r", "g", "b"],
};
var COLOR_MODELS = ["hsl", "oklab", "oklch", "rgb"];
var DEG2RAD = Math.PI / 180;
var LAB_TO_LMS = {
  l: [0.3963377773761749, 0.2158037573099136],
  m: [-0.1055613458156586, -0.0638541728258133],
  s: [-0.0894841775298119, -1.2914855480194092],
};
var LRGB_TO_LMS = {
  l: [0.4122214708, 0.5363325363, 0.0514459929],
  m: [0.2119034982, 0.6806995451, 0.1073969566],
  s: [0.0883024619, 0.2817188376, 0.6299787005],
};
var LSM_TO_LAB = {
  l: [0.2104542553, 0.793617785, 0.0040720468],
  a: [1.9779984951, 2.428592205, 0.4505937099],
  b: [0.0259040371, 0.7827717662, 0.808675766],
};
var LSM_TO_RGB = {
  r: [4.076741636075958, -3.307711539258063, 0.2309699031821043],
  g: [-1.2684379732850315, 2.609757349287688, -0.341319376002657],
  b: [-0.0041960761386756, -0.7034186179359362, 1.7076146940746117],
};
var PRECISION = 5;
var RAD2DEG = 180 / Math.PI;
var MESSAGES = {
  alpha: "amount must be a number between 0 and 1",
  hueRange: "hue must be a number between 0 and 360",
  input: "input is required",
  inputHex: "input is required and must be a hex",
  inputNumber: "input is required and must be a number",
  inputString: "input is required and must be a string",
  invalid: "invalid input",
  invalidCSS: "invalid CSS string",
  left: "left is required and must be a string",
  lightnessRange: "lightness must be a number between 0 and 1",
  options: "invalid options",
  right: "right is required and must be a string",
  threshold: "threshold must be a number between 0 and 255",
};
function invariant(condition, message) {
  if (condition) {
    return;
  }
  if (true) {
    if (message === undefined) {
      throw new Error("invariant requires an error message argument");
    }
  }
  const error = !message
    ? new Error(
        "Minified exception occurred; use the non-minified dev environment for the full error message and additional helpful warnings.",
      )
    : new Error(message);
  error.name = "colorizr";
  throw error;
}
function isHex(input) {
  if (!isString(input)) {
    return false;
  }
  return /^#([\da-f]{3,4}|[\da-f]{6,8})$/i.test(input);
}
function isHSL(input) {
  if (!isPlainObject(input)) {
    return false;
  }
  const entries = Object.entries(input);
  return (
    !!entries.length &&
    entries.every(([key, value]) => {
      if (key === "h") {
        return value >= 0 && value <= 360;
      }
      if (key === "alpha") {
        return value >= 0 && value <= 1;
      }
      return COLOR_KEYS.hsl.includes(key) && value >= 0 && value <= 100;
    })
  );
}
function isLAB(input) {
  if (!isPlainObject(input)) {
    return false;
  }
  const entries = Object.entries(input);
  return (
    !!entries.length &&
    entries.every(([key, value]) => {
      if (key === "l") {
        return value >= 0 && value <= 100;
      }
      if (key === "alpha") {
        return value >= 0 && value <= 1;
      }
      return COLOR_KEYS.oklab.includes(key) && value >= -1 && value <= 1;
    })
  );
}
function isLCH(input) {
  if (!isPlainObject(input)) {
    return false;
  }
  const entries = Object.entries(input);
  return (
    !!entries.length &&
    entries.every(([key, value]) => {
      if (key === "l") {
        return value >= 0 && value <= 100;
      }
      if (key === "alpha") {
        return value >= 0 && value <= 1;
      }
      return (
        COLOR_KEYS.oklch.includes(key) &&
        value >= 0 &&
        value <= (key === "h" ? 360 : 1)
      );
    })
  );
}
function isNumber(input) {
  return typeof input === "number" && !Number.isNaN(input);
}
function isPlainObject(input) {
  if (!input) {
    return false;
  }
  const { toString } = Object.prototype;
  const prototype = Object.getPrototypeOf(input);
  return (
    toString.call(input) === "[object Object]" &&
    (prototype === null || prototype === Object.getPrototypeOf({}))
  );
}
function isRGB(input) {
  if (!isPlainObject(input)) {
    return false;
  }
  const entries = Object.entries(input);
  return (
    !!entries.length &&
    entries.every(([key, value]) => {
      if (key === "alpha") {
        return value >= 0 && value <= 1;
      }
      return COLOR_KEYS.rgb.includes(key) && value >= 0 && value <= 255;
    })
  );
}
function isString(input, validate = true) {
  const isValid = typeof input === "string";
  if (validate) {
    return isValid && !!input.trim().length;
  }
  return isValid;
}
function clamp(value, min = 0, max = 100) {
  return Math.min(Math.max(value, min), max);
}
function limit(input, model, key) {
  invariant(isNumber(input), "Input is not a number");
  invariant(
    COLOR_MODELS.includes(model),
    `Invalid model${model ? `: ${model}` : ""}`,
  );
  invariant(
    COLOR_KEYS[model].includes(key),
    `Invalid key${key ? `: ${key}` : ""}`,
  );
  switch (model) {
    case "hsl": {
      invariant(COLOR_KEYS.hsl.includes(key), "Invalid key");
      if (["l", "s"].includes(key)) {
        return clamp(input);
      }
      return clamp(input, 0, 360);
    }
    case "rgb": {
      invariant(COLOR_KEYS.rgb.includes(key), "Invalid key");
      return clamp(input, 0, 255);
    }
    default: {
      throw new Error("Invalid inputs");
    }
  }
}
function parseInput(input, model) {
  const keys = COLOR_KEYS[model];
  const validator = {
    hsl: isHSL,
    oklab: isLAB,
    oklch: isLCH,
    rgb: isRGB,
  };
  invariant(isPlainObject(input) || Array.isArray(input), MESSAGES.invalid);
  const value = Array.isArray(input)
    ? { [keys[0]]: input[0], [keys[1]]: input[1], [keys[2]]: input[2] }
    : input;
  invariant(validator[model](value), `invalid ${model} color`);
  return value;
}
function restrictValues(input, precision = PRECISION, forcePrecision = true) {
  const output = new Map(Object.entries(input));
  for (const [key, value] of output.entries()) {
    output.set(key, round(value, precision, forcePrecision));
  }
  return Object.fromEntries(output);
}
function round(input, precision = 2, forcePrecision = true) {
  if (!isNumber(input) || input === 0) {
    return 0;
  }
  if (forcePrecision) {
    const factor2 = 10 ** precision;
    return Math.round(input * factor2) / factor2;
  }
  const absInput = Math.abs(input);
  let digits = Math.abs(Math.ceil(Math.log(absInput) / Math.LN10));
  if (digits === 0) {
    digits = 2;
  } else if (digits > precision) {
    digits = precision;
  }
  let exponent = precision - (digits < 0 ? 0 : digits);
  if (exponent <= 1 && precision > 1) {
    exponent = 2;
  } else if (exponent > precision || exponent === 0) {
    exponent = precision;
  }
  const factor = 10 ** exponent;
  return Math.round(input * factor) / factor;
}
var converters_exports = {};
__export(converters_exports, {
  hex2hsl: () => hex2hsl,
  hex2oklab: () => hex2oklab,
  hex2oklch: () => hex2oklch,
  hex2rgb: () => hex2rgb,
  hsl2hex: () => hsl2hex,
  hsl2oklab: () => hsl2oklab,
  hsl2oklch: () => hsl2oklch,
  hsl2rgb: () => hsl2rgb,
  oklab2hex: () => oklab2hex,
  oklab2hsl: () => oklab2hsl,
  oklab2oklch: () => oklab2oklch,
  oklab2rgb: () => oklab2rgb,
  oklch2hex: () => oklch2hex,
  oklch2hsl: () => oklch2hsl,
  oklch2oklab: () => oklch2oklab,
  oklch2rgb: () => oklch2rgb,
  rgb2hex: () => rgb2hex,
  rgb2hsl: () => rgb2hsl,
  rgb2oklab: () => rgb2oklab,
  rgb2oklch: () => rgb2oklch,
});
function formatHex(input) {
  invariant(isHex(input), MESSAGES.inputHex);
  let color = input.replace("#", "");
  if (color.length === 3 || color.length === 4) {
    const values = [...color];
    color = "";
    values.forEach((d) => {
      color += `${d}${d}`;
    });
  }
  const hex = `#${color}`;
  invariant(isHex(hex), "invalid hex");
  return hex;
}
function hex2rgb(input) {
  invariant(isHex(input), MESSAGES.inputHex);
  const hex = formatHex(input).slice(1);
  return {
    r: parseInt(hex.charAt(0) + hex.charAt(1), 16),
    g: parseInt(hex.charAt(2) + hex.charAt(3), 16),
    b: parseInt(hex.charAt(4) + hex.charAt(5), 16),
  };
}
function rgb2hsl(input) {
  const value = parseInput(input, "rgb");
  const rLimit = limit(value.r, "rgb", "r") / 255;
  const gLimit = limit(value.g, "rgb", "g") / 255;
  const bLimit = limit(value.b, "rgb", "b") / 255;
  const min = Math.min(rLimit, gLimit, bLimit);
  const max = Math.max(rLimit, gLimit, bLimit);
  const delta = max - min;
  let h = 0;
  let s;
  const l = (max + min) / 2;
  let rate;
  switch (max) {
    case rLimit:
      rate = !delta ? 0 : (gLimit - bLimit) / delta;
      h = 60 * rate;
      break;
    case gLimit:
      rate = (bLimit - rLimit) / delta;
      h = 60 * rate + 120;
      break;
    case bLimit:
      rate = (rLimit - gLimit) / delta;
      h = 60 * rate + 240;
      break;
    default:
      break;
  }
  if (h < 0) {
    h = 360 + h;
  }
  if (min === max) {
    s = 0;
  } else {
    s = l < 0.5 ? delta / (2 * l) : delta / (2 - 2 * l);
  }
  return {
    h: Math.abs(+(h % 360).toFixed(2)),
    s: +(s * 100).toFixed(2),
    l: +(l * 100).toFixed(2),
  };
}
function hex2hsl(input) {
  invariant(isHex(input), MESSAGES.inputHex);
  return rgb2hsl(hex2rgb(input));
}
var { cbrt, sign } = Math;
function rgb2lrgb(input) {
  const abs2 = Math.abs(input);
  if (abs2 < 0.04045) {
    return input / 12.92;
  }
  return (sign(input) || 1) * ((abs2 + 0.055) / 1.055) ** 2.4;
}
function rgb2oklab(input, precision = PRECISION) {
  const value = parseInput(input, "rgb");
  const [lr, lg, lb] = [
    rgb2lrgb(value.r / 255),
    rgb2lrgb(value.g / 255),
    rgb2lrgb(value.b / 255),
  ];
  const l = cbrt(
    LRGB_TO_LMS.l[0] * lr + LRGB_TO_LMS.l[1] * lg + LRGB_TO_LMS.l[2] * lb,
  );
  const m = cbrt(
    LRGB_TO_LMS.m[0] * lr + LRGB_TO_LMS.m[1] * lg + LRGB_TO_LMS.m[2] * lb,
  );
  const s = cbrt(
    LRGB_TO_LMS.s[0] * lr + LRGB_TO_LMS.s[1] * lg + LRGB_TO_LMS.s[2] * lb,
  );
  const lab = {
    l: LSM_TO_LAB.l[0] * l + LSM_TO_LAB.l[1] * m - LSM_TO_LAB.l[2] * s,
    a: LSM_TO_LAB.a[0] * l - LSM_TO_LAB.a[1] * m + LSM_TO_LAB.a[2] * s,
    b: LSM_TO_LAB.b[0] * l + LSM_TO_LAB.b[1] * m - LSM_TO_LAB.b[2] * s,
  };
  return restrictValues(lab, precision);
}
function hex2oklab(input, precision) {
  invariant(isHex(input), MESSAGES.inputHex);
  return rgb2oklab(hex2rgb(input), precision);
}
var { atan2, sqrt } = Math;
function oklab2oklch(input, precision) {
  const { l, a, b } = restrictValues(parseInput(input, "oklab"));
  const c = sqrt(a ** 2 + b ** 2);
  let h = (atan2(b, a) * RAD2DEG + 360) % 360;
  if (round(c * 1e4) === 0) {
    h = 0;
  }
  return restrictValues({ l, c, h }, precision);
}
function rgb2oklch(input, precision) {
  const value = parseInput(input, "rgb");
  return oklab2oklch(rgb2oklab(value, precision), precision);
}
function hex2oklch(input, precision) {
  invariant(isHex(input), MESSAGES.inputHex);
  return rgb2oklch(hex2rgb(input), precision);
}
function hue2rgb(point, chroma2, h) {
  invariant(
    isNumber(point) && isNumber(chroma2) && isNumber(h),
    "point, chroma and h are required",
  );
  let hue = h;
  if (hue < 0) {
    hue += 1;
  }
  if (hue > 1) {
    hue -= 1;
  }
  if (hue < 1 / 6) {
    return round(point + (chroma2 - point) * 6 * hue, 4);
  }
  if (hue < 1 / 2) {
    return round(chroma2, 4);
  }
  if (hue < 2 / 3) {
    return round(point + (chroma2 - point) * (2 / 3 - hue) * 6, 4);
  }
  return round(point, 4);
}
function hsl2rgb(input) {
  const value = parseInput(input, "hsl");
  const h = round(value.h) / 360;
  const s = round(value.s) / 100;
  const l = round(value.l) / 100;
  let r;
  let g;
  let b;
  let point;
  let chroma2;
  if (s === 0) {
    r = l;
    g = l;
    b = l;
  } else {
    chroma2 = l < 0.5 ? l * (1 + s) : l + s - l * s;
    point = 2 * l - chroma2;
    r = hue2rgb(point, chroma2, h + 1 / 3);
    g = hue2rgb(point, chroma2, h);
    b = hue2rgb(point, chroma2, h - 1 / 3);
  }
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
  };
}
function rgb2hex(input) {
  const rgb = parseInput(input, "rgb");
  return `#${Object.values(rgb)
    .map((d) => `0${Math.floor(d).toString(16)}`.slice(-2))
    .join("")}`;
}
function hsl2hex(input) {
  const value = parseInput(input, "hsl");
  return rgb2hex(hsl2rgb(value));
}
function hsl2oklab(input, precision) {
  const value = parseInput(input, "hsl");
  return rgb2oklab(hsl2rgb(value), precision);
}
function hsl2oklch(input, precision) {
  const value = parseInput(input, "hsl");
  return rgb2oklch(hsl2rgb(value), precision);
}
var { abs } = Math;
function lrgb2rgb(input) {
  const absoluteNumber = abs(input);
  const sign2 = input < 0 ? -1 : 1;
  if (absoluteNumber > 0.0031308) {
    return sign2 * (absoluteNumber ** (1 / 2.4) * 1.055 - 0.055);
  }
  return input * 12.92;
}
function oklab2rgb(input, precision = 0) {
  const { l: L, a: A, b: B } = parseInput(input, "oklab");
  const l = (L + LAB_TO_LMS.l[0] * A + LAB_TO_LMS.l[1] * B) ** 3;
  const m = (L + LAB_TO_LMS.m[0] * A + LAB_TO_LMS.m[1] * B) ** 3;
  const s = (L + LAB_TO_LMS.s[0] * A + LAB_TO_LMS.s[1] * B) ** 3;
  const r =
    255 *
    lrgb2rgb(LSM_TO_RGB.r[0] * l + LSM_TO_RGB.r[1] * m + LSM_TO_RGB.r[2] * s);
  const g =
    255 *
    lrgb2rgb(LSM_TO_RGB.g[0] * l + LSM_TO_RGB.g[1] * m + LSM_TO_RGB.g[2] * s);
  const b =
    255 *
    lrgb2rgb(LSM_TO_RGB.b[0] * l + LSM_TO_RGB.b[1] * m + LSM_TO_RGB.b[2] * s);
  return {
    r: clamp(round(r, precision), 0, 255),
    g: clamp(round(g, precision), 0, 255),
    b: clamp(round(b, precision), 0, 255),
  };
}
function oklab2hex(input) {
  const value = parseInput(input, "oklab");
  return rgb2hex(oklab2rgb(value));
}
function oklab2hsl(input) {
  const value = parseInput(input, "oklab");
  return rgb2hsl(oklab2rgb(value));
}
var { sin, cos } = Math;
function oklch2oklab(input, precision) {
  let { l, c, h } = parseInput(input, "oklch");
  if (Number.isNaN(h) || h < 0) {
    h = 0;
  }
  return restrictValues(
    { l, a: c * cos(h * DEG2RAD), b: c * sin(h * DEG2RAD) },
    precision,
  );
}
function oklch2rgb(input, precision = 0) {
  const value = parseInput(input, "oklch");
  return oklab2rgb(oklch2oklab(value), precision);
}
function oklch2hex(input) {
  const value = parseInput(input, "oklch");
  return rgb2hex(oklch2rgb(value));
}
function oklch2hsl(input) {
  const value = parseInput(input, "oklch");
  return rgb2hsl(oklch2rgb(value));
}

// ../funlib/src/utils/misc.ts
function clamp2(value, left, right) {
  return Math.max(left, Math.min(right, value));
}
function lerp(left, right, t) {
  return left * (1 - t) + right * t;
}
function unlerp(left, right, value) {
  if (left === right) return 0.5;
  return (value - left) / (right - left);
}
function clamplerp(value, inMin, inMax, outMin, outMax) {
  return lerp(outMin, outMax, clamp2(unlerp(inMin, inMax, value), 0, 1));
}
function listToSum(list) {
  return list.reduce((a, b) => a + b, 0);
}
function speedBetween(a, b) {
  if (!a || !b) return 0;
  if (a.at === b.at) return 0;
  return ((b.pos - a.pos) / (b.at - a.at)) * 1000;
}
function compareWithOrder(a, b, order) {
  const N = order.length;
  let aIndex = order.indexOf(a);
  let bIndex = order.indexOf(b);
  aIndex = aIndex > -1 ? aIndex : a ? N : a === "" ? N + 1 : N + 2;
  bIndex = bIndex > -1 ? bIndex : b ? N : b === "" ? N + 1 : N + 2;
  if (aIndex !== bIndex) return aIndex - bIndex;
  if (aIndex === N) {
    return a === b ? 0 : a < b ? -1 : 1;
  }
  return 0;
}
function makeNonEnumerable(target, key, value) {
  return Object.defineProperty(target, key, {
    value: value ?? target[key],
    writable: true,
    configurable: true,
    enumerable: false,
  });
}
function clone(obj, ...args) {
  return new obj.constructor(obj, ...args);
}
function mapObject(obj, fn) {
  return Object.fromEntries(
    Object.entries(obj).map(([key, value]) => [key, fn(value, key)]),
  );
}
function isEmpty(o) {
  if (!o) return true;
  if (Array.isArray(o)) return o.length === 0;
  return Object.keys(o).length === 0;
}

// ../funlib/src/utils/converter.ts
function timeSpanToMs(timeSpan) {
  if (typeof timeSpan !== "string") {
    throw new TypeError("timeSpanToMs: timeSpan must be a string");
  }
  const sign2 = timeSpan.startsWith("-") ? -1 : 1;
  if (sign2 < 0) timeSpan = timeSpan.slice(1);
  const split = timeSpan.split(":").map((e) => Number.parseFloat(e));
  while (split.length < 3) split.unshift(0);
  const [hours, minutes, seconds] = split;
  return Math.round(sign2 * (hours * 60 * 60 + minutes * 60 + seconds) * 1000);
}
function msToTimeSpan(ms) {
  const sign2 = ms < 0 ? -1 : 1;
  ms *= sign2;
  const seconds = Math.floor(ms / 1000) % 60;
  const minutes = Math.floor(ms / 1000 / 60) % 60;
  const hours = Math.floor(ms / 1000 / 60 / 60);
  ms = ms % 1000;
  return `${sign2 < 0 ? "-" : ""}${hours.toFixed(0).padStart(2, "0")}:${minutes.toFixed(0).padStart(2, "0")}:${seconds.toFixed(0).padStart(2, "0")}.${ms.toFixed(0).padStart(3, "0")}`;
}
function secondsToDuration(seconds) {
  seconds = Math.round(seconds);
  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60)
      .toFixed(0)
      .padStart(2, "0")}`;
  }
  return `${Math.floor(seconds / 60 / 60)}:${Math.floor((seconds / 60) % 60)
    .toFixed(0)
    .padStart(2, "0")}:${Math.floor(seconds % 60)
    .toFixed(0)
    .padStart(2, "0")}`;
}
function orderTrimJson(that, overrides) {
  const shape = that.constructor?.jsonShape;
  if (!shape || typeof shape !== "object") {
    throw new Error("orderTrimJson: missing static jsonShape on constructor");
  }
  const copy = { ...shape, ...that, ...overrides };
  for (const [k, v] of Object.entries(shape)) {
    if (v === undefined || !(k in copy)) continue;
    const copyValue = copy[k];
    if (copyValue === v) delete copy[k];
    if (
      Array.isArray(v) &&
      Array.isArray(copyValue) &&
      copyValue.length === 0 &&
      v.length === 0
    ) {
      delete copy[k];
    } else if (
      typeof v === "object" &&
      v !== null &&
      Object.keys(v).length === 0 &&
      typeof copyValue === "object" &&
      copyValue !== null &&
      Object.keys(copyValue).length === 0
    ) {
      delete copy[k];
    }
  }
  return copy;
}
function fromEntries(a) {
  return Object.fromEntries(a);
}
var axisPairs = [
  ["L0", "stroke"],
  ["L1", "surge"],
  ["L2", "sway"],
  ["R0", "twist"],
  ["R1", "roll"],
  ["R2", "pitch"],
  ["A1", "suck"],
];
var axisToNameMap = fromEntries(axisPairs);
var channelNameToAxisMap = fromEntries(axisPairs.map(([a, b]) => [b, a]));
var axisIds = axisPairs.map((e) => e[0]);
var channelNames = axisPairs.map((e) => e[1]);
var axisLikes = axisPairs.flat();
function channelNameToAxis(name, fallback) {
  if (name && name in channelNameToAxisMap) return channelNameToAxisMap[name];
  if (fallback !== undefined) return fallback;
  throw new Error(`axisNameToAxis: ${name} is not supported`);
}
function axisToChannelName(axis) {
  if (axis && axis in axisToNameMap) return axisToNameMap[axis];
  throw new Error(`axisToName: ${axis} is not supported`);
}
function orderByChannel(a, b) {
  return compareWithOrder(a.channel, b.channel, channelNames);
}
function formatJson(
  json,
  { lineLength = 100, maxPrecision = 0, compress = true } = {},
) {
  function removeNewlines(s) {
    return s.replaceAll(/ *\n\s*/g, " ");
  }
  const _inArrayRegexNested = /(?<=\[)((?:[^[\]]|\[[^[\]]*\])*)(?=\])/g;
  const inArrayRegex = /(?<=\[)([^[\]]*)(?=\])/g;
  json = json.replaceAll(
    /\{\s*"(at|time|startTime)":[^{}]+\}/g,
    removeNewlines,
  );
  json = json.replaceAll(inArrayRegex, (s) => {
    s = s.replaceAll(/(?<="(at|pos)":\s*)(-?\d+\.?\d*)/g, (num) =>
      Number(num).toFixed(maxPrecision).replace(/\.0+$/, ""),
    );
    const atValues = s.match(/(?<="at":\s*)(-?\d+\.?\d*)/g) ?? [];
    if (atValues.length === 0) return s;
    const maxAtLength = Math.max(0, ...atValues.map((e) => e.length));
    s = s.replaceAll(/(?<="at":\s*)(-?\d+\.?\d*)/g, (s2) =>
      s2.padStart(maxAtLength, " "),
    );
    const posValues = s.match(/(?<="pos":\s*)(-?\d+\.?\d*)/g) ?? [];
    const posDot = Math.max(
      0,
      ...posValues
        .map((e) => e.split(".")[1])
        .filter((e) => e)
        .map((e) => e.length + 1),
    );
    s = s.replaceAll(/(?<="pos":\s*)(-?\d+\.?\d*)/g, (s2) => {
      if (!s2.includes(".")) return s2.padStart(3) + " ".repeat(posDot);
      const [a, b] = s2.split(".");
      return `${a.padStart(3)}.${b.padEnd(posDot - 1, " ")}`;
    });
    const actionLength =
      '{ "at": , "pos": 100 },'.length + maxAtLength + posDot;
    let actionsPerLine1 = 10;
    while (6 + (actionLength + 1) * actionsPerLine1 - 1 > lineLength)
      actionsPerLine1--;
    let i = 0;
    s = s.replaceAll(/\n(?!\s*$)\s*/g, (s2) =>
      i++ % actionsPerLine1 === 0 ? s2 : " ",
    );
    if (compress) {
      const [, start, , end] = s.match(
        /^(\s*(?=$|\S))([\s\S]+)((?<=^|\S)\s*)$/,
      ) ?? ["", "", "", ""];
      s = start + JSON.stringify(JSON.parse(`[${s}]`)).slice(1, -1) + end;
    }
    return s;
  });
  return json;
}
var speedToOklchParams = {
  l: { left: 500, right: 600, from: 0.8, to: 0.4 },
  c: { left: 800, right: 900, from: 0.4, to: 0.1 },
  h: { speed: -2.4, offset: 210 },
  a: { left: 0, right: 100, from: 0, to: 1 },
};
function speedToOklch(speed, useAlpha = false) {
  function roll(value, cap) {
    return ((value % cap) + cap) % cap;
  }
  const l = clamplerp(
    speed,
    speedToOklchParams.l.left,
    speedToOklchParams.l.right,
    speedToOklchParams.l.from,
    speedToOklchParams.l.to,
  );
  const c = clamplerp(
    speed,
    speedToOklchParams.c.left,
    speedToOklchParams.c.right,
    speedToOklchParams.c.from,
    speedToOklchParams.c.to,
  );
  const h = roll(
    speedToOklchParams.h.offset + speed / speedToOklchParams.h.speed,
    360,
  );
  const a = useAlpha
    ? clamplerp(
        speed,
        speedToOklchParams.a.left,
        speedToOklchParams.a.right,
        speedToOklchParams.a.from,
        speedToOklchParams.a.to,
      )
    : 1;
  return [l, c, h, a];
}
function speedToHex(speed) {
  const [l, c, h] = speedToOklch(speed);
  return oklch2hex({ l, c, h });
}
var hexCache = new Map();
function speedToHexCached(speed) {
  if (hexCache.has(speed)) return hexCache.get(speed);
  const hex = speedToHex(Math.abs(speed));
  hexCache.set(speed, hex);
  return hex;
}

// ../funlib/src/index.ts
class FunAction {
  at = 0;
  pos = 0;
  constructor(action) {
    Object.assign(this, action);
  }
  static jsonShape = { at: undefined, pos: undefined };
  toJSON() {
    return orderTrimJson(this, {
      at: +this.at.toFixed(1),
      pos: +this.pos.toFixed(1),
    });
  }
  clone() {
    return clone(this);
  }
}

class FunChapter {
  name = "";
  startTime = "00:00:00.000";
  endTime = "00:00:00.000";
  constructor(chapter) {
    Object.assign(this, chapter);
  }
  get startAt() {
    return timeSpanToMs(this.startTime);
  }
  set startAt(v) {
    this.startTime = msToTimeSpan(v);
  }
  get endAt() {
    return timeSpanToMs(this.endTime);
  }
  set endAt(v) {
    this.endTime = msToTimeSpan(v);
  }
  static jsonShape = { startTime: undefined, endTime: undefined, name: "" };
  toJSON() {
    return orderTrimJson(this);
  }
  clone() {
    return clone(this);
  }
}

class FunBookmark {
  name = "";
  time = "00:00:00.000";
  constructor(bookmark) {
    this.name = bookmark?.name ?? "";
    this.time = bookmark?.time ?? "00:00:00.000";
  }
  get startAt() {
    return timeSpanToMs(this.time);
  }
  set startAt(v) {
    this.time = msToTimeSpan(v);
  }
  static jsonShape = { time: undefined, name: "" };
  toJSON() {
    return orderTrimJson(this);
  }
}

class FunMetadata {
  static Bookmark = FunBookmark;
  static Chapter = FunChapter;
  duration = 0;
  chapters = [];
  bookmarks = [];
  constructor(metadata, parent) {
    Object.assign(this, metadata);
    const base = this.constructor;
    if (metadata?.bookmarks)
      this.bookmarks = metadata.bookmarks.map((e) => new base.Bookmark(e));
    if (metadata?.chapters)
      this.chapters = metadata.chapters.map((e) => new base.Chapter(e));
    if (metadata?.duration) this.duration = metadata.duration;
    if (this.duration > 3600) {
      const actionsDuration = parent?.actionsDuraction;
      if (actionsDuration && actionsDuration < 500 * this.duration) {
        this.duration /= 1000;
      }
    }
  }
  static jsonShape = {
    title: "",
    creator: "",
    description: "",
    duration: undefined,
    durationTime: undefined,
    chapters: [],
    bookmarks: [],
    license: "",
    notes: "",
    performers: [],
    topic_url: "",
    script_url: "",
    tags: [],
    type: "basic",
    video_url: "",
  };
  toJSON() {
    return orderTrimJson(this, {
      duration: +this.duration.toFixed(3),
      durationTime: msToTimeSpan(this.duration * 1000),
    });
  }
  clone() {
    const clonedData = JSON.parse(JSON.stringify(this.toJSON()));
    return clone(this, clonedData);
  }
}

class FunscriptFile {
  channel = "";
  title = "";
  dir = "";
  mergedFiles;
  constructor(filePath) {
    if (filePath instanceof FunscriptFile) filePath = filePath.filePath;
    let parts = filePath.split(".");
    if (parts.at(-1) === "funscript") parts.pop();
    const channel = parts.at(-1);
    if (axisLikes.includes(channel)) {
      this.channel = parts.pop();
    }
    filePath = parts.join(".");
    parts = filePath.split(/[\\/]/);
    this.title = parts.pop();
    this.dir = filePath.slice(0, -this.title.length);
  }
  get filePath() {
    return `${this.dir}${this.title}${this.channel ? `.${this.channel}` : ""}.funscript`;
  }
  clone() {
    return clone(this, this.filePath);
  }
}

class Funscript {
  static Action = FunAction;
  static Chapter = FunChapter;
  static Bookmark = FunBookmark;
  static Metadata = FunMetadata;
  static File = FunscriptFile;
  static Channel = null;
  static mergeMultiAxis(scripts, options) {
    const missingStroke =
      options?.missingStroke ??
      (options?.allowMissingActions ? "empty-base" : "error");
    const combineSingleSecondaryChannel =
      options?.combineSingleSecondaryChannel ?? false;
    const multiScriptChannels = scripts.filter((e) => e.listChannels.length);
    const singleScriptChannels = scripts.filter((e) => !e.listChannels.length);
    const groups = Object.groupBy(singleScriptChannels, (e) =>
      e.file ? e.file.dir + e.file.title : "[unnamed]",
    );
    const mergedSingleScriptChannels = Object.entries(groups).flatMap(
      ([title, scripts2]) => {
        if (!scripts2) return [];
        const allScripts = scripts2.sort(orderByChannel);
        const usedChannels = [...new Set(allScripts.map((e) => e.channel))];
        if (usedChannels.length !== allScripts.length) {
          throw new Error(
            `Funscript.mergeMultiAxis: some of the ${JSON.stringify(title)} channels ${JSON.stringify(allScripts.map((e) => e.channel))} are duplicate`,
          );
        }
        if (allScripts.length === 1) {
          if (!allScripts[0].channel) return allScripts;
          if (!combineSingleSecondaryChannel) return allScripts;
          return [
            new Funscript(
              {
                ...allScripts[0],
                actions: [],
                channels: { [allScripts[0].channel]: allScripts[0] },
                channel: undefined,
              },
              { isMerging: true },
            ),
          ];
        }
        const mainScript = allScripts.find((e) => !e.channel);
        const secondaryScripts = allScripts.filter((e) => e.channel);
        if (mainScript) {
          return [
            new Funscript(mainScript, {
              channels: secondaryScripts,
              isMerging: true,
            }),
          ];
        }
        if (missingStroke === "leave") {
          return allScripts;
        }
        if (missingStroke === "empty-base") {
          const firstSecondary = secondaryScripts[0];
          const baseFilePath = firstSecondary.file
            ? `${firstSecondary.file.dir}${firstSecondary.file.title}.funscript`
            : undefined;
          return [
            new Funscript(
              {
                ...firstSecondary.toJSON(),
                actions: [],
                channel: undefined,
              },
              {
                channels: secondaryScripts,
                isMerging: true,
                file: baseFilePath,
              },
            ),
          ];
        }
        const filePaths = JSON.stringify(
          allScripts.map(
            (e) => e.file?.filePath?.replaceAll("\\", "/") ?? "[unnamed]",
          ),
        );
        throw new Error(
          `Funscript.mergeMultiAxis: cannot merge scripts with no base script (file paths: ${filePaths})`,
        );
      },
    );
    return [...multiScriptChannels, ...mergedSingleScriptChannels];
  }
  channel;
  actions = [];
  channels = {};
  metadata;
  parent;
  file;
  constructor(funscript, extras) {
    Object.assign(this, funscript);
    const base = this.constructor;
    this.metadata = new base.Metadata();
    if (extras?.file) this.file = new base.File(extras.file);
    else if (funscript instanceof Funscript)
      this.file = funscript.file?.clone();
    this.channel = extras?.channel ?? funscript?.channel ?? this.file?.channel;
    if (funscript?.actions) {
      this.actions = funscript.actions.map((e) => new base.Action(e));
    }
    if (funscript?.metadata !== undefined)
      this.metadata = new base.Metadata(funscript.metadata, this);
    else if (funscript instanceof Funscript)
      this.file = funscript.file?.clone();
    if (extras?.channels && !isEmpty(funscript?.channels ?? funscript?.axes)) {
      throw new Error(
        "FunFunscript: channels are defined on both script and extras",
      );
    }
    const channelsOrAxes =
      extras?.channels ?? funscript?.channels ?? funscript?.axes;
    const channels = Array.isArray(channelsOrAxes)
      ? Object.fromEntries(
          channelsOrAxes.map((e) => [
            "channel" in e
              ? e.channel
              : "id" in e
                ? axisToChannelName(e.id)
                : "stroke",
            e,
          ]),
        )
      : channelsOrAxes;
    this.channels = mapObject(channels ?? {}, (e, channel) => {
      return new base.Channel(e, { parent: this, channel });
    });
    if (extras?.isMerging) {
      const baseFile =
        this.file ??
        this.listChannels.map((e) => e.file).find((e) => e !== undefined);
      const newFile = new base.File(baseFile ?? "[unnamed]");
      newFile.mergedFiles = [
        this.file,
        ...this.listChannels.map((e) => e.file),
      ].filter((e) => e !== undefined);
      if (newFile.mergedFiles.length) this.file = newFile;
    }
    if (extras?.parent) this.parent = extras.parent;
    makeNonEnumerable(this, "parent");
    makeNonEnumerable(this, "file");
  }
  get duration() {
    if (this.metadata.duration) return this.metadata.duration;
    return (
      Math.max(
        this.actions.at(-1)?.at ?? 0,
        ...this.listChannels.map((e) => e.actions.at(-1)?.at ?? 0),
      ) / 1000
    );
  }
  get actionsDuraction() {
    return (
      Math.max(
        this.actions.at(-1)?.at ?? 0,
        ...this.listChannels.map((e) => e.actions.at(-1)?.at ?? 0),
      ) / 1000
    );
  }
  get actualDuration() {
    if (!this.metadata.duration) return this.actionsDuraction;
    const actionsDuraction = this.actionsDuraction;
    const metadataDuration = this.metadata.duration;
    if (actionsDuraction > metadataDuration) return actionsDuraction;
    if (actionsDuraction * 3 < metadataDuration) return actionsDuraction;
    return metadataDuration;
  }
  get listChannels() {
    return Object.values(this.channels);
  }
  get allChannels() {
    return [this, ...this.listChannels];
  }
  normalize() {
    this.listChannels.forEach((e) => e.normalize());
    this.actions.forEach((e) => {
      e.at = Math.round(e.at) || 0;
      e.pos = clamp2(Math.round(e.pos) || 0, 0, 100);
    });
    this.actions.sort((a, b) => a.at - b.at);
    this.actions = this.actions.filter((e, i, a) => {
      if (!i) return true;
      return a[i - 1].at < e.at;
    });
    const negativeActions = this.actions.filter((e) => e.at < 0);
    if (negativeActions.length) {
      this.actions = this.actions.filter((e) => e.at >= 0);
      if (this.actions[0]?.at > 0) {
        const lastNegative = negativeActions.at(-1);
        lastNegative.at = 0;
        this.actions.unshift(lastNegative);
      }
    }
    const duration = Math.ceil(this.actualDuration);
    this.metadata.duration = duration;
    this.listChannels.forEach((e) => (e.metadata.duration = duration));
    return this;
  }
  static jsonShape = {
    id: undefined,
    channel: undefined,
    metadata: {},
    actions: undefined,
    axes: undefined,
    channels: {},
    inverted: false,
    range: 100,
    version: "1.0",
  };
  toJSON(options) {
    const v = options?.version ?? (this.channels ? "2.0" : "1.0");
    if (v === "1.0-list") {
      return [this, ...this.listChannels].map((e) =>
        e.toJSON({ version: "1.0" }),
      );
    }
    const ops = { ...options, root: false };
    return orderTrimJson(this, {
      version: v,
      id:
        v === "1.1" && this.parent
          ? channelNameToAxis(this.channel, this.channel)
          : undefined,
      axes:
        v === "1.1"
          ? Object.values(this.channels).map((axis) => axis.toJSON(ops))
          : undefined,
      channel: v === "1.0" ? this.channel || undefined : undefined,
      channels:
        v === "2.0"
          ? mapObject(this.channels, (e) => e.toJSON(ops))
          : undefined,
      metadata: {
        ...this.metadata.toJSON(),
        duration: +this.duration.toFixed(3),
        durationTime: msToTimeSpan(this.duration * 1000),
      },
    });
  }
  toJsonText(options) {
    const json = this.toJSON(options);
    return formatJson(JSON.stringify(json, null, 2), options ?? {});
  }
  toString() {
    return this.toJsonText();
  }
  clone() {
    const cloned = clone(this);
    cloned.file = this.file?.clone();
    return cloned;
  }
}

class FunChannel extends Funscript {
  constructor(funscript, extras) {
    super(funscript, extras);
    if (!this.channel) throw new Error("ScriptChannel: channel is not defined");
    if (!this.parent) throw new Error("ScriptChannel: parent is not defined");
  }
  clone() {
    return this.parent.clone().channels[this.channel];
  }
  toJSON(options) {
    const json = super.toJSON(options);
    if (options?.version === "1.0-list") return json;
    if (options?.root === false) {
      const parentMetadata = JSON.stringify(this.parent.metadata);
      if (
        Object.keys(json.metadata).every(
          (e) =>
            ["duration", "durationTime"].includes(e) ||
            JSON.stringify(json.metadata[e]) ===
              JSON.stringify(parentMetadata[e]),
        )
      ) {
        delete json.metadata;
      }
      delete json.axes;
      delete json.channels;
      delete json.version;
      if (options?.version !== "1.0") delete json.channel;
    }
    return json;
  }
}
Funscript.Channel = FunChannel;

// ../funlib/src/utils/manipulations.ts
function isPeak(actions, index) {
  const action = actions[index];
  const prevAction = actions[index - 1];
  const nextAction = actions[index + 1];
  if (!prevAction && !nextAction) return 1;
  if (!prevAction) {
    const speedFrom2 = speedBetween(action, nextAction);
    return speedFrom2 < 0 ? 1 : 1;
  }
  if (!nextAction) {
    const speedTo2 = speedBetween(prevAction, action);
    return speedTo2 > 0 ? -1 : -1;
  }
  const speedTo = speedBetween(prevAction, action);
  const speedFrom = speedBetween(action, nextAction);
  if (Math.sign(speedTo) === Math.sign(speedFrom)) return 0;
  if (speedTo > speedFrom) return 1;
  if (speedTo < speedFrom) return -1;
  return 0;
}
function actionsToLines(actions) {
  return actions
    .map((e, i, a) => {
      const p = a[i - 1];
      if (!p) return null;
      const speed = speedBetween(p, e);
      return Object.assign([p, e, Math.abs(speed)], {
        speed,
        absSpeed: Math.abs(speed),
        speedSign: Math.sign(speed),
        dat: e.at - p.at,
        atStart: p.at,
        atEnd: e.at,
      });
    })
    .slice(1)
    .filter((e) => e[0].at < e[1].at);
}
function actionsToZigzag(actions) {
  return actions.filter((_, i) => isPeak(actions, i)).map((e) => e.clone());
}
function mergeLinesSpeed(lines, mergeLimit) {
  if (!mergeLimit) return lines;
  let j = 0;
  for (let i = 0; i < lines.length - 1; i = j + 1) {
    for (j = i; j < lines.length - 1; j++) {
      if (lines[i].speedSign !== lines[j + 1].speedSign) break;
    }
    const f = lines.slice(i, j + 1);
    if (i === j) continue;
    if (listToSum(f.map((e) => e.dat)) > mergeLimit) continue;
    const avgSpeed =
      listToSum(f.map((e) => e.absSpeed * e.dat)) /
      listToSum(f.map((e) => e.dat));
    f.map((e) => (e[2] = avgSpeed));
  }
  return lines;
}
function actionsAverageSpeed(actions) {
  const zigzag = actionsToZigzag(actions);
  const fast = zigzag.filter((e, i, arr) => {
    const prev = arr[i - 1];
    return prev && Math.abs(speedBetween(prev, e)) > 30;
  });
  return (
    listToSum(
      fast.map((e, i, arr) => {
        const prev = arr[i - 1];
        const next = arr[i + 1];
        const speedTo = prev ? Math.abs(speedBetween(prev, e)) : 0;
        const datNext = next ? next.at - e.at : 0;
        return speedTo * datNext;
      }),
    ) /
    (listToSum(
      fast.map((e, i, arr) => {
        const next = arr[i + 1];
        return next ? next.at - e.at : 0;
      }),
    ) || 1)
  );
}
function actionsRequiredMaxSpeed(actions) {
  if (actions.length < 2) return 0;
  const requiredSpeeds = [];
  let nextPeakIndex = 0;
  for (let i = 0; i < actions.length; i++) {
    const a = actions[i];
    if (nextPeakIndex === i) {
      nextPeakIndex = actions.findIndex(
        (action, idx) => idx > i && isPeak(actions, idx) !== 0,
      );
      if (nextPeakIndex === -1) break;
    }
    const nextPeak = actions[nextPeakIndex];
    if (!nextPeak) break;
    requiredSpeeds.push([
      Math.abs(speedBetween(a, nextPeak)),
      nextPeak.at - a.at,
    ]);
  }
  const sorted = requiredSpeeds.sort((a, b) => a[0] - b[0]).reverse();
  return sorted.find((e) => e[1] >= 50)?.[0] ?? 0;
}
function toStats(actions, options) {
  const MaxSpeed = actionsRequiredMaxSpeed(actions);
  const AvgSpeed = actionsAverageSpeed(actions);
  return {
    Duration: secondsToDuration(options.durationSeconds),
    Actions: actions.filter((_, i) => isPeak(actions, i) !== 0).length,
    MaxSpeed: Math.round(MaxSpeed),
    AvgSpeed: Math.round(AvgSpeed),
  };
}

// ../funlib/src/rendering/svg.ts
var CHAPTER_COLORS = Array.from({ length: 15 })
  .fill(0)
  .map((_, i, a) => (i * 720) / a.length + 30)
  .map((h) => oklch2hex({ l: 0.9, c: 0.25, h: h % 360 }));
function chapterIndexToColor(index) {
  return CHAPTER_COLORS[index % CHAPTER_COLORS.length];
}
var SPACING_BETWEEN_AXES = 0;
var SPACING_BETWEEN_FUNSCRIPTS = 4;
var SVG_PADDING = 0;
var HANDY_ICON = "☞";
var svgDefaultOptions = {
  title: null,
  icon: null,
  lineWidth: 0.5,
  font: "Arial, sans-serif",
  iconFont: "Consolas, monospace",
  halo: true,
  solidTitleBackground: false,
  graphOpacity: 0.2,
  titleOpacity: 0.7,
  mergeLimit: 500,
  normalize: true,
  titleEllipsis: true,
  titleSeparateLine: "auto",
  width: 690,
  height: 52,
  titleHeight: 20,
  titleSpacing: 0,
  iconWidth: 46,
  iconSpacing: 0,
  durationMs: 0,
  showChapters: true,
  chapterHeight: 10,
  chapterLayers: true,
};
var isBrowser = typeof document !== "undefined";
function textToSvgLength(text, font) {
  if (!isBrowser) return 0;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  context.font = font;
  const width = context.measureText(text).width;
  return width;
}
function textToSvgText(text) {
  if (!text) return text;
  const entityMap = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
    "/": "&#x2F;",
  };
  return text.replace(/[&<>"'/]/g, (char) => entityMap[char] || char);
}
function truncateTextWithEllipsis(text, maxWidth, font) {
  if (!text) return text;
  if (textToSvgLength(text, font) <= maxWidth) return text;
  while (text && textToSvgLength(text + "…", font) > maxWidth) {
    text = text.slice(0, -1);
  }
  return text + "…";
}
function toSvgLines(script, ops, ctx) {
  const { lineWidth, mergeLimit, durationMs } = ops;
  const { width, height } = ctx;
  const round2 = (x) => +x.toFixed(2);
  function lineToStroke(a, b) {
    const at = (a2) =>
      round2((a2.at / durationMs) * (width - 2 * lineWidth) + lineWidth);
    const pos = (a2) =>
      round2(((100 - a2.pos) * (height - 2 * lineWidth)) / 100 + lineWidth);
    return `M ${at(a)} ${pos(a)} L ${at(b)} ${pos(b)}`;
  }
  const lines = actionsToLines(script.actions);
  mergeLinesSpeed(lines, mergeLimit);
  lines.sort((a, b) => a[2] - b[2]);
  return lines.map(
    ([a, b, speed]) =>
      `<path d="${lineToStroke(a, b)}" stroke="${speedToHexCached(speed)}"></path>`,
  );
}
function toSvgBackgroundGradient(script, { durationMs }, linearGradientId) {
  const round2 = (x) => +x.toFixed(2);
  const lines = actionsToLines(actionsToZigzag(script.actions)).flatMap((e) => {
    const [a, b, s] = e;
    const len = b.at - a.at;
    if (len <= 0) return [];
    if (len < 2000) return [e];
    const N = ~~((len - 500) / 1000);
    const ra = Array.from({ length: N }, (_, i) => {
      return [
        new FunAction({
          at: lerp(a.at, b.at, i / N),
          pos: lerp(a.pos, b.pos, i / N),
        }),
        new FunAction({
          at: lerp(a.at, b.at, (i + 1) / N),
          pos: lerp(a.pos, b.pos, (i + 1) / N),
        }),
        s,
      ];
    });
    return ra;
  });
  for (let i = 0; i < lines.length - 1; i++) {
    const [a, b, ab] = lines[i],
      [c, d, cd] = lines[i + 1];
    if (d.at - a.at < 1000) {
      const speed =
        (ab * (b.at - a.at) + cd * (d.at - c.at)) /
        (b.at - a.at + (d.at - c.at));
      lines.splice(i, 2, [a, d, speed]);
      i--;
    }
  }
  let stops = lines
    .filter((e, i, a) => {
      const p = a[i - 1],
        n = a[i + 1];
      if (!p || !n) return true;
      if (p[2] === e[2] && e[2] === n[2]) return false;
      return true;
    })
    .map(([a, b, speed]) => {
      const at = (a.at + b.at) / 2;
      return { at, speed };
    });
  if (lines.length) {
    const first = lines[0],
      last = lines.at(-1);
    stops.unshift({ at: first[0].at, speed: first[2] });
    if (first[0].at > 100) {
      stops.unshift({ at: first[0].at - 100, speed: 0 });
    }
    stops.push({ at: last[1].at, speed: last[2] });
    if (last[1].at < durationMs - 100) {
      stops.push({ at: last[1].at + 100, speed: 0 });
    }
  }
  stops = stops.filter((e, i, a) => {
    const p = a[i - 1],
      n = a[i + 1];
    if (!p || !n) return true;
    if (p.speed === e.speed && e.speed === n.speed) return false;
    return true;
  });
  return `
      <linearGradient id="${linearGradientId}">
        ${stops.map(
          (s) =>
            `<stop offset="${round2(Math.max(0, Math.min(1, s.at / durationMs)))}" stop-color="${speedToHexCached(s.speed)}"${s.speed >= 100 ? "" : ` stop-opacity="${round2(s.speed / 100)}"`}></stop>`,
        ).join(`
          `)}
      </linearGradient>`;
}
function getChapterBarHeight(script, ops) {
  const { chapterHeight, chapterLayers, showChapters } = ops;
  const chapters = script.metadata.chapters;
  if (!showChapters || !chapters.length) {
    return 0;
  }
  const layeredChapters = chapterLayers
    ? layerChapters(chapters)
    : chapters.map((chapter) => ({ layer: 0, chapter }));
  const maxLayer = Math.max(0, ...layeredChapters.map((c) => c.layer));
  return (maxLayer + 1) * chapterHeight;
}
function toSvgElement(scripts, ops) {
  scripts = Array.isArray(scripts) ? scripts : [scripts];
  const fullOps = { ...svgDefaultOptions, ...ops };
  fullOps.width -= SVG_PADDING * 2;
  const round2 = (x) => +x.toFixed(2);
  const pieces = [];
  let y = SVG_PADDING;
  for (let s of scripts) {
    if (fullOps.normalize) s = s.clone().normalize();
    const durationMs = fullOps.durationMs || s.actualDuration * 1000;
    const chapterBarHeight = getChapterBarHeight(s, fullOps);
    pieces.push(
      toSvgG(
        s,
        { ...fullOps, durationMs, title: fullOps.title },
        {
          transform: `translate(${SVG_PADDING}, ${y})`,
          onDoubleTitle: () => (y += fullOps.titleHeight),
          chapterBarHeight,
        },
      ),
    );
    y += fullOps.height + chapterBarHeight + SPACING_BETWEEN_AXES;
    for (const a of s.listChannels) {
      pieces.push(
        toSvgG(
          a,
          { ...fullOps, durationMs, title: fullOps.title ?? "" },
          {
            transform: `translate(${SVG_PADDING}, ${y})`,
            isSecondaryAxis: true,
            onDoubleTitle: () => (y += fullOps.titleHeight),
            chapterBarHeight: 0,
          },
        ),
      );
      y += fullOps.height + SPACING_BETWEEN_AXES;
    }
    y += SPACING_BETWEEN_FUNSCRIPTS - SPACING_BETWEEN_AXES;
  }
  y -= SPACING_BETWEEN_FUNSCRIPTS;
  y += SVG_PADDING;
  return `<svg class="funsvg" width="${round2(fullOps.width)}" height="${round2(y)}" xmlns="http://www.w3.org/2000/svg"
    font-size="${round2(fullOps.titleHeight * 0.8)}px" font-family="${fullOps.font}"
>
${pieces.join(`
`)}
</svg>`;
}
function toSvgG(script, ops, ctx) {
  const {
    title,
    icon,
    lineWidth: w,
    graphOpacity,
    titleOpacity,
    titleHeight,
    titleSpacing,
    height,
    iconFont,
    width,
    solidTitleBackground,
    titleEllipsis,
    titleSeparateLine,
    font,
    durationMs,
    iconWidth,
  } = ops;
  const { isSecondaryAxis, isForHandy, chapterBarHeight } = ctx;
  const iconSpacing = iconWidth === 0 ? 0 : ops.iconSpacing;
  let titleText = "";
  if (script.file?.filePath) {
    titleText = script.file.filePath;
  } else if (script.parent?.file) {
    titleText = "";
  }
  if (typeof title === "function") {
    titleText = title(script, titleText);
  } else if (typeof title === "string") {
    titleText = title;
  }
  let iconText =
    isForHandy && !isSecondaryAxis
      ? HANDY_ICON
      : script.channel
        ? channelNameToAxis(script.channel, script.channel)
        : "L0";
  if (typeof icon === "function") {
    iconText = icon(script, iconText);
  } else if (typeof icon === "string") {
    iconText = icon;
  }
  const stats = toStats(script.actions, { durationSeconds: durationMs / 1000 });
  if (isSecondaryAxis) delete stats.Duration;
  const statCount = Object.keys(stats).length;
  const round2 = (x) => +x.toFixed(2);
  const proportionalFontSize = round2(titleHeight * 0.8);
  const statLabelFontSize = round2(titleHeight * 0.4);
  const statValueFontSize = round2(titleHeight * 0.72);
  let useSeparateLine = false;
  const xx = {
    iconStart: 0,
    iconEnd: iconWidth,
    titleStart: iconWidth + iconSpacing,
    svgEnd: width,
    graphWidth: width - iconWidth - iconSpacing,
    statText: (i) => round2(width - (7 + i * 46) * (titleHeight / 20)),
    get iconText() {
      return round2(this.iconEnd / 2);
    },
    get titleText() {
      return round2(this.titleStart + titleHeight * 0.2);
    },
    get textWidth() {
      return this.statText(useSeparateLine ? 0 : statCount) - this.titleText;
    },
  };
  if (
    titleText &&
    titleSeparateLine !== false &&
    textToSvgLength(titleText, `${proportionalFontSize}px ${font}`) >
      xx.textWidth
  ) {
    useSeparateLine = true;
  }
  if (
    titleText &&
    titleEllipsis &&
    textToSvgLength(titleText, `${proportionalFontSize}px ${font}`) >
      xx.textWidth
  ) {
    titleText = truncateTextWithEllipsis(
      titleText,
      xx.textWidth,
      `${proportionalFontSize}px ${font}`,
    );
  }
  if (useSeparateLine) {
    ctx.onDoubleTitle();
  }
  const graphHeight = height - titleHeight - titleSpacing;
  const badActions = script.actions.filter((e) => !Number.isFinite(e.pos));
  if (badActions.length) {
    console.log("badActions", badActions);
    badActions.map((e) => (e.pos = 120));
    titleText += "::bad";
    iconText = "!!!";
  }
  const yy = {
    chapterTop: 0,
    get chapterBottom() {
      return chapterBarHeight;
    },
    get top() {
      return this.chapterBottom;
    },
    get titleExtra() {
      return useSeparateLine ? titleHeight : 0;
    },
    get titleBottom() {
      return round2(this.top + titleHeight + this.titleExtra);
    },
    get graphTop() {
      return round2(this.titleBottom + titleSpacing);
    },
    get svgBottom() {
      return round2(this.top + height + this.titleExtra);
    },
    get iconText() {
      return round2((this.top + this.svgBottom) / 2 + 4 + this.titleExtra / 2);
    },
    get titleText() {
      return round2(this.top + titleHeight * 0.75);
    },
    get statLabelText() {
      return round2(this.top + titleHeight * 0.35 + this.titleExtra);
    },
    get statValueText() {
      return round2(this.top + titleHeight * 0.92 + this.titleExtra);
    },
  };
  const bgGradientId = `funsvg-grad-${script.channel ?? ""}-${script.actions.length}-${script.actions[0]?.at || 0}`;
  const iconColor = speedToHexCached(stats.AvgSpeed);
  const iconOpacity = round2(
    titleOpacity * Math.max(0.5, Math.min(1, stats.AvgSpeed / 100)),
  );
  return [
    `<g transform="${ctx.transform}">`,
    '  <g class="funsvg-bgs">',
    `    <defs>${toSvgBackgroundGradient(script, { durationMs }, bgGradientId)}</defs>`,
    iconWidth > 0 &&
      `    <rect class="funsvg-bg-axis-drop" x="0" y="${yy.top}" width="${xx.iconEnd}" height="${yy.svgBottom - yy.top}" fill="#ccc" opacity="${round2(graphOpacity * 1.5)}"></rect>`,
    `    <rect class="funsvg-bg-title-drop" x="${xx.titleStart}" y="${yy.top}" width="${xx.graphWidth}" height="${yy.titleBottom - yy.top}" fill="#ccc" opacity="${round2(graphOpacity * 1.5)}"></rect>`,
    iconWidth > 0 &&
      `    <rect class="funsvg-bg-axis" x="0" y="${yy.top}" width="${xx.iconEnd}" height="${yy.svgBottom - yy.top}" fill="${iconColor}" opacity="${iconOpacity}"></rect>`,
    `    <rect class="funsvg-bg-title" x="${xx.titleStart}" y="${yy.top}" width="${xx.graphWidth}" height="${yy.titleBottom - yy.top}" fill="${solidTitleBackground ? iconColor : `url(#${bgGradientId})`}" opacity="${round2(solidTitleBackground ? iconOpacity : titleOpacity)}"></rect>`,
    `    <rect class="funsvg-bg-graph" x="${xx.titleStart}" width="${xx.graphWidth}" y="${yy.graphTop}" height="${graphHeight}" fill="url(#${bgGradientId})" opacity="${round2(graphOpacity)}"></rect>`,
    "  </g>",
    `  <g class="funsvg-lines" transform="translate(${xx.titleStart}, ${yy.graphTop})" stroke-width="${w}" fill="none" stroke-linecap="round">`,
    toSvgLines(script, ops, { width: xx.graphWidth, height: graphHeight }).map(
      (line) => `    ${line}`,
    ),
    "  </g>",
    '  <g class="funsvg-titles">',
    ops.halo && [
      `    <g class="funsvg-titles-halo" stroke="white" opacity="0.5" paint-order="stroke fill markers" stroke-width="3" stroke-dasharray="none" stroke-linejoin="round" fill="transparent">`,
      `      <text class="funsvg-title-halo" x="${xx.titleText}" y="${yy.titleText}"> ${textToSvgText(titleText)} </text>`,
      Object.entries(stats)
        .reverse()
        .map(([k, v], i) => [
          `      <text class="funsvg-stat-label-halo" x="${xx.statText(i)}" y="${yy.statLabelText}" font-weight="bold" font-size="${statLabelFontSize}px" text-anchor="end"> ${k} </text>`,
          `      <text class="funsvg-stat-value-halo" x="${xx.statText(i)}" y="${yy.statValueText}" font-weight="bold" font-size="${statValueFontSize}px" text-anchor="end"> ${v} </text>`,
        ]),
      "    </g>",
    ],
    iconWidth > 0 &&
      `    <text class="funsvg-axis" x="${xx.iconText}" y="${yy.iconText}" font-size="${round2(Math.max(12, iconWidth * 0.75))}px" font-family="${iconFont}" text-anchor="middle" dominant-baseline="middle"> ${textToSvgText(iconText)} </text>`,
    `    <text class="funsvg-title" x="${xx.titleText}" y="${yy.titleText}"> ${textToSvgText(titleText)} </text>`,
    Object.entries(stats)
      .reverse()
      .map(([k, v], i) => [
        `    <text class="funsvg-stat-label" x="${xx.statText(i)}" y="${yy.statLabelText}" font-weight="bold" font-size="${statLabelFontSize}px" text-anchor="end"> ${k} </text>`,
        `    <text class="funsvg-stat-value" x="${xx.statText(i)}" y="${yy.statValueText}" font-weight="bold" font-size="${statValueFontSize}px" text-anchor="end"> ${v} </text>`,
      ]),
    "  </g>",
    renderChapters(script, ops, { chapterBarHeight }),
    "</g>",
  ]
    .flat(4)
    .filter((e) => !!e).join(`
`);
}
function toSvgBlobUrl(script, ops) {
  const svg = toSvgElement(script, ops);
  const blob = new Blob([svg], { type: "image/svg+xml" });
  return URL.createObjectURL(blob);
}
function layerChapters(chapters) {
  const lastLayerChapters = [];
  return chapters.map((chapter) => {
    let layer = 0;
    while (
      lastLayerChapters[layer] &&
      lastLayerChapters[layer].endAt > chapter.startAt
    ) {
      layer++;
    }
    lastLayerChapters[layer] = chapter;
    return {
      layer,
      chapter,
    };
  });
}
function renderChapters(script, ops, ctx) {
  const {
    chapterHeight,
    chapterLayers,
    durationMs,
    width,
    iconWidth,
    titleHeight,
    showChapters,
    halo,
    font,
  } = ops;
  const iconSpacing = iconWidth === 0 ? 0 : ops.iconSpacing;
  const chapters = script.metadata.chapters;
  if (!showChapters || !chapters.length) {
    return [];
  }
  const round2 = (x) => +x.toFixed(2);
  const layeredChapters = chapterLayers
    ? layerChapters(chapters)
    : chapters.map((chapter) => ({ layer: 0, chapter }));
  const maxLayer = Math.max(0, ...layeredChapters.map((c) => c.layer));
  const graphStart = iconWidth + iconSpacing;
  const graphWidth = width - graphStart;
  const cornerRadius = Math.min(4, chapterHeight / 2);
  const chapterFontSize = round2(titleHeight * 0.4);
  const clipId = `chapter-clip-${graphStart}-${graphWidth}-${ctx.chapterBarHeight}`;
  const result = [
    `  <g class="funsvg-chapters" clip-path="url(#${clipId})">`,
    `    <defs>`,
    `      <clipPath id="${clipId}">`,
    `        <rect x="${graphStart}" y="0" width="${graphWidth}" height="${ctx.chapterBarHeight}" />`,
    `      </clipPath>`,
    `    </defs>`,
  ];
  for (let layer = maxLayer; layer >= 0; layer--) {
    const chaptersInLayer = layeredChapters.filter((c) => c.layer === layer);
    for (const { chapter } of chaptersInLayer) {
      const chapterIndex = chapters.indexOf(chapter);
      const color = chapterIndexToColor(chapterIndex);
      const x = round2(
        graphStart + (chapter.startAt / durationMs) * graphWidth,
      );
      const chapterWidth = round2(
        ((chapter.endAt - chapter.startAt) / durationMs) * graphWidth,
      );
      const y = round2(ctx.chapterBarHeight - (layer + 1) * chapterHeight);
      const rectHeight = round2(ctx.chapterBarHeight - y + cornerRadius);
      result.push(
        `    <rect x="${x}" y="${y}" width="${chapterWidth}" height="${rectHeight}" rx="${cornerRadius}" ry="${cornerRadius}" fill="${color}" opacity="0.5">`,
        `      <title>${textToSvgText(chapter.name)}</title>`,
        `    </rect>`,
      );
      const minWidthForText = chapterFontSize * 2;
      if (chapterWidth >= minWidthForText) {
        const textX = round2(x + chapterWidth / 2);
        const textY = round2(y + chapterHeight / 2 + chapterFontSize * 0.35);
        const fontSpec = `${chapterFontSize}px ${font}`;
        const measure = (text) => {
          const measured = textToSvgLength(text, fontSpec);
          return measured || text.length * chapterFontSize * 0.55;
        };
        const maxLabelWidth = chapterWidth - 8;
        let label = chapter.name ?? "";
        if (measure(label) > maxLabelWidth) {
          while (label.length && measure(label) > maxLabelWidth) {
            label = label.slice(0, -1);
          }
        }
        const safeLabel = textToSvgText(label);
        if (halo) {
          result.push(
            `    <text x="${textX}" y="${textY}" font-size="${chapterFontSize}px" font-weight="bold" text-anchor="middle" stroke="white" opacity="0.5" paint-order="stroke fill markers" stroke-width="3" stroke-dasharray="none" stroke-linejoin="round" fill="transparent"> ${safeLabel} </text>`,
          );
        }
        result.push(
          `    <text x="${textX}" y="${textY}" font-size="${chapterFontSize}px" font-weight="bold" text-anchor="middle" fill="black"> ${safeLabel} </text>`,
        );
      }
    }
  }
  result.push("  </g>");
  return result;
}

// src/lib/funlib.ts
var exampleFunscript = new Funscript({
  actions: [],
});
var exampleBlobCache = new Map();
function exampleBlobUrl(width = 690) {
  if (exampleBlobCache.has(width)) return exampleBlobCache.get(width);
  const blobUrl = toSvgBlobUrl(exampleFunscript, { width });
  exampleBlobCache.set(width, blobUrl);
  return blobUrl;
}
function funscriptOptions(width = 690) {
  const solidBackground = userSettings.solid_background;
  return !solidBackground
    ? { width }
    : {
        width,
        solidTitleBackground: true,
        titleOpacity: 0.8,
        halo: false,
      };
}

// src/lib/cache.ts
var CACHE_NAME = "funscript-cache";
var SVG_CACHE_NAME = "funscript-svg-cache";
var MAX_CACHE_AGE_HOURS = 8;
function clearExpiredCache(forceClearSvg = false) {
  const CACHE_HASH = `${THEME_ID}-${THEME_VERSION}`;
  const cacheAge = localStorage.getItem("funscript-cache-age");
  const cacheHash = localStorage.getItem("funscript-cache-hash");
  if (!cacheAge)
    localStorage.setItem("funscript-cache-age", Date.now().toString());
  if (!cacheHash) localStorage.setItem("funscript-cache-hash", CACHE_HASH);
  if (!cacheAge || !cacheHash) return;
  if (forceClearSvg) {
    window.caches.delete(SVG_CACHE_NAME);
  }
  let age = !cacheAge ? 0 : Date.now() - new Date(cacheAge).getTime();
  if (age > MAX_CACHE_AGE_HOURS * 3600000 || cacheHash !== CACHE_HASH) {
    window.caches.delete(CACHE_NAME);
    window.caches.delete(SVG_CACHE_NAME);
  }
}
async function getCached(url, cacheName, create) {
  const cache = await window.caches.open(cacheName);
  const cachedResponse = await cache.match(url);
  if (cachedResponse) return cachedResponse;
  if (!create) return null;
  const response = await create(url);
  if (!response) return null;
  if (!response.ok) {
    console.error(`Failed to fetch: ${url}`);
    return null;
  }
  await cache.put(url, response.clone());
  return response;
}

// src/api-initializers/theme-initializer.ts
// src/api-initializers/theme-initializer.ts
// TEST-BUILD ONLY: bypasses Discourse's plugin API (withPluginApi) entirely -
// calling it from a bare userscript (outside Discourse's own initializer
// bootstrap) throws "Cannot read properties of undefined (reading 'lookup')"
// inside plugin-api.gjs, since it expects an owner/DI container that only
// exists when Discourse itself invokes the initializer. Drives decoration
// directly with a MutationObserver instead, which needs no registration.
const ClickTrack = window.require("discourse/lib/click-track").default;
clearExpiredCache();
injectSettings(location.pathname);
document.addEventListener(USER_SETTINGS_UPDATED_EVENT, () => {
  clearExpiredCache(true);
});
const funscriptDecoratedElements = new WeakSet();
var decorateCookedElement = async (cookedElement) => {
  // Guards against double-processing: this custom MutationObserver-based
  // trigger (needed since withPluginApi can't run standalone) can catch the
  // same .cooked element from both the initial blanket scan at the bottom
  // of this file and the observer itself, unlike Discourse's real decorator
  // API which only ever calls this once per element.
  if (funscriptDecoratedElements.has(cookedElement)) return;
  funscriptDecoratedElements.add(cookedElement);

      if (false) {
        return;
      }
      await new Promise(requestAnimationFrame);
      const links = Array.from(
        cookedElement.querySelectorAll('a[href$=".funscript"]'),
      ).map((a) => {
        if (a.classList.contains("attachment"))
          a.classList.remove("attachment");
        let p = a.parentElement;
        const width = ~~a.closest(".cooked").getBoundingClientRect().width;
        const url = a.href;
        const img = createHeatmapImage({ width });
        const icon = createIcon();
        const container = document.createElement("a");
        container.className = "funscript-link-container";
        container.style.cssText = "display: block; line-height: 80%";
        container.href = url;
        const funscript = fetchFunscript(url);
        const svg = funscript.then((f) => generateSvgBlobUrl(url, width, f));
        stampMetadataOnDownload(a, p, funscript);
        a.replaceWith(container);
        const helpButton = createHelpButton();
        container.append(img, icon, a, helpButton);
        if (container.nextSibling?.nodeType == 3) {
          const text = container.nextSibling;
          text.remove();
          container.append(createTextSpan(text.textContent));
        }
        svg.then((svgUrl) => (img.src = svgUrl));
        return {
          a,
          img,
          p,
          url,
          container,
          funscript,
          svg,
          icon,
          width,
        };
      });
      if (links.length === 0) return;
      if (!userSettings.merge_heatmaps) return;
      const resolvedLinks = await Promise.all(
        links.map(async (link) => {
          let funscript = await link.funscript;
          console.log("funscript", link.url, funscript.file);
          return { ...link, funscript, file: funscript.file };
        }),
      );
      console.log("resolvedLinks", resolvedLinks);
      const unmerged = resolvedLinks.map((r) => r.funscript);
      let rootFiles = unmerged.filter((f) => !f.channel);
      for (let f of rootFiles) {
        let matches = rootFiles.filter(
          (r) =>
            !r.channel &&
            r !== f &&
            r.file.dir === f.file.dir &&
            f.file.title.startsWith(r.file.title),
        );
        if (matches.length === 1) {
          let m = matches[0];
          let slice = f.file.title.slice(m.file.title.length);
          if (slice.match(/^\.[a-zA-Z][a-zA-Z0-9]*$/)) {
            f.file.title = m.file.title;
            f.channel = f.file.channel = slice.slice(1);
          }
        }
      }
      const merged = Funscript.mergeMultiAxis(unmerged, {
        allowMissingActions: true,
      });
      console.log("merged", unmerged, "into", merged);
      for (let m of merged) {
        if (m.listChannels.length == 0) continue;
        if (!m.file?.mergedFiles) continue;
        let links2 = m.file.mergedFiles.map((f) =>
          resolvedLinks.find((r) => r.file?.filePath === f.filePath),
        );
        if (userSettings.stamp_topic_metadata) addMetadata(links2, m);
        if (userSettings.multiaxis_extension === ".max.funscript") {
          if (!m.file.filePath.endsWith(".max.funscript")) {
            m.file.channel = "max";
          }
        }
        const url = links2.map((l) => l.url).join("&");
        const width = links2[0].width;
        const svg = await generateSvgBlobUrl(url, width, m);
        const img = createHeatmapImage({ width, merged: true, src: svg });
        const icon = createIcon({ rotate: 220 });
        const a = document.createElement("a");
        a.className = "funscript-link-merged";
        a.append(m.file.filePath);
        a.dataset.clicks = Math.max(
          ...links2.map((l) => +(l.a.dataset.clicks ?? 0)),
        ).toString();
        const container = document.createElement("a");
        container.className = "funscript-link-container funscript-link-merged";
        container.style.cssText = "display: block; line-height: 80%";
        container.href = "#";
        container.download = m.file.filePath;
        container.addEventListener("click", (e) => {
          const clickedLink = e.target.matches("a")
            ? e.target
            : e.target.closest("a");
          const isMergedLink = clickedLink?.matches(".funscript-link-merged");
          console.log({ isMergedLink, clickedLink }, e, e.target);
          if (!isMergedLink) return;
          e.stopPropagation();
          if (userSettings.multiaxis_download_format === "v1.0") {
            e.preventDefault();
            links2.forEach((link, index) => {
              setTimeout(() => {
                console.log("click", link.a);
                const syntheticEvent = new MouseEvent("click", {
                  bubbles: true,
                  cancelable: true,
                  view: window,
                  button: 0,
                  which: 1,
                  detail: 1,
                });
                link.a.dispatchEvent(syntheticEvent);
              }, index * 500);
            });
            return;
          }
          links2.forEach((link) => {
            const syntheticEvent = new MouseEvent("click", {
              bubbles: true,
              cancelable: true,
              view: window,
              button: 0,
              which: 1,
              ctrlKey: true,
            });
            Object.defineProperty(syntheticEvent, "currentTarget", {
              value: link.a,
              writable: false,
            });
            ClickTrack.trackClick(syntheticEvent);
          });
        });
        const details = document.createElement("details");
        details.style.float = "right";
        details.style.outline = "1px solid";
        details.style.padding = "0";
        const summary = document.createElement("summary");
        summary.textContent = "axes";
        summary.style.color = "var(--primary)";
        summary.style.padding = ".25rem .75rem";
        summary.addEventListener("click", (e) => {
          e.stopPropagation();
        });
        const helpButton = createHelpButton();
        const size = createTextSpan(` (0.0 KB)`);
        links2[0].container.replaceWith(container);
        for (let link of links2) {
          if (
            link.container.previousSibling?.nodeType === 3 &&
            link.container.previousSibling.textContent?.trim() === ""
          ) {
            link.container.previousSibling.remove();
          }
          if (link.container.previousSibling?.nodeName === "BR") {
            link.container.previousSibling.remove();
          }
        }
        details.append(summary, ...links2.map((l) => l.container));
        container.append(img, icon, a, size, details, helpButton);
        requestAnimationFrame(() => {
          const text = m.toJsonText({
            compress: true,
            maxPrecision: 0,
            version:
              userSettings.multiaxis_download_format === "v1.1"
                ? "1.1"
                : undefined,
          });
          const blob = new Blob([text], { type: "application/json" });
          container.href = URL.createObjectURL(blob);
          size.textContent = ` (${(text.length / 1024).toFixed(1)} KB)`;
        });
      }
};

const funscriptHeatmapObserver = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    for (const node of mutation.addedNodes) {
      if (!(node instanceof HTMLElement)) continue;
      if (node.matches?.(".cooked")) decorateCookedElement(node);
      node.querySelectorAll?.(".cooked").forEach(decorateCookedElement);
    }
  }
});
// Scoped to the main content area, not document.body - observing the whole
// body fires on every SPA mutation site-wide (chat, presence, sidebar,
// message-bus updates), and each match forces a synchronous layout reflow
// via getBoundingClientRect(), which jams up topic-to-topic navigation.
const funscriptHeatmapObserverRoot =
  document.querySelector("#main-outlet") ?? document.body;
funscriptHeatmapObserver.observe(funscriptHeatmapObserverRoot, {
  childList: true,
  subtree: true,
});

function getTopicMetadata(postDescendant) {
  const post = postDescendant.closest("article");
  const topicUrl = post.querySelector("a.post-date").href.replace(/\?.*/, "");
  const tags = Array.from(
    document.querySelectorAll("#topic-title .discourse-tag"),
  ).map((tag) => tag.dataset.tagName);
  const creator = post.querySelector(".main-avatar")?.dataset.userCard;
  const dateStr = post.querySelector(".relative-date")?.dataset.time;
  const date = dateStr
    ? new Date(+dateStr).toISOString().split("T")[0]
    : undefined;
  return {
    topic_url: topicUrl,
    topic_tags: tags.filter(Boolean),
    topic_creator: creator,
    topic_date: date,
  };
}
function addMetadata(links, script) {
  Object.assign(script.metadata, getTopicMetadata(links[0].p));
}
function stampMetadataOnDownload(a, p, funscript) {
  if (!userSettings.stamp_topic_metadata) return;
  const stamped = funscript.then((f) => {
    Object.assign(f.metadata, getTopicMetadata(p));
    const text = f.toJsonText({ compress: true });
    const blob = new Blob([text], { type: "application/json" });
    return { url: URL.createObjectURL(blob), filename: f.file.filePath };
  });
  a.addEventListener("click", (e) => {
    e.preventDefault();
    ClickTrack.trackClick(e);
    stamped.then(({ url, filename }) => {
      const tempLink = document.createElement("a");
      tempLink.href = url;
      tempLink.download = filename;
      tempLink.style.display = "none";
      document.body.append(tempLink);
      tempLink.click();
      tempLink.remove();
    });
  });
}
async function fetchFunscript(url) {
  let response = await getCached(url, "funscript-cache", fetch);
  if (!response) {
    throw new Error(`Failed to fetch funscript: ${url}`);
  }
  let filePath = response.headers
    .get("Content-Disposition")
    ?.match(/filename\*=UTF-8''([^]+.funscript)$/)?.[1];
  if (!filePath) {
    throw new Error("No file path found");
  }
  const json = await response.json();
  return new Funscript(json, { file: decodeURIComponent(filePath) });
}
async function generateSvgBlobUrl(url, width = 690, funscript) {
  width = ~~width;
  console.time("readCache " + url);
  const svgUrl = url + ".svg" + (width === 690 ? "" : "?width=" + width);
  let response = await getCached(svgUrl, "funscript-svg-cache", async () => {
    console.time("fetchFunscript " + url);
    funscript ??= await fetchFunscript(url);
    if (funscript.channels.stroke && funscript.actions.length) {
      funscript._isForHandy = true;
    }
    console.timeEnd("fetchFunscript " + url);
    console.time("toSvgElement " + svgUrl);
    const svg = toSvgElement([funscript], funscriptOptions(width));
    console.timeEnd("toSvgElement " + svgUrl);
    delete funscript._isForHandy;
    const blob = new Blob([svg], { type: "image/svg+xml" });
    return new Response(blob);
  });
  console.timeEnd("readCache " + url);
  if (response) {
    return URL.createObjectURL(await response.blob());
  } else {
    console.error("Failed to generate SVG blob URL for " + url);
    return "";
  }
}
function createIcon(options = {}) {
  const icon = document.createElement("img");
  icon.src = "/images/emoji/twitter/bookmark_tabs.png?v=12";
  icon.className = "emoji";
  icon.style.width = "1.2em";
  icon.style.height = "1.2em";
  if (options.rotate) icon.style.filter = `hue-rotate(${options.rotate}deg)`;
  return icon;
}
function createHeatmapImage(options) {
  const img = document.createElement("img");
  img.className =
    "funscript-heatmap-image" +
    (options.merged ? " funscript-heatmap-image-merged" : "");
  img.style.display = "block";
  img.style.willChange = "opacity";
  img.src = options.src ?? exampleBlobUrl(options.width);
  return img;
}
function createTextSpan(text) {
  const span = document.createElement("span");
  span.style.color = "var(--primary)";
  span.textContent = text;
  return span;
}
function createHelpButton() {
  const helpButton = document.createElement("button");
  helpButton.textContent = "?";
  helpButton.style.cssText = `
          float: right;
          outline: solid 1px var(--tertiary);
          padding: 0px;
          background-color: var(--primary-very-low);
          margin-bottom: .5rem;
          border: 0;
          height: 1.3em;
          width: 1.3em;
          border-radius: 50%;
          margin-right: 0.3em;
          margin-left: 0.3em;
          cursor: pointer;
          color: var(--primary);
        `;
  helpButton.title = "Click for merging explanation";
  helpButton.addEventListener("click", (e) => {
    e.stopPropagation();
    e.preventDefault();
    const dialog = document.createElement("dialog");
    dialog.style.cssText = `
      border-color: var(--tertiary);
      background-color: var(--secondary);
      color: var(--primary);
    `;
    const explanation = `Script Merging Explanation:
      • When multi-axis funscript files are detected in a post, they are automatically merged.
      • Clicking the heatmap will download the merged script.
      • Merged script can be used in MFP and XTP.
          • Choose 1.1 if you use old MFP
          • Choose 2.0 if you use MFP v1.33.9 & XTP v0.55b or newer
          • Choose 1.0 if you want to download scripts as is as separate files
          • You can still get them one by one by opening "axes" dropdown
`;
    const text = document.createElement("p");
    text.style.whiteSpace = "pre-wrap";
    text.textContent = explanation;
    const hr = document.createElement("hr");
    hr.style.borderColor = "var(--tertiary)";
    const settings2 = makeSettingsEdits();
    const btnContainer = document.createElement("div");
    btnContainer.style.display = "flex";
    btnContainer.style.gap = ".5rem";
    btnContainer.style.justifyContent = "flex-end";
    btnContainer.style.marginTop = "1rem";
    const closeButton = document.createElement("button");
    closeButton.textContent = "Close";
    closeButton.addEventListener("click", () => dialog.close());
    btnContainer.append(closeButton);
    dialog.append(text, hr, settings2, btnContainer);
    document.body.append(dialog);
    dialog.showModal();
    dialog.addEventListener("close", () => {
      dialog.remove();
    });
  });
  return helpButton;
}
document.querySelectorAll(".cooked").forEach(decorateCookedElement);
