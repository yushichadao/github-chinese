# 翻译覆盖检查报告

对术语对照版脚本做了多界面、多位置的翻译检查，方法有两层：

1. 全量统计：合并词库全部 289 个页面区块的 static 词典，逐条检查译文。
2. 逐页面抽查：模拟 `buildPageConfig` 的词典合并（public + 页面区块），检查登录、首页、仪表盘、通知、Issue、PR、仓库设置、搜索、市场、Gist、个人主页等界面的关键文案。
3. 浏览器实测：加载全合一脚本，截图确认渲染效果（含页脚、导航下拉等边角位置）。

## 总体结论

| 指标 | 数值 |
| --- | --- |
| 词库总文案键 | 14,875 |
| 含中文译文 | 14,813（99.6%） |
| 纯英文保留 | 46（0.3%） |
| 空译文 | 16（0.1%） |
| 术语表映射 | 131 条，其中词库命中 87 条 |

覆盖率很高，绝大多数界面文案已汉化。纯英文保留的 46 条基本是品牌名和代码标识符（GitHub、Copilot、Actions、Git LFS、GitHub CLI、RAG、CWE、Tab、Wiki 等），属刻意保留；少数是标点归一化（`.` → `。`、`,` → `，`）。

## 术语对照效果

术语按「中文（English）」显示，抽查确认生效：

- Fork → 派生（Fork）
- Star → 标星（Star）
- Issues → 议题（Issues）
- Pull requests → 拉取请求（Pull requests）
- Repositories → 仓库（Repositories）
- Projects → 项目（Projects）
- Packages → 软件包（Packages）
- Settings → 设置（Settings）
- Security → 安全（Security）
- Notifications → 通知（Notifications）

Actions 按上游术语表规定保留英文原样。

## 逐界面抽查结果

| 界面 | 结果 |
| --- | --- |
| 登录 / 认证 | 全部命中：Sign in to GitHub→登录 GitHub、Username or email address→用户名或电子邮箱、Forgot password?→忘记密码？等 |
| 首页 / 营销页 | 全部命中：Enter your email→输入您的邮箱、Sign up for GitHub→注册 GitHub 等 |
| 仪表盘 | 全部命中，含 Copilot 对话、智能体会话相关文案 |
| 通知 | 全部命中，术语对照生效 |
| Issue | 命中良好；术语对照生效 |
| PR | 大部分命中；3 个合并按钮文案缺失（见下） |
| 仓库设置 | 命中良好；Danger Zone→危险区、Delete this repository→删除仓库 |
| 搜索 | 全部命中 |
| 市场 | 全部命中 |
| Gist | 全部命中 |
| 个人主页 / 页脚 | 主体命中；导航下拉若干短语未翻（见下） |

## 发现的问题

### 1. PR 合并按钮文案缺失（上游词库边界）

`Merge pull request`、`Squash and merge`、`Rebase and merge` 三个按钮词库里没有对应 static 条目。脚本靠正则规则兜底，但抽查的 static 层未命中。这是上游词库的既有缺口，非本补丁引入。可通过给 `bilingual-patch.js` 增加词条补上。

### 2. 导航下拉菜单若干短语未翻

`Your profile`、`Your repositories`、`Your projects`、`Your stars`、`Account`、`Public profile`、`Language`、`Watch`（单独出现时）等短短语未命中词库。这些多为 public 区块的动态菜单文案，上游靠其它机制处理，静态词典里没有。

### 3. 术语译法冲突（13 处）

对照补丁值与上游词库/术语表译法不同的地方：

| 术语 | 补丁显示 | 上游 terms.json | 词库原译 | 判断 |
| --- | --- | --- | --- | --- |
| Fork | 派生（Fork） | 复刻 | 复刻 | 用户确认译法，保留 |
| Star | 标星（Star） | 标星 | 星标 | 与 terms.json 一致，保留 |
| Sessions | 会话（Sessions） | 会话 | — | 一致，保留 |
| Active | 活跃（Active） | 活跃 | — | 一致，保留 |
| Profile | 个人信息（Profile） | 个人信息 | 个人资料 | 与 terms.json 一致，保留 |
| Draft | 草稿（Draft） | 草案 | — | 建议改为「草案（Draft）」 |
| Assignee | 负责人（Assignee） | — | 受理人 | 建议改为「受理人（Assignee）」 |
| Revert | 还原（Revert） | — | 回退 | 需确认 |
| Webhook | 网络钩子（Webhook） | — | Web 钩子 | 需确认 |
| README | 项目说明（README） | — | 自述文件 | 需确认 |
| Changelog | 变更日志（Changelog） | — | 更新日志 | 需确认 |
| Board | 看板（Board） | — | 面板 | 需确认 |
| Column | 列（Column） | — | 栏目 | 需确认 |

另：`Fork` = 派生（Fork）但 `Forks` = 复刻（Forks），单复数译法不一致，建议统一。

前 6 项补丁值与上游术语表一致或为用户确认译法，应保留；后 7 项来自用户旧词表，与上游词库冲突，需用户决定是否统一到上游译法。

## 建议

1. 若要补全 PR 合并按钮和下拉菜单短语，在 `bilingual-patch.js` 的 `GH_BILINGUAL_TERMS` 里新增对应键即可（补丁对未命中词库的键同样生效）。
2. 术语冲突第 3 项的后 7 条，建议统一到上游译法以保持一致；但 Fork/Star 等用户确认译法应保留。
3. `Forks` 建议改为「派生（Forks）」与单数统一。

以上问题均不影响脚本运行，属翻译数据层面的完善项。
