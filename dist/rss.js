const Q = () => typeof crypto < "u" && typeof crypto.randomUUID == "function" ? crypto.randomUUID() : `req-${Date.now()}-${Math.random().toString(36).slice(2)}`;
class Y {
  pending = /* @__PURE__ */ new Map();
  subscribers = /* @__PURE__ */ new Map();
  constructor() {
    self.addEventListener("message", this.handleMessage);
  }
  call(e, t) {
    const s = Q(), i = { kind: "request", id: s, method: e, params: t };
    return new Promise((a, l) => {
      this.pending.set(s, { resolve: a, reject: l }), self.postMessage(i);
    });
  }
  emit(e, t) {
    const s = { kind: "event", method: e, params: t };
    self.postMessage(s);
  }
  subscribe(e, t) {
    let s = this.subscribers.get(e);
    return s || (s = /* @__PURE__ */ new Set(), this.subscribers.set(e, s)), s.add(t), () => {
      s?.delete(t);
    };
  }
  handleMessage = (e) => {
    const t = e.data;
    if (!(!t || typeof t != "object")) {
      if (t.kind === "response") {
        this.handleResponse(t);
        return;
      }
      t.kind === "push" && this.handlePush(t);
    }
  };
  handleResponse(e) {
    const t = this.pending.get(e.id);
    t && (this.pending.delete(e.id), e.ok ? t.resolve(e.result) : t.reject(new Error(e.error ?? "RPC call failed.")));
  }
  handlePush(e) {
    const t = this.subscribers.get(e.channel);
    if (t?.size)
      for (const s of [...t])
        s(e.payload);
  }
}
let M = null;
const ee = () => (M || (M = new Y()), M), q = /* @__PURE__ */ new Map(), te = (n) => String(n ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;"), se = (n) => {
  const e = q.get(n);
  if (e)
    return e;
  const t = n.replace(/\bthis\b/g, "__item"), s = new Function("scope", `with (scope) { return (${t}); }`);
  return q.set(n, s), s;
}, C = (n, e) => {
  try {
    return se(n)(e);
  } catch {
    return "";
  }
}, U = (n, e = 0, t) => {
  const s = [];
  let i = e;
  for (; i < n.length; ) {
    const a = n.indexOf("{{", i);
    if (a === -1)
      return s.push({ type: "text", value: n.slice(i) }), { nodes: s, index: n.length };
    a > i && s.push({ type: "text", value: n.slice(i, a) });
    const l = n.indexOf("}}", a + 2);
    if (l === -1)
      return s.push({ type: "text", value: n.slice(a) }), { nodes: s, index: n.length };
    const c = n.slice(a + 2, l).trim();
    if (i = l + 2, c === "/if" || c === "/each") {
      if (t === c)
        return { nodes: s, index: i };
      s.push({ type: "text", value: `{{${c}}}` });
      continue;
    }
    if (c.startsWith("#if ")) {
      const f = U(n, i, "/if");
      s.push({
        type: "if",
        condition: c.slice(4).trim(),
        children: f.nodes
      }), i = f.index;
      continue;
    }
    if (c.startsWith("#each ")) {
      const f = U(n, i, "/each");
      s.push({
        type: "each",
        source: c.slice(6).trim(),
        children: f.nodes
      }), i = f.index;
      continue;
    }
    s.push({ type: "expr", value: c });
  }
  return { nodes: s, index: i };
}, T = (n, e) => {
  let t = "";
  for (const s of n) {
    if (s.type === "text") {
      t += s.value;
      continue;
    }
    if (s.type === "expr") {
      t += te(C(s.value, e));
      continue;
    }
    if (s.type === "if") {
      C(s.condition, e) && (t += T(s.children, e));
      continue;
    }
    const i = C(s.source, e);
    if (Array.isArray(i))
      for (const a of i) {
        const l = Object.create(e);
        l.__item = a, t += T(s.children, l);
      }
  }
  return t;
}, ie = (n) => {
  const e = U(n).nodes;
  return (t) => T(e, t);
}, re = (n) => {
  if (typeof n != "function")
    return !1;
  const e = n;
  return e._isSignal === !0 && typeof e.set == "function" && typeof e.subscribe == "function";
}, w = (n) => {
  let e = n;
  const t = /* @__PURE__ */ new Set(), s = (() => e);
  return s._isSignal = !0, s.set = (i) => {
    if (!Object.is(e, i)) {
      e = i;
      for (const a of t)
        a(e);
    }
  }, s.update = (i) => {
    s.set(i(e));
  }, s.subscribe = (i) => (t.add(i), () => t.delete(i)), s;
}, ne = /* @__PURE__ */ new Set([
  // Worker/message-channel plumbing the RPC layer itself needs.
  "self",
  "postMessage",
  "addEventListener",
  "removeEventListener",
  "dispatchEvent",
  "onmessage",
  "onmessageerror",
  "onerror",
  "onunhandledrejection",
  "onrejectionhandled",
  "name",
  "close",
  // Timers / scheduling.
  "setTimeout",
  "clearTimeout",
  "setInterval",
  "clearInterval",
  "queueMicrotask",
  // Pure computation / encoding -- no network, no storage, no cross-context reach.
  "crypto",
  "Crypto",
  "CryptoKey",
  "SubtleCrypto",
  "TextEncoder",
  "TextDecoder",
  "structuredClone",
  "atob",
  "btoa",
  "URL",
  "URLSearchParams",
  "AbortController",
  "AbortSignal",
  // Pure string -> detached-tree parsing, no network/storage/rendering side
  // effects (parsed <script> tags are inert) -- safe to keep in a worker.
  "DOMParser",
  "XMLSerializer",
  "console",
  "performance",
  "Performance",
  "PerformanceEntry",
  "PerformanceMark",
  "PerformanceMeasure",
  // Standard ECMAScript built-ins.
  "Object",
  "Array",
  "Function",
  "Boolean",
  "Symbol",
  "Error",
  "EvalError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError",
  "AggregateError",
  "Number",
  "BigInt",
  "Math",
  "Date",
  "String",
  "RegExp",
  "JSON",
  "Promise",
  "Proxy",
  "Reflect",
  "Map",
  "Set",
  "WeakMap",
  "WeakSet",
  "WeakRef",
  "FinalizationRegistry",
  "ArrayBuffer",
  "SharedArrayBuffer",
  "DataView",
  "Int8Array",
  "Uint8Array",
  "Uint8ClampedArray",
  "Int16Array",
  "Uint16Array",
  "Int32Array",
  "Uint32Array",
  "Float32Array",
  "Float64Array",
  "BigInt64Array",
  "BigUint64Array",
  "globalThis",
  "undefined",
  "NaN",
  "Infinity",
  "parseInt",
  "parseFloat",
  "isNaN",
  "isFinite",
  "encodeURIComponent",
  "decodeURIComponent",
  "encodeURI",
  "decodeURI"
]), ae = () => {
  const n = self;
  for (const e of Object.getOwnPropertyNames(n))
    if (!ne.has(e))
      try {
        delete n[e];
      } catch {
      }
};
ae();
const oe = (n, e) => {
  const t = [];
  for (const s of Object.keys(n)) {
    const i = n[s];
    re(i) && t.push(i.subscribe(() => e()));
  }
  return () => {
    for (const s of t)
      s();
  };
}, le = (n, e) => new Proxy(
  { payload: e },
  {
    get(t, s) {
      if (typeof s != "string")
        return;
      if (s in t)
        return t[s];
      const i = n[s];
      return typeof i == "function" ? i.bind(n) : i;
    },
    has(t, s) {
      return typeof s != "string" ? !1 : s in t || s in n;
    }
  }
), D = "{{ASSETS}}", ce = /\{\{pack-install-path\}\}\/([^"')\s]+)/g, L = (n, e) => {
  const t = e.trim().replace(/^\.\/+/, "").replace(/^\/+/, "");
  return !n || !t ? e : `${n.replace(/\/+$/, "")}/${t}`;
}, z = (n, e) => {
  if (!e)
    return n;
  let t = n;
  return t.includes(D) && (t = t.replaceAll(D, e)), t.replace(ce, (s, i) => L(e, i));
};
class de {
  constructor(e, t) {
    this.rpc = e, this.selector = t;
  }
  setText(e) {
    this.rpc.emit("dom.setText", { selector: this.selector, text: e });
  }
  setAttribute(e, t) {
    this.rpc.emit("dom.setAttribute", { selector: this.selector, name: e, value: t });
  }
  removeAttribute(e) {
    this.rpc.emit("dom.removeAttribute", { selector: this.selector, name: e });
  }
  setStyle(e, t) {
    this.rpc.emit("dom.setStyle", { selector: this.selector, property: e, value: t });
  }
  addClass(...e) {
    this.rpc.emit("dom.addClass", { selector: this.selector, names: e });
  }
  removeClass(...e) {
    this.rpc.emit("dom.removeClass", { selector: this.selector, names: e });
  }
  toggleClass(e, t) {
    this.rpc.emit("dom.toggleClass", { selector: this.selector, name: e, on: t });
  }
  async getRect() {
    return this.rpc.call("dom.getRect", { selector: this.selector });
  }
}
let he = class {
  dom;
  assets;
  network;
  media;
  audio;
  metrics;
  storage;
  permissions;
  app;
  _getConfig;
  _getPayload;
  _onRegister;
  _onResizeRegister;
  get config() {
    return this._getConfig();
  }
  /** The full payload the host mounted this widget with (id, name,
   * directory, configuredWidgetId, config) -- most packs only need
   * `config`, but this is available for cases that need the widget's own
   * identity, e.g. distinguishing which manifest entry a shared bundle is
   * running as. */
  get payload() {
    return this._getPayload();
  }
  on(e, t, s) {
    return this._onRegister(e, t, s);
  }
  /** Pushed by the host's real ResizeObserver on the mount element -- a
   * worker can't do a synchronous getBoundingClientRect() read cheaply
   * (every read would be a round-trip), so this is push, not pull. */
  onResize(e) {
    return this._onResizeRegister(e);
  }
  /** Internal: called once by createWidgetClass() right after construction. */
  _attach(e) {
    this.dom = e.dom, this.assets = e.assets, this.network = e.network, this.media = e.media, this.audio = e.audio, this.metrics = e.metrics, this.storage = e.storage, this.permissions = e.permissions, this.app = e.app, this._getConfig = e.getConfig, this._getPayload = e.getPayload, this._onRegister = e.onRegister, this._onResizeRegister = e.onResizeRegister;
  }
};
const fe = (n, e) => {
  const t = ee();
  let s = null, i = {}, a = {}, l = "", c = [], f = [], h = !1, u = !1, b = () => {
  };
  const g = /* @__PURE__ */ new Map();
  let S = null;
  const I = (r, o, d) => {
    let m = g.get(r);
    m || (m = /* @__PURE__ */ new Map(), g.set(r, m));
    let p = m.get(o);
    return p || (p = /* @__PURE__ */ new Set(), m.set(o, p), t.emit("on.register", { eventName: r, selector: o })), p.add(d), S ??= t.subscribe("dom-event", (k) => {
      const y = k, x = g.get(y.eventName)?.get(y.selector);
      if (x)
        for (const X of [...x])
          X(y);
    }), () => {
      p?.delete(d);
    };
  }, E = /* @__PURE__ */ new Set();
  let P = null;
  const O = (r) => (E.add(r), P ??= t.subscribe("resize", (o) => {
    const d = o;
    for (const m of [...E])
      m(d);
  }), () => {
    E.delete(r);
  }), j = {
    fetch: (r) => t.call("network.fetch", { url: r }),
    fetchAsDataUrl: (r) => t.call("network.fetchAsDataUrl", { url: r }),
    checkIframeEmbeddable: (r) => t.call("app.checkIframeEmbeddable", { url: r }),
    request: (r, o) => t.call("network.request", {
      url: r,
      method: o?.method ?? "GET",
      headers: o?.headers,
      body: o?.body
    })
  }, W = {
    get: (r) => t.call("storage.get", { key: r }),
    set: (r, o) => t.call("storage.set", { key: r, value: o }),
    remove: (r) => t.call("storage.remove", { key: r })
  }, A = /* @__PURE__ */ new Map();
  let F = null;
  const H = {
    playHls: (r) => t.call("media.playHls", { url: r }),
    stop: () => t.call("media.stop"),
    setVolume: (r) => t.call("media.setVolume", { volume: r }),
    setMuted: (r) => t.call("media.setMuted", { muted: r }),
    on: (r, o) => {
      let d = A.get(r);
      return d || (d = /* @__PURE__ */ new Set(), A.set(r, d)), d.add(o), F ??= t.subscribe("media-event", (m) => {
        const { eventName: p, detail: k } = m, y = A.get(p);
        if (y)
          for (const x of [...y])
            x(k);
      }), () => {
        d?.delete(o);
      };
    }
  }, $ = {
    listDevices: (r) => t.call("audio.listDevices", { vendor: r }),
    setVolume: (r, o, d) => t.call("audio.setVolume", { vendor: r, deviceId: o, volumePercent: d }),
    setMuted: (r, o, d) => t.call("audio.setMuted", { vendor: r, deviceId: o, muted: d })
  };
  let _ = null, v = null;
  const V = {
    subscribe: (r, o) => (v = o, _ ??= t.subscribe("metrics-update", (d) => {
      v?.(d);
    }), t.call("metrics.subscribe", { intervalMs: r }), () => {
      v = null, t.call("metrics.unsubscribe").catch(() => {
      });
    })
  }, B = {
    has: (r) => c.includes(r),
    get requested() {
      return f;
    }
  }, G = {
    setLoading: (r) => t.emit("app.setLoading", { loading: r }),
    focusView: () => t.call("app.focusView"),
    setRequireFocus: (r) => t.call("app.setRequireFocus", { required: r }),
    isViewFocused: () => t.call("app.isViewFocused"),
    switchView: (r) => t.call("app.switchView", { viewNumber: r })
  }, K = {
    query: (r) => new de(t, r)
  }, Z = {
    resolve: (r) => L(l, r)
  }, R = () => {
    if (h = !1, !s || u)
      return;
    const r = le(s, i), o = z(e.template, l), d = z(e.styles, l), p = ie(o)(r);
    t.emit("render", { html: p, styles: d }), s.afterRender?.();
  }, J = () => {
    h || u || (h = !0, queueMicrotask(() => {
      !u && h && R();
    }));
  };
  t.subscribe("init", (r) => {
    const o = r;
    i = o.payload ?? {}, a = o.config ?? {}, l = o.assetsBaseUrl ?? "", c = o.grantedPermissions ?? [], f = o.requestedPermissions ?? [], s = new n(), s._attach({
      dom: K,
      assets: Z,
      network: j,
      media: H,
      audio: $,
      metrics: V,
      storage: W,
      permissions: B,
      app: G,
      getConfig: () => a,
      getPayload: () => i,
      onRegister: I,
      onResizeRegister: O
    }), b = oe(s, J), s.onInit?.(), R();
  }), t.subscribe("payload-update", (r) => {
    const o = r;
    i = o.payload ?? {}, a = o.config ?? {}, s?.onUpdate?.(i), R();
  }), t.subscribe("destroy", () => {
    u = !0, h = !1, b(), S?.(), P?.(), F?.(), _?.(), v && (v = null, t.call("metrics.unsubscribe").catch(() => {
    })), s?.onDestroy?.();
  }), t.emit("ready");
};
let ue = class extends he {
  constructor() {
    super(), this.refreshTimerId = null, this.lastAppliedUrl = "", this.lastAppliedInterval = 0, this.lastAppliedMaxItems = 5, this.lastAppliedSkipItems = 0, this.effectiveInterval = 0, this.effectiveMaxItems = 5, this.effectiveSkipItems = 0, this.shadows = w(!1), this.alignment = w("left"), this.feedEntriesState = w([]), this.errorMessageState = w(null), this.fetchingState = w(!1), this.feedEntries = this.feedEntriesState, this.errorMessage = this.errorMessageState, this.fetching = this.fetchingState;
  }
  onInit() {
    this.applyInputs();
  }
  onUpdate() {
    this.applyInputs();
  }
  onDestroy() {
    this.refreshTimerId && (clearInterval(this.refreshTimerId), this.refreshTimerId = null);
  }
  entries() {
    return this.feedEntries();
  }
  feedClass() {
    return `feed-items-${Math.max(0, Math.min(5, this.entries().length))}`;
  }
  showEntries() {
    return !this.errorMessage() && !this.fetching() && this.entries().length > 0;
  }
  showFetchingState() {
    return this.fetching();
  }
  showErrorState() {
    return !this.fetching() && !this.showEntries();
  }
  shadowsEnabled() {
    return this.shadows();
  }
  alignmentClass() {
    return `align-${this.alignment()}`;
  }
  getConfig(e, t) {
    return this.config[e] ?? t;
  }
  applyInputs() {
    const e = String(this.getConfig("url", "") ?? "").trim(), t = Number(this.getConfig("refreshInterval", 0)), s = Number.isFinite(t) ? Math.max(0, Math.floor(t)) : 0, i = Number(this.getConfig("maxItems", 5)), a = Number.isFinite(i) ? Math.max(1, Math.min(5, Math.floor(i))) : 5, l = Number(this.getConfig("skipItems", 0)), c = Number.isFinite(l) ? Math.max(0, Math.floor(l)) : 0, f = !!this.getConfig("shadow", !1), h = String(this.getConfig("alignment", "left"));
    this.shadows.set(f), this.alignment.set(h), (e !== this.lastAppliedUrl || s !== this.lastAppliedInterval || a !== this.lastAppliedMaxItems || c !== this.lastAppliedSkipItems) && (this.lastAppliedUrl = e, this.lastAppliedInterval = s, this.lastAppliedMaxItems = a, this.lastAppliedSkipItems = c, this.effectiveInterval = s, this.effectiveMaxItems = a, this.effectiveSkipItems = c, this.configureRefreshTimer(), this.fetchFeed());
  }
  configureRefreshTimer() {
    if (this.refreshTimerId && (clearInterval(this.refreshTimerId), this.refreshTimerId = null), this.effectiveInterval <= 0)
      return;
    const e = this.effectiveInterval * 6e4;
    this.refreshTimerId = setInterval(() => {
      this.fetchFeed();
    }, e);
  }
  async fetchFeed() {
    const e = this.lastAppliedUrl, t = this.feedEntries().length > 0;
    if (!e) {
      this.updateEntries([]), this.errorMessageState.set("No RSS URL provided");
      return;
    }
    try {
      new URL(e);
    } catch {
      this.updateEntries([]), this.errorMessageState.set("Invalid RSS URL");
      return;
    }
    if (!this.permissions.has("network")) {
      this.updateEntries([]), this.errorMessageState.set("Enable network access in widget settings.");
      return;
    }
    t || (this.fetchingState.set(!0), this.app.setLoading(!0)), this.errorMessageState.set(null);
    try {
      const s = await this.network.fetch(e), a = new DOMParser().parseFromString(s, "text/xml"), l = a.querySelector("channel > image > url")?.textContent?.trim() ?? "", c = a.querySelectorAll("item"), f = Array.from(c).map((h) => {
        const u = h.querySelector("title")?.textContent || "", b = h.querySelector("link")?.textContent || "", g = h.querySelector("description")?.textContent || "", S = h.querySelector("pubDate")?.textContent || "", I = this.extractItemImageUrl(h, g) || l;
        return { title: u, link: b, description: g, pubDate: S, imageUrl: I };
      }).slice(this.effectiveSkipItems, this.effectiveSkipItems + this.effectiveMaxItems);
      this.updateEntries(f);
    } catch (s) {
      this.logFeedFetchError(e, s), t || (this.updateEntries([]), this.errorMessageState.set(this.buildUserFacingFetchError(s)));
    } finally {
      this.fetchingState.set(!1), this.app.setLoading(!1);
    }
  }
  updateEntries(e) {
    this.areEntriesEqual(this.feedEntries(), e) || this.feedEntriesState.set(e);
  }
  areEntriesEqual(e, t) {
    if (e.length !== t.length)
      return !1;
    for (let s = 0; s < e.length; s += 1) {
      const i = e[s], a = t[s];
      if (i.title !== a.title || i.link !== a.link || i.description !== a.description || i.pubDate !== a.pubDate || i.imageUrl !== a.imageUrl)
        return !1;
    }
    return !0;
  }
  logFeedFetchError(e, t) {
    const s = t && typeof t == "object" ? Object.getOwnPropertyNames(t) : [];
    if (t instanceof Error) {
      console.error("Failed to fetch RSS feed", {
        url: e,
        message: t.message,
        name: t.name,
        stack: t.stack,
        ownProps: s,
        raw: t
      });
      return;
    }
    console.error("Failed to fetch RSS feed", {
      url: e,
      ownProps: s,
      error: t
    });
  }
  buildUserFacingFetchError(e) {
    const t = "Failed to fetch RSS feed", s = e instanceof Error ? e.message : typeof e == "string" ? e : "";
    if (!s)
      return t;
    const i = s.match(/\((\d{3}\s+[^)]+)\)/);
    if (i?.[1])
      return `${t} (${i[1].trim()})`;
    const a = s.match(/\bHTTP\s+(\d{3}(?:\s+[A-Za-z][A-Za-z\s-]*)?)/i);
    return a?.[1] ? `${t} (${a[1].trim()})` : t;
  }
  extractItemImageUrl(e, t) {
    const i = e.querySelector("media\\:content[url], content[url]")?.getAttribute("url")?.trim();
    if (i)
      return i;
    const l = e.querySelector("media\\:thumbnail[url], thumbnail[url]")?.getAttribute("url")?.trim();
    if (l)
      return l;
    const f = e.querySelector("itunes\\:image[href], image[href]")?.getAttribute("href")?.trim();
    if (f)
      return f;
    const h = e.querySelector("enclosure[url][type]"), u = h?.getAttribute("url")?.trim() ?? "", b = h?.getAttribute("type")?.toLowerCase() ?? "";
    if (u && b.startsWith("image/"))
      return u;
    const g = t.match(/<img[^>]+src=["']([^"']+)["']/i);
    return g?.[1] ? g[1] : "";
  }
};
const me = `<div class="rss {{ feedClass() }} {{ alignmentClass() }}">
  {{#if showEntries()}}
    {{#each entries()}}
      <div class="feed-item">
        {{#if this.imageUrl}}
          <div class="image">
            <img src="{{ this.imageUrl }}" alt="Feed Image">
          </div>
        {{/if}}
        <div class="item {{#if this.imageUrl}}has-image{{/if}}">
          <div class="title {{#if shadowsEnabled()}}shadows{{/if}}">{{ this.title }}</div>
        </div>
      </div>
    {{/each}}
  {{/if}}

  {{#if showFetchingState()}}
    <div class="status-view">
      <div class="icon spinner">
        <i class="fas fa-rss"></i>
      </div>
      <div class="message">Loading feed...</div>
    </div>
  {{/if}}

  {{#if showErrorState()}}
    <div class="status-view">
      <div class="icon">
        <i class="fas fa-rss"></i>
      </div>
      <div class="message">{{ errorMessage() }}</div>
    </div>
  {{/if}}
</div>
`, ge = ".rss{display:flex;flex-direction:column;align-items:stretch;justify-content:center;width:100%;height:100%;color:var(--color-text);overflow:hidden;font-size:clamp(.5em,var(--host-width) / 35,1em)}.rss.feed-items-1 .feed-item{height:100%}.rss.feed-items-2 .feed-item{height:50%}.rss.feed-items-3 .feed-item{height:33%}.rss.feed-items-4 .feed-item{height:25%}.rss.feed-items-5 .feed-item{height:20%}.rss .feed-item{display:flex;gap:.5em;padding:.25em;min-height:0;overflow:hidden}.rss.align-right .feed-item{flex-direction:row-reverse}.rss .image{--forced-item-width: calc(var(--host-width, 300px) / 5);width:var(--forced-item-width);min-width:var(--forced-item-width);max-width:var(--forced-item-width);border-radius:.25em;overflow:hidden;border:max(.15em,5px) solid rgba(255,255,255,.12)}.rss .image img{width:100%;height:100%;object-fit:cover;object-position:center center;display:block}.rss .item{flex:1 1 auto;min-width:0;display:flex;align-items:center;justify-content:flex-start;overflow:hidden}.rss.align-right .item{justify-content:flex-end}.rss .title{font-size:clamp(1em,var(--host-width) / 25,1em);line-height:1.1em;width:100%;overflow:hidden;display:-webkit-box;line-clamp:2;-webkit-line-clamp:2;-webkit-box-orient:vertical;text-align:left}.rss.align-right .title{text-align:right}.rss .shadows{filter:drop-shadow(-1px 1px 1px #000000)}.rss .status-view{display:flex;width:100%;height:100%;flex-direction:column;justify-content:center;align-items:center;gap:.5em;text-align:center}.rss .icon{font-size:clamp(2rem,var(--host-width, 300px) / 8,4rem);opacity:.8}.rss .spinner{animation:rss-spin 1.2s linear infinite}.rss .message{max-width:90%;font-size:1rem;line-height:1.3}@keyframes rss-spin{0%{transform:rotate(0)}to{transform:rotate(360deg)}}", N = fe(ue, { template: me, styles: ge }), pe = N, ve = { DisplayDuckWidget: N, Widget: pe };
export {
  N as DisplayDuckWidget,
  pe as Widget,
  ve as default
};
