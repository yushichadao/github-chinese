/* popup：查询 content script 注册的菜单，点击后由 background 回传 */
(function () {
    'use strict';

    var list = document.getElementById('menu-list');

    function render(menus, tabId) {
        var ids = Object.keys(menus || {});
        if (!ids.length) return; // 保留 HTML 里的空态提示
        list.innerHTML = '';
        ids.forEach(function (id) {
            var row = document.createElement('div');
            row.className = 'item';
            row.textContent = menus[id];
            row.addEventListener('click', function () {
                chrome.runtime.sendMessage({ __ghcnMenuClick: true, id: id, tabId: tabId });
                window.close();
            });
            list.appendChild(row);
        });
    }

    // 直接读 background 写入的菜单表（比 sendMessage 往返更可靠）
    if (chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(['ghcnMenus', 'ghcnMenuTab'], function (data) {
            render(data.ghcnMenus || {}, data.ghcnMenuTab);
        });
    }
})();
