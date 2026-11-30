/* Background service worker —— 处理跨域请求、菜单中转、通知。 */
(function () {
    'use strict';

    /* 菜单注册表：content script 注册，popup 查询，点击时回传 id。
     * 按 tab 隔离存储，避免新页面加载把旧页面的菜单清空（曾有竞态导致菜单丢失）。 */
    var menusByTab = {};   // tabId -> { id -> label }
    var menus = {};        // 当前 tab 的菜单（兼容 popup 查询）
    var lastMenuTab = null;

    /* 跨域请求：用 fetch 实现油猴 GM_xmlhttpRequest 的核心能力 */
    async function doXhr(msg) {
        try {
            var url = msg.url;
            if (msg.method === 'GET' && msg.params && Object.keys(msg.params).length) {
                var u = new URL(url);
                Object.keys(msg.params).forEach(function (k) { u.searchParams.set(k, msg.params[k]); });
                url = u.toString();
            }
            var init = {
                method: msg.method || 'GET',
                headers: msg.headers || {},
                credentials: 'omit'
            };
            if (msg.method === 'POST') {
                init.body = msg.data || '';
            }
            var controller = new AbortController();
            init.signal = controller.signal;
            var timer = setTimeout(function () { controller.abort(); }, msg.timeout || 10000);
            var res = await fetch(url, init);
            clearTimeout(timer);
            var text = await res.text();
            return { ok: true, status: res.status, text: text };
        } catch (e) {
            return { ok: false, status: 0, error: String((e && e.message) || e) };
        }
    }

    chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
        if (!msg) return;

        /* 跨域请求 */
        if (msg.__ghcnXhrRequest === true) {
            doXhr(msg).then(sendResponse);
            return true; // 异步响应
        }

        /* 菜单注册：按 tab 隔离，同步写入 chrome.storage，popup 直接读取 */
        if (msg.__ghcnMenuRegister === true) {
            var tabId = (sender.tab && sender.tab.id) || lastMenuTab;
            if (tabId) {
                if (!menusByTab[tabId]) menusByTab[tabId] = {};
                menusByTab[tabId][msg.id] = msg.label;
                lastMenuTab = tabId;
                menus = menusByTab[tabId];
                try { chrome.storage.local.set({ ghcnMenus: menus, ghcnMenuTab: tabId }); } catch (e) { /* noop */ }
            }
            return;
        }

        /* 菜单注销 */
        if (msg.__ghcnMenuUnregister === true) {
            var tid = lastMenuTab;
            if (tid && menusByTab[tid]) {
                delete menusByTab[tid][msg.id];
                menus = menusByTab[tid];
                try { chrome.storage.local.set({ ghcnMenus: menus }); } catch (e) { /* noop */ }
            }
            return;
        }

        /* popup 查询菜单 */
        if (msg.__ghcnMenuQuery === true) {
            sendResponse({ menus: menus, tabId: lastMenuTab });
            return;
        }

        /* popup 点击菜单 → 回传给 content script */
        if (msg.__ghcnMenuClick === true) {
            var tabId = msg.tabId || lastMenuTab;
            if (tabId) {
                chrome.tabs.sendMessage(tabId, { __ghcnMenuClick: true, id: msg.id }, function () {
                    // 忽略「无接收端」错误
                    void chrome.runtime.lastError;
                });
            }
            return;
        }

        /* 通知 */
        if (msg.__ghcnNotify === true) {
            try {
                chrome.notifications.create({
                    type: 'basic',
                    iconUrl: chrome.runtime.getURL('icons/icon48.png'),
                    title: msg.title || 'GitHub中文化增强版',
                    message: msg.message || ''
                });
            } catch (e) { /* 权限不足时静默 */ }
            return;
        }
    });

    /* 标签页关闭时清理该页菜单，避免累积。
     * 不在导航时清空：content script 在 document_start 就注册，
     * 早于 tabs.onUpdated loading，清空会把刚注册的菜单误删。 */
    chrome.tabs.onRemoved.addListener(function (tabId) {
        delete menusByTab[tabId];
    });
})();
