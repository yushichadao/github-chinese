# 权限与主机权限说明（商店审核用）

扩展的唯一目的：把 GitHub 系列站点的界面文案翻译成中文。所有界面翻译都由内置的本地词典完成，不执行远程代码。

## 权限

| 权限 | 为什么需要 |
| --- | --- |
| `storage` | background 保存当前标签页注册的工具栏菜单表，popup 读取后展示；不保存用户个人数据。 |
| `activeTab` | 用户点击工具栏图标时，允许 popup 向当前 GitHub 标签页的 content script 发送消息（菜单点击回调、开关切换）。 |
| `notifications` | 菜单操作（导出未命中词条、清空记录、切换开关）完成后给用户一条短暂反馈。 |

## 主机权限

| 域名 | 为什么需要 |
| --- | --- |
| `https://github.com/*` | 主站注入翻译脚本，覆盖仓库、议题、拉取请求、Actions、设置、登录与错误页。 |
| `https://docs.github.com/*` | GitHub 官方文档同样是产品界面的一部分，用于补齐中文文档页残留的英文提示与步骤文案。 |
| `https://gist.github.com/*` | Gist 页面的界面翻译。 |
| `https://skills.github.com/*` | GitHub Skills 页面属于同一产品体系，界面文案同样需要翻译。 |
| `https://education.github.com/*` | GitHub Education 页面属于同一产品体系。 |
| `https://www.githubstatus.com/*` | GitHub Status 页面属于同一产品体系，状态文案需要翻译。 |
| `https://fanyi.iflyrec.com/*` | 仅用于可选的“描述翻译”：当用户开启该开关，且仓库简介不在本地词库中时，把该段简介文本发送到讯飞听见公共翻译接口。默认不开启对外发送之外的用途，也不上传账号、Cookie 或浏览历史。 |

## 数据流向说明

- 默认状态：所有替换都在浏览器本地完成，不产生网络请求。
- 开启“描述翻译”后：仅仓库简介（About 描述）中以英文书写的文本会被发送到 `https://fanyi.iflyrec.com/TJHZTranslationService/v2/textAutoTranslation`，返回译文后直接显示，不做二次存储。
- 本地存储：开关状态与未命中词条记录保存在页面 `localStorage`，键名前缀为 `github-chinese-ext:`。用户可通过扩展菜单“清空记录”删除。
- 不包含分析、广告、遥测或远程脚本加载。

隐私政策：https://yushichadao.github.io/github-chinese/privacy-policy.html
| `https://github.blog/*`, `https://cli.github.com/*`, `https://learn.github.com/*`, `https://help.github.com/*`, `https://support.github.com/*`, `https://codeql.github.com/*`, `https://resources.github.com/*`, `https://githubuniverse.com/*`, `https://github.careers/*`, `https://shop.github.com/*` 等 GitHub 官方站点 | 用于补齐这些站点上残留的英文界面文案。 |
