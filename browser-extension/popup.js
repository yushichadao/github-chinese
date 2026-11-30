/* popup：直接向当前标签页的 content script 查询菜单与状态。
 * 不依赖 background 的按 tab 缓存——content script 在 document_start 注册时
 * sender.tab 可能尚未就绪，导致缓存为空、菜单点了没反应。 */
(function () {
    'use strict';

    var list = document.getElementById('menu-list');
    var statusText = document.getElementById('status-text');

    function splitLabel(label) {
        var m = /^(.*?)\s*[：:]\s*(开|关)$/.exec(label || '');
        if (m) return { name: m[1], on: m[2] === '开' };
        return { name: label || '功能', on: null };
    }

    function toggleRow(item, tabId) {
        var row = document.createElement('div');
        row.className = 'item';
        row.setAttribute('role', 'button');
        row.setAttribute('tabindex', '0');
        row.setAttribute('aria-label', item.name + '，当前' + (item.on ? '开启' : '关闭'));

        var main = document.createElement('div');
        main.className = 'item-main';
        var name = document.createElement('span');
        name.className = 'item-name';
        name.textContent = item.name;
        var state = document.createElement('span');
        state.className = 'item-state';
        state.textContent = item.on === null ? '点击执行' : (item.on ? '已开启，点击关闭' : '已关闭，点击开启');
        main.appendChild(name);
        main.appendChild(state);

        var sw = document.createElement('span');
        sw.className = 'switch' + (item.on ? ' on' : '');
        if (item.on === null) sw.style.display = 'none';

        row.appendChild(main);
        row.appendChild(sw);

        var activate = function () {
            chrome.tabs.sendMessage(tabId, { __ghcnMenuClick: true, id: item.id }, function () {
                void chrome.runtime.lastError;
            });
            // 不关闭 popup：等 content script 更新完，再拉一次状态刷新。
            setTimeout(query, 250);
        };
        row.addEventListener('click', activate);
        row.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); }
        });
        return row;
    }

    function render(menus, tab, tabId) {
        var keys = Object.keys(menus || {});
        if (!keys.length) return;
        list.innerHTML = '';
        var host = '当前页面';
        try { host = new URL(tab.url || '').hostname || host; } catch (e) { /* 忽略 */ }
        statusText.textContent = '正在处理 ' + host + '，打开页面即自动汉化';
        keys.forEach(function (id) {
            var item = splitLabel(menus[id]);
            item.id = Number(id);
            list.appendChild(toggleRow(item, tabId));
        });
    }

    function showEmpty(tab) {
        var host = '非支持站点';
        try { host = new URL(tab.url || '').hostname || host; } catch (e) { /* 忽略 */ }
        statusText.textContent = '扩展已启用，' + host + ' 无需汉化';
        list.innerHTML = '<div class="empty">当前页面没有可切换的功能。<br>在 GitHub、Gist、Docs 等页面打开即可使用。</div>';
    }

    function query() {
        chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
            var tab = tabs && tabs[0];
            if (!tab) return;
            chrome.tabs.sendMessage(tab.id, { __ghcnMenuQuery: true }, function (resp) {
                var err = chrome.runtime.lastError;
                if (err || !resp || !resp.menus || !resp.menus.length) {
                    showEmpty(tab);
                    return;
                }
                var menus = {};
                resp.menus.forEach(function (m) { menus[m.id] = m.label; });
                render(menus, tab, tab.id);
            });
        });
    }

    query();
})();
