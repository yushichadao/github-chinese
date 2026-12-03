/* popup：直接向当前标签页的 content script 查询状态与功能开关。
 * 站点识别只看 URL 主机名，不看菜单是否返回：Docs 官方中文页同样需要重译，
 * 不能因为页面已经是中文就显示“无需汉化”。 */
(function () {
    'use strict';

    var list = document.getElementById('menu-list');
    var statusText = document.getElementById('status-text');
    var masterBox = document.getElementById('master-toggle');
    var masterState = document.getElementById('master-state');
    var masterSwitch = document.getElementById('master-switch');

    var FEATURES = [
        { id: 'enable_RegExp', name: '正则功能' },
        { id: 'enable_transDesc', name: '描述翻译' },
        { id: 'docs_force_en', name: 'Docs 机翻重译' }
    ];

    var SUPPORTED_HOSTS = [
        'github.com', 'docs.github.com', 'skills.github.com', 'gist.github.com',
        'education.github.com', 'www.githubstatus.com', 'learn.github.com',
        'au.githubstatus.com', 'eu.githubstatus.com', 'jp.githubstatus.com',
        'us.githubstatus.com', 'github.blog', 'help.github.com', 'support.github.com',
        'cli.github.com', 'github.community', 'githubuniverse.com', 'github.careers',
        'www.github.careers', 'codeql.github.com', 'resources.github.com',
        'shop.github.com', 'thegithubshop.com', 'githubstatus.com', 'github.co',
        'copilot.github.trust.page', 'ghec.github.trust.page'
    ];

    function getHost(tab) {
        try { return new URL(tab.url || '').hostname || '当前页面'; }
        catch (e) { return '当前页面'; }
    }

    function isSupported(host) {
        return SUPPORTED_HOSTS.indexOf(host.toLowerCase()) !== -1;
    }

    function setStatus(host, masterOn) {
        if (masterOn === false) {
            statusText.textContent = '汉化已关闭，当前显示站点原文';
            return;
        }
        if (host === 'docs.github.com') {
            statusText.textContent = '扩展已启用，正在重译 Docs 官方机翻';
        } else if (isSupported(host)) {
            statusText.textContent = '扩展已启用，正在增强 ' + host + ' 中文显示';
        } else {
            statusText.textContent = '扩展已启用，' + host + ' 无需汉化';
        }
    }

    function renderMaster(on, tabId) {
        masterBox.classList.toggle('off', !on);
        masterSwitch.classList.toggle('on', !!on);
        masterState.textContent = on ? '已开启，点击关闭并显示原文' : '已关闭，点击开启并汉化';
        masterBox.setAttribute('aria-label', '汉化总开关，当前' + (on ? '开启' : '关闭'));

        var activate = function () {
            var next = !on;
            // 立即乐观更新 UI：不依赖后续查询，避免 200ms 查询撞上页面重载拿不到状态、
            // 误回退成“开启”，导致总开关看起来没有关闭态、连续点击失效。
            renderMaster(next, tabId);
            statusText.textContent = next
                ? '正在开启汉化，页面即将刷新……'
                : '正在关闭汉化，页面即将显示原文……';
            chrome.tabs.sendMessage(tabId, {
                __ghcnFeatureToggle: true,
                key: 'ghcn_master',
                value: next
            }, function () {
                void chrome.runtime.lastError;
                // 页面重载由内容脚本的 ghcn-feature-toggle 监听负责，这里只延后刷新一次状态。
                setTimeout(query, 900);
            });
        };
        masterBox.onclick = activate;
        masterBox.onkeydown = function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); }
        };
    }

    function splitLabel(label) {
        var m = /^(.*?)\s*[：:]\s*(开|关)$/.exec(label || '');
        if (m) return { name: m[1], on: m[2] === '开' };
        return { name: label || '功能', on: null };
    }

    function makeRow(item, tabId, activate) {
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

        var fire = function () {
            activate(function () { setTimeout(query, 250); });
        };
        row.addEventListener('click', fire);
        row.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fire(); }
        });
        return row;
    }

    function menuRow(item, tabId) {
        return makeRow(item, tabId, function (done) {
            chrome.tabs.sendMessage(tabId, { __ghcnMenuClick: true, id: item.id }, function () {
                void chrome.runtime.lastError;
                done();
            });
        });
    }

    function featureRow(item, tabId) {
        return makeRow(item, tabId, function (done) {
            var next = !item.on;
            chrome.tabs.sendMessage(tabId, {
                __ghcnFeatureToggle: true,
                key: item.id,
                value: next
            }, function () {
                void chrome.runtime.lastError;
                done();
            });
        });
    }

    function renderFeatures(features, tabId) {
        list.innerHTML = '';
        FEATURES.forEach(function (def) {
            var value = features && Object.prototype.hasOwnProperty.call(features, def.id)
                ? features[def.id] : true;
            list.appendChild(featureRow({ id: def.id, name: def.name, on: !!value }, tabId));
        });
    }

    function renderMasterFromStatus(statusResp) {
        var on = !!(statusResp && statusResp.features && statusResp.features.ghcn_master !== undefined
            ? statusResp.features.ghcn_master : true);
        renderMaster(on, statusResp && statusResp.tabId);
    }

    function renderMenus(menus, tabId) {
        list.innerHTML = '';
        Object.keys(menus).forEach(function (id) {
            var item = splitLabel(menus[id]);
            item.id = Number(id);
            list.appendChild(menuRow(item, tabId));
        });
    }

    function showEmpty(tab) {
        var host = getHost(tab);
        list.innerHTML = '<div class="empty">内容脚本正在加载，刷新页面后即可使用开关。<br>' +
            'Docs 中英文页都按内地译法重译，不留官方机翻。</div>';
    }

    function query() {
        chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
            var tab = tabs && tabs[0];
            if (!tab) return;
            var host = getHost(tab);

            // 新协议：直接向内容脚本查询功能状态。即使主脚本没有注册菜单，开关也能显示。
            chrome.tabs.sendMessage(tab.id, { __ghcnStatusQuery: true }, function (statusResp) {
                var statusErr = chrome.runtime.lastError;
                if (!statusErr && statusResp && statusResp.features) {
                    var masterOn = statusResp.features.ghcn_master !== undefined
                        ? !!statusResp.features.ghcn_master : true;
                    setStatus(host, masterOn);
                    renderMaster(masterOn, tab.id);
                    renderFeatures(statusResp.features, tab.id);
                    return;
                }

                // 查询失败（内容脚本尚未注入或页面重载中）：不猜成开启，
                // 直接读取 localStorage 里的总开关值，保持与勾选态一致。
                var stored = window.localStorage.getItem('github-chinese-ext:ghcn_master');
                var masterOn = stored === null ? true : stored === 'true';
                setStatus(host, masterOn);
                renderMaster(masterOn, tab.id);
                chrome.tabs.sendMessage(tab.id, { __ghcnMenuQuery: true }, function (resp) {
                    var err = chrome.runtime.lastError;
                    if (err || !resp || !resp.menus || !resp.menus.length) {
                        showEmpty(tab);
                        return;
                    }
                    var menus = {};
                    resp.menus.forEach(function (m) { menus[m.id] = m.label; });
                    renderMenus(menus, tab.id);
                });
            });
        });
    }

    query();
})();
