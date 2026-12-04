/* 油猴 API 适配层 —— 让油猴脚本在 Chrome/Edge Manifest V3 扩展里直接运行。
 * 必须在主脚本之前加载（manifest.json 的 content_scripts.js 顺序保证）。
 *
 * 适配策略：
 *   GM_getValue / GM_setValue : 同步语义，用 localStorage（content script 与页面共享）
 *   GM_addStyle               : 直接插入 style 节点
 *   GM_xmlhttpRequest         : 转发给 background service worker 发跨域请求
 *   GM_registerMenuCommand    : 注册到扩展 popup 菜单（通过 background 中转）
 *   GM_notification           : 用 chrome.notifications
 */
(function () {
    'use strict';

    var PREFIX = 'github-chinese-ext:';

    /* 存储：油猴是同步 API，chrome.storage 是异步的，故用 localStorage 保持同步语义 */
    window.GM_getValue = function (key, defaultValue) {
        try {
            var raw = window.localStorage.getItem(PREFIX + key);
            if (raw === null || raw === undefined) return defaultValue;
            return JSON.parse(raw);
        } catch (e) {
            return defaultValue;
        }
    };

    window.GM_setValue = function (key, value) {
        try {
            window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
        } catch (e) { /* 存储不可用时静默降级 */ }
    };

    window.GM_deleteValue = function (key) {
        try { window.localStorage.removeItem(PREFIX + key); } catch (e) { /* noop */ }
    };

    window.GM_listValues = function () {
        var out = [];
        try {
            for (var i = 0; i < window.localStorage.length; i++) {
                var k = window.localStorage.key(i);
                if (k && k.indexOf(PREFIX) === 0) out.push(k.slice(PREFIX.length));
            }
        } catch (e) { /* noop */ }
        return out;
    };

    /* 样式：document_start 时 head 可能还不存在，挂到 documentElement 上 */
    window.GM_addStyle = function (css) {
        var style = document.createElement('style');
        style.textContent = css;
        (document.head || document.documentElement).appendChild(style);
        return style;
    };

    /* 跨域请求：content script 不能跨域，转发给 background */
    var xhrSeq = 0;
    var xhrCallbacks = {};

    window.GM_xmlhttpRequest = function (details) {
        details = details || {};
        var id = ++xhrSeq;
        xhrCallbacks[id] = details;
        try {
            chrome.runtime.sendMessage({
                __ghcnXhrRequest: true,
                id: id,
                method: details.method || 'GET',
                url: details.url,
                headers: details.headers || {},
                data: details.data || null,
                params: details.params || null,
                timeout: details.timeout || 10000
            }, function (resp) {
                var cb = xhrCallbacks[id];
                if (!cb) return;
                delete xhrCallbacks[id];
                if (resp && resp.ok && typeof cb.onload === 'function') {
                    cb.onload({ responseText: resp.text, status: resp.status, readyState: 4 });
                } else if (typeof cb.onerror === 'function') {
                    cb.onerror({ error: (resp && resp.error) || 'request failed', status: resp && resp.status });
                }
                if (typeof cb.oncomplete === 'function') cb.oncomplete();
            });
        } catch (e) {
            if (typeof details.onerror === 'function') details.onerror({ error: String(e) });
        }
        return { abort: function () { delete xhrCallbacks[id]; } };
    };

    /* 菜单命令：注册到 background，由 popup 展示；点击时 background 回传 id 触发回调 */
    var menuCallbacks = {};
    var menuLabels = {};
    var menuIdSeq = 0;
    /* 同一回调（开关的 toggle 函数）复用同一个 id：切换时只是更新标签，
     * 避免每次注销再注册都换 id，导致 popup 缓存的旧 id 下次点击失效。 */
    var callbackIds = (typeof WeakMap === 'function') ? new WeakMap() : null;
    window.GM_registerMenuCommand = function (label, callback) {
        var id = callbackIds && callbackIds.has(callback) ? callbackIds.get(callback) : 0;
        if (!id) {
            id = ++menuIdSeq;
            if (callbackIds) callbackIds.set(callback, id);
        }
        menuCallbacks[id] = callback;
        menuLabels[id] = label;
        try {
            chrome.runtime.sendMessage({ __ghcnMenuRegister: true, id: id, label: label });
        } catch (e) { /* noop */ }
        return id;
    };

    window.GM_unregisterMenuCommand = function (id) {
        delete menuCallbacks[id];
        delete menuLabels[id];
        try {
            chrome.runtime.sendMessage({ __ghcnMenuUnregister: true, id: id });
        } catch (e) { /* noop */ }
    };

    window.addEventListener('ghcn-menu-click', function (event) {
        var id = event.detail && event.detail.id;
        var cb = menuCallbacks[id];
        if (cb) {
            try { cb(); } catch (e) { console.error('[GHCN] 菜单回调出错', e); }
        }
    });

    /* 通知：优先用扩展通知 API，失败时降级为页面浮层 */
    window.GM_notification = function (details) {
        var opt = typeof details === 'string' ? { text: details } : (details || {});
        try {
            chrome.runtime.sendMessage({
                __ghcnNotify: true,
                title: opt.title || 'GitHub中文化增强版',
                message: opt.text || opt.message || '',
                timeout: opt.timeout || 4000
            });
        } catch (e) { /* noop */ }
    };

    window.GM_info = { script: { version: '1.9.6.1-zhcn-3-ext' } };

    /* popup 直接向本页查询菜单：不依赖 background 按 tab 缓存，
     * 绕开 document_start 注册时 sender.tab 尚未就绪导致菜单丢失的问题。 */
    if (window.chrome && chrome.runtime && chrome.runtime.onMessage) {
        chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
            if (!msg) return;

            /* 功能状态兜底：不依赖主脚本是否成功注册菜单，popup 也能读到全部开关。 */
            if (msg.__ghcnStatusQuery === true) {
                if (typeof sendResponse === 'function') sendResponse({
                    features: {
                        ghcn_master: window.GM_getValue('ghcn_master', true),
                        enable_RegExp: window.GM_getValue('enable_RegExp', true),
                        enable_transDesc: window.GM_getValue('enable_transDesc', true),
                        docs_force_en: window.GM_getValue('docs_force_en', true)
                    },
                    host: window.location.hostname
                });
                return true;
            }
            if (msg.__ghcnFeatureToggle === true && msg.key) {
                var value = !!msg.value;
                window.GM_setValue(msg.key, value);
                try {
                    window.dispatchEvent(new CustomEvent('ghcn-feature-toggle', {
                        detail: { key: msg.key, value: value }
                    }));
                } catch (e) { /* 老浏览器不支持 CustomEvent 时，下次刷新仍会读取到新值 */ }
                if (typeof sendResponse === 'function') sendResponse({ ok: true, key: msg.key, value: value });
                return true;
            }

            if (msg.__ghcnMenuQuery === true) {
                var list = Object.keys(menuCallbacks).map(function (id) {
                    return { id: Number(id), label: menuLabels[id] || '' };
                });
                if (typeof sendResponse === 'function') sendResponse({ menus: list });
                return true;
            }
            if (msg.__ghcnMenuClick === true) {
                var cb = menuCallbacks[msg.id];
                if (cb) {
                    try { cb(); } catch (e) { console.error('[GHCN] 菜单回调出错', e); }
                }
                if (typeof sendResponse === 'function') sendResponse({ ok: !!cb });
                return true;
            }
        });
    }
})();
