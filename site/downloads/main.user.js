// ==UserScript==
// @name         GitHub中文化增强版
// @namespace    https://github.com/yushichadao/github-chinese
// @description  以英文为可信源，按内地译法增强 GitHub 全站与 Docs 的简体中文显示；保留品牌名、代码标识符与路径。基于开源成果深度改造。
// @copyright    2021, 沙漠之子 (https://maboloshi.github.io/Blog)；改造与新增部分 Copyright (c) 2026 yushichadao
// @icon         https://github.githubassets.com/pinned-octocat.svg
// @version      1.9.6.1-zhcn-3
// @author       yushichadao（基于沙漠之子 / 楼教主的开源成果深度改造）
// @license      GPL-3.0
// @match        https://github.com/*
// @match        https://githubstatus.com/*
// @match        https://github.co/*
// @match        https://copilot.github.trust.page/*
// @match        https://ghec.github.trust.page/*
// @match        https://learn.github.com/*
// @match        https://au.githubstatus.com/*
// @match        https://eu.githubstatus.com/*
// @match        https://jp.githubstatus.com/*
// @match        https://us.githubstatus.com/*
// @match        https://github.blog/*
// @match        https://help.github.com/*
// @match        https://support.github.com/*
// @match        https://cli.github.com/*
// @match        https://github.community/*
// @match        https://githubuniverse.com/*
// @match        https://github.careers/*
// @match        https://www.github.careers/*
// @match        https://codeql.github.com/*
// @match        https://resources.github.com/*
// @match        https://shop.github.com/*
// @match        https://thegithubshop.com/*
// @match        https://docs.github.com/*
// @match        https://skills.github.com/*
// @match        https://gist.github.com/*
// @match        https://education.github.com/*
// @match        https://www.githubstatus.com/*
// @require      https://raw.githubusercontent.com/yushichadao/github-chinese/main/locals.js?v1.9.6.1
// @run-at       document-start
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @grant        GM_notification
// @connect      fanyi.iflyrec.com
// @supportURL   https://github.com/maboloshi/github-chinese/issues
// ==/UserScript==

(function (window, document, undefined) {
    'use strict';

    /* ======================= 译法覆盖补丁（Fork 新增） =======================
     * 用 GH_BILINGUAL_TERMS 覆盖命中键的译文，统一为内地译法并补全漏翻：
     * 例如 Star → 星标、Fork → 派生、Assignee → 负责人。
     * 只覆盖词库里已有键的译文；新增键仍由词库本身提供。
     * ==================================================================== */
    function applyTermContrast(dict) {
        var T = (typeof GH_BILINGUAL_TERMS !== 'undefined') ? GH_BILINGUAL_TERMS : null;
        if (!T) return dict;
        var out = {};
        for (var k in dict) {
            if (!Object.prototype.hasOwnProperty.call(dict, k)) continue;
            var v = dict[k];
            out[k] = (typeof v === 'string' && T[k] !== undefined) ? T[k] : v;
        }
        // 补丁中词库缺失的键也注入，用于补齐上游未翻译的界面文案
        for (var k2 in T) {
            if (!Object.prototype.hasOwnProperty.call(T, k2)) continue;
            if (!Object.prototype.hasOwnProperty.call(out, k2)) out[k2] = T[k2];
        }
        return out;
    }

/* ===== 语境识别模块 BEGIN ===== */
    /* 语境感知消歧：同一原文按 DOM 环境选译法。
     * 词条来自 _test/语境词条_试点.json，译文由 AI 逐条判断。
     * 本模块只负责识别环境并选值，不生成译文。
     * 优先级：语境整句 > 整句 staticDict > 语境裸词 > 正则。
     */
    const GH_CONTEXT_TERMS = {
  "_说明": "语境感知消歧试点词条。每条 value 由 AI 逐条判断写出，非脚本生成。parent/ancestor/near/path/attr/self/attrs/section/heading/tableHead/link/button/form/chain/pageType 以及 require/exclude 是识别条件（正则源码字符串），只负责选译法，不生成译文。硬原则：面向中国用户，禁止歧义。每个多义词必须有一条无条件默认译法，且默认值必须通顺、读得懂；绝不允许回退到会读不通的裸词值；虚词和不通顺的裸键不接入本模块。匹配顺序：按条件强度选最精确译法 > 无条件默认 > 裸词库。",
  "We": {
    "note": "规则总表二.9 点名。歧义高危：日历表头是周三（日一二三四五六），确认弹窗是第一人称“我们”。默认必须是“我们”——“三 will not 设置重定向”读不通，属禁止的歧义；星期表头靠强条件命中“三”。",
    "variants": [
      {
        "value": "三",
        "near": "\\b(Su|Mo|Tu|We|Th|Fr|Sa)\\b.*\\b(Su|Mo|Tu|We|Th|Fr|Sa)\\b",
        "note": "near 含完整星期缩写序列（日一二三四五六表头），命中周三"
      },
      {
        "value": "三",
        "parent": "^(th|td)$",
        "near": "\\b(Su|Mo|Tu|We|Th|Fr|Sa)\\b",
        "note": "日历单元格，父元素是 th/td 且含星期缩写"
      },
      {
        "value": "我们",
        "note": "无条件默认：第一人称，任何未识别为日历的语境都读得通，杜绝“三 will not”"
      }
    ]
  },
  "checkout": {
    "note": "清单第 2 组。git 检出与商店结账。默认“检出”在 GitHub 主语境通顺，商店靠 near/path 命中“结账”。",
    "variants": [
      {
        "value": "结账",
        "near": "\\b(shipping|cart|price|purchase|order|subtotal|payment|billing)\\b",
        "note": "商店结账语境"
      },
      {
        "value": "结账",
        "attr": "aria-label|title",
        "path": "/marketplace|/sponsors|/billing",
        "note": "商店页提示文案"
      },
      {
        "value": "检出",
        "note": "无条件默认：GitHub 主语境是 git 检出"
      }
    ]
  },
  "Checkout now": {
    "note": "清单第 2 组，商店语境整句。",
    "variants": [
      {
        "value": "立即结账",
        "note": "商店按钮"
      }
    ]
  },
  "Release notes": {
    "note": "清单第 3 组。大小写两版统一。",
    "variants": [
      {
        "value": "发行说明",
        "note": "统一译法"
      }
    ]
  },
  "Release Notes": {
    "note": "清单第 3 组。大小写两版统一。",
    "variants": [
      {
        "value": "发行说明",
        "note": "统一译法"
      }
    ]
  },
  "Immutable releases": {
    "note": "清单第 3 组。releases 按全库口径为发行版。",
    "variants": [
      {
        "value": "不可变发行版",
        "note": "GitHub 产品术语"
      }
    ]
  },
  "Release and Indemnification": {
    "note": "清单第 3 组，法律条款语境。",
    "variants": [
      {
        "value": "免责与赔偿",
        "note": "法律条款标题"
      }
    ]
  },
  "head branch": {
    "note": "清单第 5 组。与 Copy head branch name 的“头部分支”统一。",
    "variants": [
      {
        "value": "头部分支",
        "note": "git 语境"
      }
    ]
  },
  "detached HEAD": {
    "note": "清单第 5 组。git 术语，按通行译法。",
    "variants": [
      {
        "value": "分离头指针",
        "note": "git 术语"
      }
    ]
  },
  "Head of Engineering": {
    "note": "清单第 5 组，人物头衔语境，不能套 git 译法。",
    "variants": [
      {
        "value": "工程负责人",
        "note": "人物头衔"
      }
    ]
  },
  "Head of Social Impact": {
    "note": "清单第 5 组，人物头衔语境。",
    "variants": [
      {
        "value": "社会影响力负责人",
        "note": "人物头衔"
      }
    ]
  },
  "Roadmap stages": {
    "note": "清单第 6 组，路线图阶段语境。",
    "variants": [
      {
        "value": "路线图阶段",
        "note": "路线图导航"
      }
    ]
  },
  "By Stage": {
    "note": "清单第 6 组，导航项。",
    "variants": [
      {
        "value": "按阶段",
        "note": "筛选/导航"
      }
    ]
  },
  "Shipping calculated at checkout.": {
    "note": "清单第 2 组，之前漏译。",
    "variants": [
      {
        "value": "运费在结账时计算。",
        "note": "商店结账说明"
      }
    ]
  },
  "Follow issues and pull requests to see how projects evolve": {
    "note": "清单第 4 组，之前漏译，社交关注语境。",
    "variants": [
      {
        "value": "关注议题和拉取请求，了解项目的演进。",
        "note": "社交关注"
      }
    ]
  },
  "Primary": {
    "note": "规则总表二.9 点名。账单联系人“主要”与外观设置“主色”。默认“主要”读得通。",
    "variants": [
      {
        "value": "主色",
        "near": "\\b(color|theme|appearance|background|accent)\\b",
        "note": "外观设置"
      },
      {
        "value": "主要",
        "note": "无条件默认：账单联系人等，读得通"
      }
    ]
  },
  "profile": {
    "note": "规则总表二.9 点名。个人资料/简介/配置文件。默认“个人资料”通顺。",
    "variants": [
      {
        "value": "配置文件",
        "near": "\\b(config|yaml|yml|file|json|toml|editorconfig)\\b",
        "note": "配置文件语境"
      },
      {
        "value": "简介",
        "attr": "alt|title",
        "near": "\\b(avatar|image|picture)\\b",
        "note": "头像说明"
      },
      {
        "value": "个人资料",
        "note": "无条件默认：社交语境，读得通"
      }
    ]
  },
  "session": {
    "note": "规则总表二.9 点名。会话与任务。默认“会话”通顺。",
    "variants": [
      {
        "value": "任务",
        "near": "\\b(agent|coding|copilot|cloud|workspace)\\b",
        "note": "Copilot 智能体任务"
      },
      {
        "value": "会话",
        "note": "无条件默认：登录会话，读得通"
      }
    ]
  },
  "usage": {
    "note": "规则总表二.9 点名。用量与使用。默认“使用”通顺。",
    "variants": [
      {
        "value": "用量",
        "near": "\\b(billing|quota|limit|meter|charge|cost|month|allowance|plan)\\b",
        "note": "计费用量"
      },
      {
        "value": "使用",
        "note": "无条件默认：普通名词，读得通"
      }
    ]
  },
  "Open": {
    "note": "词库冲突词。打开/开放/已打开。默认“打开”（动作）在按钮语境通顺。",
    "variants": [
      {
        "value": "已打开",
        "near": "\\b(reopened|closed|state|status)\\b",
        "note": "议题状态"
      },
      {
        "value": "开放",
        "near": "\\b(source|data|access|api|platform|community)\\b",
        "note": "开放/开源语境"
      },
      {
        "value": "打开",
        "note": "无条件默认：按钮动作，读得通"
      }
    ]
  },
  "Active": {
    "note": "词库冲突词。活跃/进行中/已启用。默认“活跃”通顺。",
    "variants": [
      {
        "value": "活跃",
        "near": "\\b(user|member|contributor|community|stargazer)\\b",
        "note": "用户活跃度"
      },
      {
        "value": "进行中",
        "near": "\\b(workflow|run|job|status|process|task)\\b",
        "note": "运行状态"
      },
      {
        "value": "已启用",
        "near": "\\b(setting|toggle|enabled|disabled|flag)\\b",
        "note": "开关状态"
      },
      {
        "value": "活跃",
        "note": "无条件默认：读得通"
      }
    ]
  },
  "Write": {
    "note": "词库冲突词。可写/撰写/编辑。默认“撰写”（动作）通顺。",
    "variants": [
      {
        "value": "可写",
        "near": "\\b(read|permission|access|role)\\b",
        "note": "权限语境"
      },
      {
        "value": "撰写",
        "near": "\\b(release|notes|post|article|comment)\\b",
        "note": "写作动作"
      },
      {
        "value": "撰写",
        "note": "无条件默认：动作，读得通"
      }
    ]
  },
  "public": {
    "note": "词库冲突词。公开与公共。默认“公开”（GitHub 仓库可见性主语境）通顺。",
    "variants": [
      {
        "value": "公开",
        "near": "\\b(repository|repo|project|gist|package|visibility)\\b",
        "note": "仓库可见性"
      },
      {
        "value": "公共",
        "near": "\\b(roadmap|service|benefit|good|interest)\\b",
        "note": "公共事务语境"
      },
      {
        "value": "公开",
        "note": "无条件默认：仓库可见性，读得通"
      }
    ]
  },
  "Try again": {
    "note": "第二批冲突词。导出显示五种译法，其中“请上传”只在公共区出现且不适合裸键。默认“重试”读得通。",
    "variants": [
      {
        "value": "请重试",
        "path": "/settings/security|/session|/login|/logout|/password_reset",
        "note": "安全、登录、会话失败语境"
      },
      {
        "value": "请尝试",
        "path": "/releases|/tags",
        "note": "发行版与标签页的空状态提示"
      },
      {
        "value": "重试",
        "note": "无条件默认：按钮动作，读得通"
      }
    ]
  },
  "Alphabetical": {
    "note": "第二批冲突词。排序方式标签。默认“按字母顺序”通顺。",
    "variants": [
      {
        "value": "A-Z",
        "path": "/marketplace",
        "note": "市场页排序标签，沿用原口径"
      },
      {
        "value": "按字母顺序",
        "note": "无条件默认：界面排序项，读得通"
      }
    ]
  },
  "assigned": {
    "note": "第二批冲突词。过去式分词，默认“已分配”通顺；“分配给”要接后文 to 才通顺。",
    "variants": [
      {
        "value": "分配给",
        "near": "\\bassigned\\s+to\\b",
        "note": "后面接被分配对象"
      },
      {
        "value": "已分配",
        "note": "无条件默认：状态描述，读得通"
      }
    ]
  },
  "closed": {
    "note": "第二批冲突词。状态与动作混用，默认“已关闭”通顺。",
    "variants": [
      {
        "value": "关闭于",
        "near": "\\b(on|at)\\b.*\\b\\d{4}\\b",
        "note": "后接日期的关闭时间线"
      },
      {
        "value": "已关闭",
        "note": "无条件默认：议题/拉取请求/里程碑状态，读得通"
      }
    ]
  },
  "commits": {
    "note": "第二批冲突词。提交名词与量词混用，默认“提交”通顺。",
    "variants": [
      {
        "value": "个提交",
        "path": "/pull",
        "near": "\\b\\d+\\s+commits?\\b",
        "note": "拉取请求里的数量"
      },
      {
        "value": "次提交",
        "near": "\\b\\d+\\s+commits?\\b",
        "note": "个人主页/树/比较页的数量"
      },
      {
        "value": "提交",
        "note": "无条件默认：git 名词，读得通"
      }
    ]
  },
  "Contributing": {
    "note": "第二批冲突词。贡献指南与贡献行为混用，默认“贡献指南”通顺。",
    "variants": [
      {
        "value": "贡献",
        "path": "/discussions|/community",
        "note": "社区与讨论区的泛称"
      },
      {
        "value": "贡献准则",
        "path": "/compare",
        "note": "比较页的贡献说明"
      },
      {
        "value": "贡献指南",
        "note": "无条件默认：仓库文档链接，读得通"
      }
    ]
  },
  "Deleted": {
    "note": "第二批冲突词。删除状态与动作混用，默认“已删除”通顺。",
    "variants": [
      {
        "value": "删除于",
        "path": "/deleted_repositories",
        "note": "已删除仓库列表带日期"
      },
      {
        "value": "删除",
        "path": "/pull",
        "note": "拉取请求文件状态动作"
      },
      {
        "value": "已删除",
        "note": "无条件默认：状态，读得通"
      }
    ]
  },
  "Name": {
    "note": "第二批冲突词。名称、昵称、仓库名混用，默认“名称”通顺。",
    "variants": [
      {
        "value": "昵称",
        "path": "/settings/profile$|/settings$",
        "note": "个人资料显示名，收窄到精确设置页"
      },
      {
        "value": "仓库名",
        "near": "\\b(repo|repository)\\b",
        "note": "新建仓库表单"
      },
      {
        "value": "名称",
        "note": "无条件默认：普通字段标签，读得通"
      }
    ]
  },
  "Note": {
    "note": "第二批冲突词。备注、注意、注释混用，默认“注意”通顺。",
    "variants": [
      {
        "value": "备注",
        "path": "/settings/personal-access-tokens|/settings/tokens",
        "note": "令牌备注字段"
      },
      {
        "value": "注释",
        "near": "\\b(comment|annotation|project)\\b",
        "note": "项目与评论语境"
      },
      {
        "value": "注意",
        "note": "无条件默认：提示语气，读得通"
      }
    ]
  },
  "Order": {
    "note": "第二批冲突词。排序字段名，默认“排序顺序”通顺。",
    "variants": [
      {
        "value": "排序方式",
        "path": "/orgs/people|/orgs/outside-collaborators|/orgs/pending_collaborators",
        "note": "组织人员页排序方式"
      },
      {
        "value": "排序顺序",
        "note": "无条件默认：列表排序选项，读得通"
      }
    ]
  },
  "Secret": {
    "note": "第二批冲突词。GitHub 功能统一“机密”，密钥是密码学本义，私密是可见性。默认“机密”。",
    "variants": [
      {
        "value": "密钥",
        "path": "/settings/apps|/orgs/settings/apps",
        "note": "OAuth 应用客户端密钥"
      },
      {
        "value": "私密",
        "path": "/gist|/orgs/teams|/orgs/new-team",
        "note": "私密 Gist 与团队可见性"
      },
      {
        "value": "机密",
        "note": "无条件默认：GitHub Secrets 功能口径，读得通"
      }
    ]
  },
  "selected": {
    "note": "第二批冲突词。选中状态与数量混用，默认“已选中”通顺。",
    "variants": [
      {
        "value": "个被选中",
        "near": "\\b\\d+\\s+selected\\b",
        "note": "数量在前的条列"
      },
      {
        "value": "已选中",
        "note": "无条件默认：状态，读得通"
      }
    ]
  },
  "Changes requested": {
    "note": "第二批冲突词。整句审查状态。默认“请求更改”通顺。",
    "variants": [
      {
        "value": "已请求更改",
        "path": "/pulls",
        "note": "拉取请求列表状态标签"
      },
      {
        "value": "更改请求",
        "path": "/pull",
        "note": "单个拉取请求标题"
      },
      {
        "value": "请求更改",
        "note": "无条件默认：审查动作，读得通"
      }
    ]
  },
  "Discard changes?": {
    "note": "第二批冲突词。确认弹窗，默认“放弃更改？”通顺。",
    "variants": [
      {
        "value": "是否放弃更改？",
        "path": "/deployments|/actions/metrics",
        "note": "部署与指标页正式确认框"
      },
      {
        "value": "丢弃更改？",
        "path": "/issues|/labels|/pulls",
        "note": "议题与标签页沿用原口径"
      },
      {
        "value": "放弃更改？",
        "note": "无条件默认：通用确认框，读得通"
      }
    ]
  },
  "Filter by": {
    "note": "第二批冲突词。筛选提示，默认“筛选”通顺；“使用”不能独立作筛选标签，已排除。",
    "variants": [
      {
        "value": "筛选条件",
        "path": "/pull",
        "note": "单个拉取请求筛选栏"
      },
      {
        "value": "筛选",
        "note": "无条件默认：筛选控件标签，读得通"
      }
    ]
  },
  "New": {
    "note": "第二批冲突词。新建按钮与“新”形容词混用，默认“新建”通顺。",
    "variants": [
      {
        "value": "创建",
        "path": "/issues|/labels|/pulls|/pull",
        "note": "议题、标签、拉取请求创建动作"
      },
      {
        "value": "新",
        "near": "what(?:'|’)s|latest|recent",
        "note": "What's New / 最新内容标题，不能套按钮动作"
      },
      {
        "value": "新建",
        "note": "无条件默认：按钮动作，读得通"
      }
    ]
  },
  "On": {
    "note": "第二批冲突词。开关状态与介词混用，默认“开启”通顺。",
    "variants": [
      {
        "value": "启用",
        "path": "/settings/emails",
        "note": "邮件设置开关"
      },
      {
        "value": "在",
        "path": "/pulse",
        "note": "脉冲页时间介词"
      },
      {
        "value": "在",
        "near": "\\b(on|at)\\b.*\\b\\d{4}\\b",
        "note": "日期语境的时间介词，不限页面"
      },
      {
        "value": "开启",
        "note": "无条件默认：开关状态，读得通"
      }
    ]
  },
  "here": {
    "note": "第二批冲突词。链接文字与下载提示混用，默认“这里”通顺。",
    "variants": [
      {
        "value": "下载",
        "near": "\\b(download|invoice|pdf|statement)\\b",
        "note": "账单与发票下载链接"
      },
      {
        "value": "此处",
        "path": "/education",
        "note": "教育页链接文字"
      },
      {
        "value": "这里",
        "note": "无条件默认：链接文字，读得通"
      }
    ]
  },
  "Query": {
    "note": "第二批冲突词。查询与搜索规则混用，默认“查询”通顺。",
    "variants": [
      {
        "value": "规则",
        "path": "/notifications",
        "note": "通知过滤规则"
      },
      {
        "value": "查询",
        "note": "无条件默认：搜索查询，读得通"
      }
    ]
  },
  "Qualifier": {
    "note": "第二批冲突词。搜索限定词与限定条件混用，默认“限定词”通顺。",
    "variants": [
      {
        "value": "条件",
        "path": "/attestations",
        "note": "证明条件"
      },
      {
        "value": "限定",
        "path": "/deployments|/security|/actions/metrics",
        "note": "部署、安全、指标的限定项"
      },
      {
        "value": "限定词",
        "note": "无条件默认：GitHub 搜索限定词，读得通"
      }
    ]
  }
};

    /* 从翻译目标反推承载元素：
     * target 可能是文本节点（node['data']）、元素（node.title）或 dataset 对象。
     */
    function resolveHostElement(target) {
        if (!target) return null;
        if (target.nodeType === Node.TEXT_NODE) return target.parentElement || null;
        if (target.nodeType === Node.ELEMENT_NODE) return target;
        // dataset 对象：Element.dataset 没有反向指针，靠调用点显式传入时不在此处理
        return null;
    }

    /* 环境判断辅助：只读 DOM 结构与属性，不生成任何译文。 */
    function contextAttr(node, name) {
        if (!node || typeof node.getAttribute !== 'function') return '';
        try { return String(node.getAttribute(name) || '').trim(); }
        catch (e) { return ''; }
    }
    function contextText(node, cap) {
        if (!node) return '';
        let t = '';
        try {
            t = (node.nodeType === Node.TEXT_NODE)
                ? String(node.nodeValue || node.data || '')
                : String(node.textContent || '');
        } catch (e) { t = ''; }
        t = t.replace(/\s+/g, ' ').trim();
        return (cap && t.length > cap) ? t.slice(0, cap) : t;
    }
    function contextChain(host, depth) {
        const out = [];
        let n = host;
        let i = 0;
        const max = depth || 5;
        while (n && n.nodeType === Node.ELEMENT_NODE && i < max) {
            out.push(n);
            n = n.parentElement;
            i += 1;
        }
        return out;
    }
    function contextAttrs(node, cap) {
        const names = [
            'id', 'role', 'data-testid', 'data-test-selector', 'data-view-component',
            'aria-label', 'aria-labelledby', 'title', 'alt', 'placeholder',
            'name', 'type', 'href', 'action', 'value', 'aria-selected', 'aria-expanded'
        ];
        const out = [];
        for (const name of names) {
            const v = contextAttr(node, name);
            if (v) out.push(name + '=' + v);
        }
        return out.join(' ').slice(0, cap || 200);
    }
    function contextFind(host, predicate, depth) {
        const chain = contextChain(host, depth || 6);
        for (const node of chain) {
            try { if (predicate(node)) return node; }
            catch (e) { /* ignore */ }
        }
        return null;
    }
    function contextSiblingText(anchor, cap) {
        const pieces = [];
        const NODE_CAP = 140;
        const push = (node) => {
            const raw = contextText(node, 0);
            // 超长节点视为正文容器，跳过，避免 README 整体进入 near
            if (raw && raw.length <= 400 && pieces.join(' ').length < cap) {
                pieces.push(raw.slice(0, NODE_CAP));
            }
        };
        let sib = anchor && anchor.previousSibling;
        let n = 0;
        while (sib && n < 4) { push(sib); sib = sib.previousSibling; n += 1; }
        sib = anchor && anchor.nextSibling;
        n = 0;
        while (sib && n < 4) { push(sib); sib = sib.nextSibling; n += 1; }
        return pieces.join(' ').slice(0, cap);
    }

    /* 收集 text 附近的可信环境信号，供同形异义按语境选译：
     * 1) 内联标签会把一句英文切成多个文本节点，"We" 常独占一个节点；
     *    near 从真实文本节点向左右取兄弟，再补链上容器短文本。
     * 2) self/chain/attrs 记录承载元素和多层祖先的标签、角色、data-testid。
     * 3) section/heading/tableHead/link/button/form 记录页面语义区域。
     * 4) path/pageType 记录 URL 与页面类型。
     * 所有信号都封顶，长正文不灌入；href 仅用于判断，不参与翻译。 */
    function buildContextSignature(text, target, attrName) {
        const isText = !!(target && target.nodeType === Node.TEXT_NODE);
        const host = resolveHostElement(target) || null;
        const sig = {
            text: text,
            parent: '',
            ancestor: '',
            near: '',
            attr: attrName || '',
            path: (window.location && window.location.pathname) || '',
            pageType: State.pageConfig ? State.pageConfig.currentPageType : '',
            self: '',
            attrs: '',
            section: '',
            heading: '',
            tableHead: '',
            link: '',
            button: '',
            form: '',
            chain: ''
        };
        if (!host) return sig;

        const chain = contextChain(host, 5);
        sig.parent = (host.tagName || '').toLowerCase();
        sig.self = sig.parent + ' ' + contextAttrs(host, 160);
        sig.chain = chain.map(n => (n.tagName || '').toLowerCase()).join('>').slice(0, 200);
        sig.attrs = chain.map(n => contextAttrs(n, 120)).join(' ').slice(0, 360);
        sig.ancestor = chain.slice(0, 4).map((n, i) => {
            const parts = [];
            const testid = contextAttr(n, 'data-testid');
            const role = contextAttr(n, 'role');
            const cls = (typeof n.className === 'string') ? n.className.trim().replace(/\s+/g, ' ') : '';
            if (testid) parts.push('testid=' + testid);
            if (role) parts.push('role=' + role);
            if (cls) parts.push(cls);
            return parts.length ? ((i === 0 ? 'self' : 'up' + i) + ':' + parts.join(' ')) : '';
        }).filter(Boolean).join(' | ').slice(0, 280);

        const CAP = 320;
        const nearPieces = [];
        const pushNear = (node) => {
            const raw = contextText(node, 0);
            if (raw && raw.length <= 400 && nearPieces.join(' ').length < CAP) {
                nearPieces.push(raw.slice(0, 140));
            }
        };
        pushNear(isText ? target : host);
        const siblingNear = contextSiblingText(isText ? target : host, CAP - nearPieces.join(' ').length);
        if (siblingNear) nearPieces.push(siblingNear);
        // 父容器文本常等于目标+兄弟的拼接；重复采集会让两个 We 被误判成星期表头
        for (const n of chain.slice(0, 4)) {
            const raw = contextText(n, 0);
            const acc = nearPieces.join(' ');
            if (raw && raw.length <= 400 && acc.indexOf(raw) < 0 && acc.length < CAP) {
                nearPieces.push(raw.slice(0, 140));
            }
        }
        sig.near = nearPieces.filter(Boolean).join(' ').slice(0, CAP);

        const sectionNode = contextFind(host, (n) => {
            const tag = (n.tagName || '').toLowerCase();
            return ['main', 'header', 'nav', 'aside', 'footer', 'dialog', 'table',
                'thead', 'tbody', 'tr', 'form', 'button', 'summary'].indexOf(tag) >= 0
                || !!contextAttr(n, 'data-testid') || !!contextAttr(n, 'role')
                || !!contextAttr(n, 'aria-label') || !!contextAttr(n, 'id');
        }, 6);
        if (sectionNode) {
            sig.section = [
                (sectionNode.tagName || '').toLowerCase(),
                contextAttr(sectionNode, 'data-testid'),
                contextAttr(sectionNode, 'role'),
                contextAttr(sectionNode, 'aria-label'),
                contextAttr(sectionNode, 'id')
            ].filter(Boolean).join(' ').slice(0, 220);
        }

        const headingNode = contextFind(host, (n) => {
            const tag = (n.tagName || '').toLowerCase();
            return /^h[1-6]$/.test(tag) || contextAttr(n, 'role') === 'heading';
        }, 8);
        if (headingNode) sig.heading = contextText(headingNode, 160);
        if (!sig.heading) {
            // 常见布局：标题是内容容器的兄弟节点，不在祖先链上
            for (const n of chain.slice(0, 5)) {
                let sib = n.previousSibling;
                let k = 0;
                while (sib && k < 6) {
                    if (sib.nodeType === Node.ELEMENT_NODE) {
                        const tag = (sib.tagName || '').toLowerCase();
                        if (/^h[1-6]$/.test(tag) || contextAttr(sib, 'role') === 'heading') {
                            sig.heading = contextText(sib, 160);
                            break;
                        }
                    }
                    sib = sib.previousSibling;
                    k += 1;
                }
                if (sig.heading) break;
            }
        }

        const table = contextFind(host, (n) => (n.tagName || '').toLowerCase() === 'table', 8);
        if (table) {
            const heads = [];
            try {
                if (table.querySelectorAll) {
                    const all = table.querySelectorAll('th');
                    for (let i = 0; i < all.length && heads.length < 8; i += 1) {
                        const t = contextText(all[i], 60);
                        if (t && heads.indexOf(t) < 0) heads.push(t);
                    }
                }
                const row = contextFind(host, (n) => (n.tagName || '').toLowerCase() === 'tr', 4);
                if (row && row.querySelectorAll) {
                    const rowHeads = row.querySelectorAll('th');
                    for (let i = 0; i < rowHeads.length && heads.length < 10; i += 1) {
                        const t = contextText(rowHeads[i], 60);
                        if (t && heads.indexOf(t) < 0) heads.push(t);
                    }
                }
            } catch (e) { /* ignore */ }
            sig.tableHead = heads.join(' | ').slice(0, 240);
        }

        const linkNode = contextFind(host, (n) => (n.tagName || '').toLowerCase() === 'a', 4);
        if (linkNode) sig.link = (contextText(linkNode, 120) + ' ' + contextAttrs(linkNode, 120)).trim();
        const buttonNode = contextFind(host, (n) => {
            const tag = (n.tagName || '').toLowerCase();
            return tag === 'button' || tag === 'summary' || contextAttr(n, 'role') === 'button';
        }, 4);
        if (buttonNode) sig.button = (contextText(buttonNode, 120) + ' ' + contextAttrs(buttonNode, 120)).trim();
        const formNode = contextFind(host, (n) => (n.tagName || '').toLowerCase() === 'form', 6);
        if (formNode) sig.form = (contextText(formNode, 80) + ' ' + contextAttrs(formNode, 160)).trim();

        return sig;
    }
    /* 条件字段及权重：精确环境优先于泛化文本，防止宽 near 抢掉强条件。
     * 正则均来自词条数据，只做安全包装，不生成译文。 */
    const CONTEXT_FIELD_WEIGHT = {
        path: 8, pageType: 8, section: 6, heading: 6, tableHead: 6,
        attrs: 5, self: 5, link: 5, button: 5, form: 5,
        ancestor: 4, attr: 4, parent: 3, near: 3, chain: 2
    };
    const CONTEXT_FIELDS = Object.keys(CONTEXT_FIELD_WEIGHT);

    function contextVariantMatches(v, sig) {
        const test = (pattern, str) => {
            if (!pattern) return false;
            if (!str) return false;
            try { return new RegExp(pattern, 'i').test(str); }
            catch (e) { return false; }
        };
        for (const field of CONTEXT_FIELDS) {
            if (v[field] && !test(v[field], sig[field])) return false;
        }
        if (Array.isArray(v.require)) {
            for (const req of v.require) {
                if (!req || !req.field) continue;
                const pattern = req.regex || req.pattern;
                if (!pattern) continue;
                const hit = test(pattern, sig[req.field]);
                if (req.not ? hit : !hit) return false;
            }
        }
        if (Array.isArray(v.exclude)) {
            for (const ex of v.exclude) {
                if (!ex || !ex.field) continue;
                const pattern = ex.regex || ex.pattern;
                if (!pattern) continue;
                if (test(pattern, sig[ex.field])) return false;
            }
        }
        return true;
    }

    function contextVariantWeight(v) {
        let w = 0;
        for (const field of CONTEXT_FIELDS) if (v[field]) w += CONTEXT_FIELD_WEIGHT[field];
        if (Array.isArray(v.require)) w += v.require.length * 6;
        if (Array.isArray(v.exclude)) w += v.exclude.length * 4;
        return w;
    }

    /* 按词条选译法：返回译文字符串或 null。
     * 条件强度高的 variant 优先；无条件 variant 是通顺默认，永远兜底。 */
    function pickContextTranslation(text, sig) {
        const entry = GH_CONTEXT_TERMS[text];
        if (!entry || !Array.isArray(entry.variants)) return null;
        let fallback = null;
        let best = null;
        let bestWeight = -1;
        for (const v of entry.variants) {
            if (!v || typeof v.value !== 'string') continue;
            const weight = contextVariantWeight(v);
            if (weight === 0) {
                if (fallback === null) fallback = v.value;
                continue;
            }
            // 同权重保持词条原顺序，避免数据微调导致随机翻转
            if (weight <= bestWeight) continue;
            if (contextVariantMatches(v, sig)) {
                best = v.value;
                bestWeight = weight;
            }
        }
        return best !== null ? best : fallback;
    }
/* ===== 语境识别模块 END ===== */
    /* =========================== 全局配置常量 =========================== */
    const CONFIG = {
        LANG: 'zh-CN', // 默认语言
        DEV: false, // 默认不开启开发者模式
        PAGE_MAP: { // 站点域名 -> 类型映射
            'gist.github.com': 'gist',
            'docs.github.com': 'docs',
            'www.githubstatus.com': 'status',
            'skills.github.com': 'skills',
            'education.github.com': 'education',
            'www.github.careers': 'github',
            'us.githubstatus.com': 'status',
            'jp.githubstatus.com': 'status',
            'eu.githubstatus.com': 'status',
            'au.githubstatus.com': 'status',
        },
        DESC_SELECTORS: { // 简介元素的CSS选择器
            repository: [
                // 登录态是独立的 React 组件，类名形如 SidebarAbout-module_xxxx_description，
                // 不含未登录态的 description__（#811）
                'p[class*="SidebarAbout-module_"][class*="_description"]', // 登录态 React UI（issue #811）
                '[class*="borderGrid__"] p[class*="description__"]', // 未登录/桌面 About 侧栏
            ].join(", "),
            gist: ".gist-content [itemprop='about']"
        },
        OBSERVER_CONFIG: { // MutationObserver配置
            childList: true,
            subtree: true,
            characterData: true,
            attributeFilter: ['value', 'placeholder', 'aria-label', 'title', 'alt', 'data-confirm']
        },
        TRANS_ENGINES: { // 翻译引擎配置
            iflyrec: {
                name: '讯飞听见',
                url: 'https://fanyi.iflyrec.com/text-translate',
                url_api: 'https://fanyi.iflyrec.com/TJHZTranslationService/v2/textAutoTranslation',
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Origin': 'https://fanyi.iflyrec.com'
                },
                getRequestData: (text) => ({
                    from: 2, // 英语
                    to: 1,   // 简体中文
                    type: 1,
                    contents: [{ text: text }]
                }),
                responseIdentifier: 'biz[0]?.sectionResult[0]?.dst', // 翻译结果在响应中的路径
            },
        },
        STYLES: `
            /* 基础样式变量 */
            :root {
                --ghc-primary-color: #1b95e0;
                --ghc-bg-color: #f8f9fa;
                --ghc-border-color: #e1e4e8;
                --ghc-button-bg: #f6f8fa;
            }
            /* 浅色主题样式（默认） */
            .translate-button {
                color: var(--ghc-primary-color);
                font-size: small;
                cursor: pointer;
                margin-top: 5px;
                display: inline-block;
            }
            .translation-result {
                margin-top: 10px;
                padding: 8px;
                border: 1px solid var(--ghc-border-color);
                background-color: var(--ghc-button-bg);
                border-radius: 6px;
            }
            .translation-credit {
                font-size: small;
                color: var(--ghc-primary-color);
            }
            .translation-content {
                margin-top: 5px;
                white-space: pre-wrap;
            }

            /* 暗色主题适配 - 使用 prefers-color-scheme */
            @media (prefers-color-scheme: dark) {
                :root {
                    --ghc-primary-color: #58a6ff;
                    --ghc-bg-color: #0d1117;
                    --ghc-border-color: #30363d;
                    --ghc-button-bg: #21262d;
                }
            }
        `
    };

    /* ======================= Fork: 全量文本治理（非逐句词条补丁） =======================
     * GitHub 官方中文文档自带两类系统性问题，词库整句命中根本覆盖不全：
     *   1) Markdown ** 加粗标记渲染残留，例如 “筛选器”**** 下拉菜单；
     *   2) 沿用港台/旧译法，例如 存储库、受理人。
     * 这里对整页中文文案做全量子串替换，不依赖整句命中词库。
     * 只在含中文的文本上执行；代码块、路径、标识符由调用方排除。
     * ==================================================================== */
    const ZH_GLOBAL_REPLACEMENTS = [
        // Docs 官方简体中文由机翻/AI 生成，以下按英文原文与内地习惯重写。
        // 精确长句在前，通用术语在后，避免短规则先命中后留下半截机翻。
        [/筛选和搜索议题以及拉取请求/g, '筛选和搜索议题与拉取请求'],
        [/若要查找有关存储库\s*GitHub\s*的详细信息，可以筛选、排序和搜索与存储库相关的问题和拉取请求。/g,
            '要查找 GitHub 上某个仓库的详细信息，可以筛选、排序和搜索与该仓库相关的议题和拉取请求。'],
        [/有关存储库\s*GitHub\s*的详细信息/g, 'GitHub 上某个仓库的详细信息'],
        [/与存储库相关的问题和拉取请求/g, '与该仓库相关的议题和拉取请求'],
        [/选择计划(?=[：:])/g, '选择方案'],
        [/Free, Pro, & Team/g, 'Free、Pro 和 Team'],
        [/搜索或询问 Copilot/g, '搜索或向 Copilot 提问'],
        [/为问题生成高级筛选器/g, '为议题构建高级筛选器'],
        [/按问题字段筛选/g, '按议题字段筛选'],
        [/按问题状态筛选/g, '按议题状态筛选'],
        [/问题仪表板/g, '议题仪表板'],
        [/问题列表/g, '议题列表'],
        [/问题页面/g, '议题页'],
        [/问题页/g, '议题页'],
        [/问题和拉取请求/g, '议题和拉取请求'],
        [/问题或拉取请求/g, '议题或拉取请求'],
        [/问题类型/g, '议题类型'],
        [/问题标签/g, '议题标签'],
        [/问题字段/g, '议题字段'],
        [/问题状态/g, '议题状态'],
        [/问题模板/g, '议题模板'],
        [/问题筛选器/g, '议题筛选器'],
        [/问题搜索/g, '议题搜索'],
        [/问题编号/g, '议题编号'],
        [/编辑问题/g, '编辑议题'],
        [/浏览子问题/g, '浏览子议题'],
        [/固定问题/g, '固定议题'],
        [/转移问题/g, '转移议题'],
        [/关闭问题/g, '关闭议题'],
        [/克隆问题/g, '克隆议题'],
        [/转换草稿问题/g, '转换草稿议题'],
        [/活动问题/g, '活动议题'],
        [/审阅中/g, '审查中'],
        [/按问题被关闭的原因/g, '按议题关闭原因'],
        [/已关闭的问题/g, '已关闭的议题'],
        [/打开问题/g, '已打开的议题'],
        [/状态问题/g, '状态的议题'],
        [/的问题的/g, '的议题的'],
        [/的问题(?=$|[，。；：])/g, '的议题'],
        [/查看所有问题\s*&\s*PR/g, '查看所有议题与拉取请求'],
        [/和 PR(?=$|[，。；：])/g, '和拉取请求'],
        [/将\s*PR\s*链接到问题/g, '将拉取请求链接到议题'],
        [/创建问题/g, '创建议题'],
        [/添加子问题/g, '添加子议题'],
        [/分配问题/g, '分配议题'],
        [/筛选问题/g, '筛选议题'],
        [/管理问题/g, '管理议题'],
        [/使用问题/g, '使用议题'],
        [/关于问题/g, '关于议题'],
        [/为问题/g, '为议题'],
        [/过滤议题/g, '筛选议题'],
        [/过滤拉取请求/g, '筛选拉取请求'],
        [/其他阅读材料/g, '延伸阅读'],
        [/被分派人/g, '负责人'],
        [/分派人/g, '分配人'],
        [/受理人/g, '负责人'],
        [/审阅者/g, '审查者'],
        [/单击/g, '点击'],
        [/存储库/g, '仓库'],
        [/“Issues”/g, '“议题”'],
        [/“Pull requests”/g, '“拉取请求”'],
        // 加粗标记渲染残留：只清紧邻中文标点/引号的星号串，
        // 避免误伤代码或数学说明里夹在字母/数字之间的 ** 幂等运算符
        [/([\u201c\u201d\u3001\u3002\uff0c\uff1b\uff1a\uff08\uff09\u4e00-\u9fff])\*{2,}[ \t]*/g, '$1'],
        [/\*{2,}(?=[\u201c\u201d\u3001\u3002\uff0c\uff1b\uff1a\uff08\uff09\u4e00-\u9fff])/g, ''],
        // 通称“你”与“账户”用字：法律文本（site-policy）保留原文措辞，其余页面统一。
        ...(!/^\/[a-z-]+\/site-policy\//i.test(location.pathname) ? [[/您/g, '你'], [/帐户/g, '账户']] : []),
    ];

    /* Docs 持续治理：精确值替换表（原文 → 译文，逐条 AI 判定）。
     * 这是与 20000+ 词库同机制的“变量值替换”：键是出现的原文，值是项目译文，
     * 整句精确命中即换，绝不做子串模糊替换。React 水合重渲染会把译文写回，
     * 所以固定文案必须在观察器里反复补。
     * 表一：英文界面文案（Docs 英文页与 aria-label/title 属性）。
     * 表二：GitHub 官方中文机翻 → 项目译文（Docs 中文页；词库键是英文，无法命中这些中文）。
     * 正则 ZH_GLOBAL_REPLACEMENTS 只兜底无法精确列举的通用规则（您→你、星号等）。 */
    const DOCS_UI_TEXT = {
        'Skip to content': '跳到正文',
        'Docs home': '文档首页',
        'Github Home': 'GitHub 首页',
        'GitHub Docs': 'GitHub 文档',
        'Enterprise Cloud': '企业云',
        'Close': '关闭',
        'Select language: current language is Simplified Chinese': '选择语言：当前语言为简体中文',
        'Configure Copilot': '配置 Copilot',
        'Learn about Copilot': '了解 Copilot',
        'Previous articles': '上一篇文章',
        'Next articles': '下一篇文章',
        'Select API Version': '选择 API 版本',
        'API Version': 'API 版本',
        'Enterprise administrators': '企业管理员',
        'Authentication': '身份验证',
        'Projects': '项目',
        'Issues': '议题',
        'Troubleshooting verification': '验证问题排查',
        'Connect to GitHub using SSH': '使用 SSH 连接到 GitHub',
        'More items': '更多项目',
        // 官方中文机翻 → 项目译文（值取自词库对应英文键的 AI 判定译法）
        '登记': '注册',
        '了解GitHub': '了解 GitHub',
        '了解GitHub Actions': '了解 GitHub Actions',
        '存档帐户和公共存储库': '归档账号与公开仓库',
        '在 GitHub 上写入': '在 GitHub 上撰写',
        '开始你的旅程': '开启你的旅程',
        'Git 基本知识': 'Git 基础',
        '可访问性': '无障碍',
        // 30 页实测补充：Docs 中英混排缺空格、官方机翻用词不一致
        'GitHub Actions快速入门': 'GitHub Actions 快速入门',
        '使用 SSH 连接到GitHub': '使用 SSH 连接到 GitHub',
        '验证疑难解答': '验证问题排查',
        '被排除在 GitHub Copilot code review 的文件': '被排除在 GitHub Copilot 代码审查的文件',
        '在 HTTPS 端口使用 SSH': '使用 SSH 通过 HTTPS 端口连接',
        '找回 SSH 密钥密码': '恢复 SSH 密钥密码',
        '权限被拒绝 (公钥)': '错误：权限被拒绝（公钥）',
        'Code Security': '代码安全',
        'Play animation': '播放动画',
        'Got it': '知道了',
        'Get the latest developer and open source news': '获取最新的开发者和开源资讯'
    };
    const DOCS_UI_REGEX = [
        [/^API Version: ([\d-]+) \(latest\)$/, 'API 版本：$1（最新）'],
        // 仓库/主题页侧栏计数：延迟渲染节点错过一次性遍历，由持续治理补翻
        [/^([\d,.]+[kKmM]?) forks$/, '$1 个派生'],
        [/^([\d,.]+[kKmM]?) stars$/, '$1 个星标'],
        [/^([\d,.]+[kKmM]?) followers$/, '$1 位关注者']
    ];

    /** 返回整句治理译文；不是固定文案就返回 null。 */
    function governUiText(text) {
        if (typeof text !== 'string') return null;
        const t = text.trim();
        if (!t) return null;
        const fixed = DOCS_UI_TEXT[t];
        if (fixed) return text.replace(t, fixed);
        for (const [pattern, replacement] of DOCS_UI_REGEX) {
            const out = t.replace(pattern, replacement);
            if (out !== t) return text.replace(t, out);
        }
        return null;
    }

    /** 快速判断一段中文是否可能需要质量问题治理，避免全页无谓扫描。 */
    const ZH_SANITIZE_HINT = /您|帐户|存储库|受理人|分派人|筛选和搜索议题以及|选择计划|搜索或询问|若要查找有关|与存储库相关的问题|问题(?:和|或|列表|页|字段|状态|类型|标签|仪表板|筛选器|搜索|模板|编号)|创建问题|添加子问题|分配问题|筛选问题|管理问题|使用问题|关于问题|为问题|编辑问题|浏览子问题|固定问题|转移问题|关闭问题|克隆问题|转换草稿问题|活动问题|已关闭的问题|打开问题|状态问题|的问题的|的问题|按问题被关闭|和 PR|审阅中|过滤议题|过滤拉取请求|& PR|其他阅读材料|审阅者|单击|\*{2,}|“Issues”|“Pull requests”/;
    function needsTextSanitize(text) {
        if (typeof text !== 'string') return false;
        if (governUiText(text) !== null) return true;
        return /[\u3400-\u9fff]/.test(text) && ZH_SANITIZE_HINT.test(text);
    }

    function sanitizePageText(text) {
        if (typeof text !== 'string' || !text) return text;
        const governed = governUiText(text);
        if (governed !== null) return governed;
        if (!/[\u3400-\u9fff]/.test(text)) return text;
        let out = text;
        for (const [pattern, replacement] of ZH_GLOBAL_REPLACEMENTS) {
            out = out.replace(pattern, replacement);
        }
        return out;
    }

    /** 代码 / 用户输入里的星号和措辞必须原样保留 */
    function isCodeLikeNode(node) {
        const el = node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement);
        return !!el && !!el.closest?.('pre, code, kbd, samp, textarea, [class*="code-block"], [data-testid="code-view"]');
    }

    /**
     * 判断一段文本是否像路径、文件名、仓库名、作者名或其他标识符。
     * 这类文本属于“名字”而不是界面文案，不能进入词库/正则翻译，
     * 否则 3d-editor、2y、v2h、abc3d 会被时间规则误译成“3 天之前”。
     */
    function looksLikeIdentifierText(text) {
        if (typeof text !== 'string') return false;
        const s = text.trim();
        if (!s || /\s/.test(s)) return false; // 有空格的按界面文案处理
        if (/^https?:\/\//i.test(s) || s.startsWith('/') || s.startsWith('@')) return true;
        if (/^[0-9a-f]{7,40}$/i.test(s)) return true; // 提交 SHA
        if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.*-]+(?:\/[A-Za-z0-9_.*-]+)*$/.test(s)) return true; // owner/repo/path
        if (/^[A-Za-z0-9_.-]+\.(?:js|jsx|mjs|cjs|ts|tsx|json|md|markdown|yml|yaml|html?|css|scss|less|txt|csv|xml|toml|ini|lock|png|jpe?g|gif|svg|webp|ico|pdf|zip|gz|tar|sh|bash|ps1|bat|cmd|go|rs|java|kt|rb|php|c|cc|cpp|h|hpp|cs|swift|sql|vue|svelte|py|ipynb|log|env|gitignore|dockerfile)$/i.test(s)) return true; // 文件名
        if (/^--?[A-Za-z0-9][A-Za-z0-9._-]*$/.test(s)) return true; // --paginate、-v 等 flag
        if (/^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/.test(s)) return true; // ssh-key、gh-pages 等命令/分支 token
        if (/^[A-Za-z_][\w.-]*:[A-Za-z_][\w.-]*$/.test(s)) return true; // key:value 格式
        // 数字紧挨 y/h/d/w/m 的短标识：3d、2y、v2h、5y3m、3d-editor
        if (/^\d+[yhdwm](?:[._-][A-Za-z0-9]+)*$/i.test(s)) return true;
        if (/^[A-Za-z][A-Za-z0-9]*\d+[yhdwm](?:[._-][A-Za-z0-9]+)*$/i.test(s)) return true;
        return false;
    }

    /**
     * 命令行正文整体跳过翻译：命令、子命令、flag、路径都不能被裸词库键或宽泛正则命中。
     * 是否翻译必须看环境，不能按字符串机械替换。
     */
    const CLI_COMMAND_TOKENS = new Set([
        'gh', 'git', 'npm', 'npx', 'yarn', 'pnpm', 'pip', 'pip3', 'pipenv', 'poetry',
        'python', 'python3', 'node', 'deno', 'bun', 'cargo', 'rustc', 'go',
        'docker', 'kubectl', 'helm', 'terraform', 'ansible', 'ansible-playbook',
        'ssh', 'ssh-keygen', 'scp', 'rsync', 'openssl', 'jq', 'yq',
        'psql', 'mysql', 'sqlite3', 'redis-cli', 'mongo', 'mongosh',
        'aws', 'gcloud', 'az', 'vercel', 'netlify', 'heroku',
        'make', 'cmake', 'gradle', 'mvn', 'brew', 'apt', 'apt-get', 'yum', 'dnf', 'pacman',
        'systemctl', 'journalctl', 'tar', 'unzip', 'zip', 'gzip',
        'chmod', 'chown', 'chgrp', 'sudo'
    ]);

    function looksLikeCommandText(text) {
        if (typeof text !== 'string') return false;
        const s = text.trim();
        if (!s) return false;
        // 带 shell 提示符的一律是命令正文
        if (/^(?:\$+|>)\s+/.test(s)) return true;
        const m = /^(?:sudo\s+)?([a-z][a-z0-9_-]*)\b/.exec(s);
        if (!m) return false;
        const cmd = m[1];
        if (CLI_COMMAND_TOKENS.has(cmd)) return true;
        // 含义容易被 UI 文案复用的词，只有带 flag、路径或赋值时才当命令
        if (/^(?:run|open|set|echo|find|cat|ls|cd|rm|cp|mv|touch|export|test|source|call|start)\b/.test(cmd) &&
            /(?:\s--?[A-Za-z0-9]|[\/=]|\/)/.test(s)) return true;
        return false;
    }

    /**
     * Docs 语言策略：不强制跳转。中英文文档一律就地由插件译文呈现。
     * GitHub 会按账号语言偏好把 /en/ 重定向到 /zh/，强行跳转无法稳定生效，
     * 因此改为对当前页面（含官方中文机翻）持续重译，官方机翻不保留。
     * 保留函数体只为兼容旧调用点，默认不执行任何跳转。
     */
    function ensureEnglishDocsSource() {
        return;
    }

    /* =========================== 状态管理器 =========================== */
    const State = {
        // 功能开关
        featureSet: {
            ghcn_master: GM_getValue("ghcn_master", true),
            enable_RegExp: GM_getValue("enable_RegExp", true),
            enable_transDesc: GM_getValue("enable_transDesc", true),
            enable_missedTerms: GM_getValue("enable_missedTerms", false),
            enable_onurlchange: false,
            docs_force_en: GM_getValue("docs_force_en", true),
        },

        // 当前运行时状态
        pageConfig: null,        // 当前页面配置（null 表示无有效页面）
        currentURL: window.location.href, // 当前页面URL
        transEngine: 'iflyrec',  // 当前翻译引擎
        mutationObserver: null,  // DOM变化观察器
        observedBody: null,      // 当前观察的页面主体
        visitAction: null,       // 当前 Turbo 访问动作：advance / replace / restore
        idleSweep: null,         // 恢复访问时的空闲补扫句柄
        urlChangeHandler: null,  // 存储URL变化处理器
        dynamicMenus: {},        // 动态菜单ID记录
        pendingMutations: [],    // 一帧内攒下的 mutation 记录
        mutationFlush: null,     // 已排期的批次处理句柄
        lastTraversal: null,     // 最近一次全量遍历的 {url, body}，避免同一次载入遍历两遍
    };

    /* =========================== 安全检查 =========================== */

    /**
     * 检查词库文件是否加载 — 未加载则抛出错误阻止继续执行
     */
    function checkI18NLoaded() {
        if (typeof I18N === 'undefined') {
            alert('GitHub 汉化插件：词库文件 locals.js 未加载，脚本无法运行！');
            throw new Error('[GitHub 中文化插件] 词库文件 locals.js 未加载');
        }
    }

    /**
     * 错误边界 — 包装函数，捕获异常避免阻断页面正常使用
     * @param {Function} fn - 要执行的函数
     * @param {string} label - 错误标签
     * @returns {Function} 包装后的函数
     */
    function safe(fn, label) {
        return function (...args) {
            try {
                return fn.apply(this, args);
            } catch (e) {
                console.error(`[GitHub 中文化插件] ${label} 出错:`, e);
            }
        };
    }

    /* =========================== 初始化入口 =========================== */
    /**
     * GitHub Docs 是 Next.js + React 水合页面。任何在水合完成前发生的
     * textContent / nodeValue / lang 写入都会被 React 视为服务端 HTML 与
     * 客户端树不一致，触发 Minified React error #418，随后 React 重新渲染
     * 会把我们的译文写回原文，表现为“Docs 页功能完全失效”。
     * 所以 Docs 页必须先等 #__next 挂上 __reactContainer$ 且首个 h1/main
     * 挂上 __reactFiber$，再启动任何 DOM 写入。
     */
    function isDocsHydrated() {
        if (location.hostname !== 'docs.github.com') return true;
        // 新版 Docs 的 React 内部属性名随版本变化（__reactContainer$ / __reactFiber$
        // 不保证存在），强依赖这些私有属性会让检测永远失败、翻译迟迟不启动。
        // 页面主体（main/h1/#__next）已渲染即可启动；setupTextSanitizer 的持续
        // Observer 会在 React 写回后反复补译文，保证最终一致。
        const probe = document.querySelector('main') || document.querySelector('h1')
            || document.getElementById('__next');
        return !!probe;
    }

    /** 等 Docs 主体渲染完成；短兜底，避免极端情况下永远不启动翻译。 */
    function whenDocsReady(callback) {
        if (location.hostname !== 'docs.github.com') { callback(); return; }
        if (isDocsHydrated()) { callback(); return; }
        let attempts = 0;
        const timer = setInterval(() => {
            attempts += 1;
            if (isDocsHydrated() || attempts >= 30) { // 3 秒兜底，原 15 秒后端标签页节流会放大到分钟级
                clearInterval(timer);
                callback();
            }
        }, 100);
    }

    function startDomWork() {
        setupTextSanitizer(); // 独立兜底：React 重渲染后继续清星号/旧译法
        initLangEnv();
        injectStyles();
        setupMenuCommands();
        watchReactCommits();
        setupInitTrans();
        setupUrlChangeListener();
        setupTurboEvents();
    }

    function init() {
        ensureEnglishDocsSource(); // 不强制跳，Docs 中英文页就地重译、不留官方机翻
        checkI18NLoaded();
        setupPopupFeatureListener(); // 纯消息监听，先挂上，popup 不会显示“正在加载”
        setupMasterMenu(); // 总开关菜单独立于汉化流程注册，关闭后仍能重新开启
        // 总开关关闭：不启动任何 DOM 写入，页面保持站点原文。
        // 开关的每次切换都由监听器触发 reload，所以下次载入会读到最新值。
        if (!State.featureSet.ghcn_master) {
            console.log('[GitHub 中文化增强版] 总开关已关闭，本页不汉化');
            return;
        }
        // Docs 与主站共用启动路径：setupTextSanitizer 自带持续扫描 + MutationObserver，
        // React 水合写回后会被反复补齐。原先的 whenDocsReady 依赖私有 fiber 属性，
        // 在改版 Docs 上检测失效、把启动推迟到超时兜底，导致译文迟迟不出现。
        startDomWork();
    }

    /**
     * Fork: 独立的全量文本清理兜底。
     * GitHub Docs 用 React 水合，正文可能在翻译遍历之后才渲染，或水合时把已改文本写回。
     * 这个 Observer 只盯着“含星号/旧译法的中文文本节点”，清理后即静默，不影响翻译流程，
     * 也不与 React  hydration 竞争（挂在一个离屏节点上，不观察整棵 body 的样式/结构变化）。
     */
    function setupTextSanitizer() {
        const needsClean = needsTextSanitize;

        const cleanTree = root => {
            if (!root) return;
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            let node;
            while ((node = walker.nextNode())) {
                if (isCodeLikeNode(node)) continue;
                if (!needsClean(node.nodeValue)) continue;
                const cleaned = sanitizePageText(node.nodeValue);
                if (cleaned !== node.nodeValue) node.nodeValue = cleaned;
            }
            cleanCountText(root);
        };

        // 计数文案（N forks / N stars / N followers）常被 React 拆成「数字」与「单位」
        // 两个文本节点，逐个查正则都命不中；带 href 的计数链接还可能走标识符保护被跳过。
        // 这里按元素把文本节点合并后精确治理，命中即写回单一文本节点，不依赖单节点结构。
        const COUNT_TEXT = /^([\d,.]+[kKmM]?) (forks|stars|followers)$/;
        const cleanCountText = (root) => {
            if (!root || typeof root.querySelectorAll !== 'function') return 0;
            let handled = 0;
            const elements = [root, ...root.querySelectorAll('a,span')];
            for (const el of elements) {
                const texts = [];
                const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
                let t;
                while ((t = walker.nextNode())) {
                    let p = t.parentElement;
                    let inSvg = false;
                    while (p && p !== el) {
                        if (p.tagName && p.tagName.toLowerCase() === 'svg') { inSvg = true; break; }
                        p = p.parentElement;
                    }
                    if (!inSvg && t.nodeValue && t.nodeValue.trim()) texts.push(t);
                }
                if (!texts.length) continue;
                const full = texts.map(n => n.nodeValue).join('').replace(/\s+/g, ' ').trim();
                if (!COUNT_TEXT.test(full)) continue;
                const governed = governUiText(full);
                if (!governed || governed === full) continue;
                texts[0].nodeValue = governed;
                for (let i = 1; i < texts.length; i += 1) texts[i].nodeValue = '';
                handled += 1;
            }
            return handled;
        };

        // Docs 的 Close / Select language 等文案常写在属性里，React 重渲染同样会写回。
        const GOVERN_ATTRS = ['aria-label', 'title', 'alt', 'placeholder'];
        const cleanAttrs = (root) => {
            if (!root || typeof root.querySelectorAll !== 'function') return 0;
            if (location.hostname !== 'docs.github.com') return 0;
            let count = 0;
            const nodes = [root, ...root.querySelectorAll('[aria-label],[title],[alt],[placeholder]')];
            for (const el of nodes) {
                if (!el.getAttribute) continue;
                for (const name of GOVERN_ATTRS) {
                    const value = el.getAttribute(name);
                    if (!value || !needsClean(value)) continue;
                    const cleaned = sanitizePageText(value);
                    if (cleaned !== value) { el.setAttribute(name, cleaned); count += 1; }
                }
            }
            return count;
        };

        const scanBody = () => {
            if (!document.body) return 0;
            let count = 0;
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            let node;
            while ((node = walker.nextNode())) {
                if (!needsClean(node.nodeValue)) continue;
                count += 1;
                if (isCodeLikeNode(node)) continue;
                const cleaned = sanitizePageText(node.nodeValue);
                if (cleaned !== node.nodeValue) node.nodeValue = cleaned;
            }
            return count + cleanCountText(document.body) + cleanAttrs(document.body);
        };
        // 持续扫描到稳定：React 水合可能远晚于 load，固定延时兜不住。
        // 连续若干轮没有新残留即停止，上限 40 秒，避免常驻开销。
        let stableRounds = 0;
        let elapsed = 0;
        const timer = setInterval(() => {
            elapsed += 300;
            if (scanBody() === 0) stableRounds += 1;
            else stableRounds = 0;
            if (stableRounds >= 20 || elapsed >= 60000) clearInterval(timer);
        }, 300);
        window.addEventListener('load', () => scanBody(), { once: true });

        const observer = new MutationObserver(muts => {
            for (const m of muts) {
                if (m.type === 'characterData') {
                    if (needsClean(m.target.nodeValue)) cleanTree(m.target.parentElement);
                } else if (m.type === 'attributes') {
                    const el = m.target;
                    const value = el.getAttribute && el.getAttribute(m.attributeName);
                    if (value && needsClean(value)) {
                        const cleaned = sanitizePageText(value);
                        if (cleaned !== value) el.setAttribute(m.attributeName, cleaned);
                    }
                } else {
                    for (const n of m.addedNodes) {
                        if (n.nodeType === Node.TEXT_NODE) {
                            if (needsClean(n.nodeValue) && n.parentElement) cleanTree(n.parentElement);
                        } else if (n.nodeType === Node.ELEMENT_NODE) {
                            cleanTree(n);
                        }
                    }
                }
            }
        });
        const attach = () => {
            if (!document.body) return false;
            observer.observe(document.body, {
                childList: true,
                subtree: true,
                characterData: true,
                attributes: true,
                attributeFilter: GOVERN_ATTRS
            });
            return true;
        };
        if (!attach()) {
            const wait = new MutationObserver(() => { if (attach()) wait.disconnect(); });
            wait.observe(document, { childList: true });
        }
        State.textSanitizer = observer;
    }

    /**
     * 初始化并保护中文语言环境
     */
    function initLangEnv() {
        // Fork: @run-at document-start 时 documentElement 可能尚未创建，
        // 直接写 .lang 会抛 TypeError 并中断后续全部初始化（翻译遍历、Observer 都没挂上）。
        // 这里等 documentElement 出现后再设置并挂监听。
        const applyLang = () => {
            if (!document.documentElement) return false;
            if (document.documentElement.lang !== CONFIG.LANG) {
                document.documentElement.lang = CONFIG.LANG;
            }
            return true;
        };

        const langObserver = new MutationObserver(() => {
            if (document.documentElement && document.documentElement.lang === 'en') {
                document.documentElement.lang = CONFIG.LANG;
            }
        });

        let ready = applyLang();
        if (ready) {
            langObserver.observe(document.documentElement, { attributeFilter: ['lang'] });
            return;
        }

        const waitRoot = new MutationObserver(() => {
            if (!applyLang()) return;
            langObserver.observe(document.documentElement, { attributeFilter: ['lang'] });
            waitRoot.disconnect();
        });
        waitRoot.observe(document, { childList: true });
    }

    /**
     * 注入自定义样式到页面
     */
    function injectStyles() {
        // Fork: document-start 时 head 可能尚未创建，GM_addStyle 内部 appendChild 会抛错
        // 并中断后续初始化。head 就绪后再注入。
        if (document.head) { GM_addStyle(CONFIG.STYLES); return; }
        const waitHead = new MutationObserver(() => {
            if (!document.head) return;
            GM_addStyle(CONFIG.STYLES);
            waitHead.disconnect();
        });
        waitHead.observe(document, { childList: true });
    }

    /**
     * 设置初始翻译
     *
     * 即使 @run-at document-start，Tampermonkey 注入脚本也可能晚于 DOMContentLoaded
     *（扩展冷启动、bfcache 恢复等场景）。因此不能假设注册监听器时事件尚未触发：
     * readyState 已是 interactive/complete 则直接执行，否则才注册一次性监听器。
     */
    function setupInitTrans() {
        function doInitTrans() {
            applyPage('首次载入');
        }

        if (document.readyState === 'interactive' || document.readyState === 'complete') {
            // 文档已就绪，直接执行
            doInitTrans();
        } else {
            // 等待 DOMContentLoaded
            window.addEventListener('DOMContentLoaded', doInitTrans, { once: true });
        }
    }

    /* =========================== URL 变化监听 =========================== */
    /**
     * 设置URL变化监听器
     * Tampermonkey 环境使用 onurlchange 事件，其他环境回退到 MutationObserver URL 检测
     */
    function setupUrlChangeListener() {
        // 合并同一轮历史事件，在当前事件结束后读取最终的 URL 与 body
        let historyTimer = null;
        function scheduleHistoryRefresh() {
            if (historyTimer !== null) clearTimeout(historyTimer);
            historyTimer = setTimeout(() => {
                historyTimer = null;
                handleUrlChange();
            }, 0);
        }

        // 只处理同文档历史（Turbo/SPA 的 pushState 回退）。
        // bfcache 的跨文档恢复不触发 popstate，而且 DOM 与观察器都原样还原，
        // 缓存里的文字已经是译文——不需要也不应该再全量重翻，故不监听 pageshow。
        window.addEventListener('popstate', scheduleHistoryRefresh);

        // Tampermonkey 环境下 window.onurlchange 为 null（支持），其他环境为 undefined
        if (State.featureSet.enable_onurlchange && window.onurlchange === null) {

            // 创建URL变化处理函数
            State.urlChangeHandler = function (event) {
                console.log("URL变化检测 (Tampermonkey onurlchange)", event);
                handleUrlChange();
            };

            window.addEventListener('urlchange', State.urlChangeHandler);
            console.log("🛠️ 开发者模式：已启用 onurlchange 事件监听");
        } else {
            console.log("当前环境不支持 onurlchange 事件，使用传统URL检测方式");
        }
    }

    /**
     * 处理URL变化
     */
    function handleUrlChange() {
        const currentURL = window.location.href;
        const sameRoute = currentURL.split('#')[0] === State.currentURL.split('#')[0];

        // 同一路由且 body 未更换（含 bfcache 原样恢复）：译文与观察器都还在，直接返回。
        // 判断依据不是「有没有缓存」，而是 body 是否还是我们观察的那一个：
        // Turbo 的快照恢复会替换 body（cloneNode 丢弃监听器），那种才需要重新遍历与挂载。
        if (sameRoute && document.body === State.observedBody) {
            State.currentURL = currentURL;
            return;
        }

        handleTurboLoad();
    }

    /* =========================== Turbo 事件 =========================== */
    /**
     * 设置Turbo框架事件监听
     * 处理GitHub的Turbolinks页面切换
     */
    function setupTurboEvents() {
        // Turbo 的访问动作：advance（点链接）/ replace / restore（前进后退）
        document.addEventListener('turbo:visit', event => {
            State.visitAction = event.detail?.action || null;
        });

        // 新 body 还没插入文档时就把观察器挂上去：
        // React 水合把译文写回英文的那批变更，从第一帧就被接住
        document.addEventListener('turbo:before-render', event => {
            const newBody = event.detail?.newBody;
            if (newBody) attachMutationObserver(newBody);
        });

        document.addEventListener('turbo:render', () => handleTurboLoad());
        document.addEventListener('turbo:load', () => {
            handleTurboLoad();
            State.visitAction = null;
        });
    }

    /**
     * 恢复访问不必同步全量遍历：缓存快照里已经是译文，
     * 水合回写的英文由预挂的观察器接住；再安排一次空闲补扫，
     * 兜住「离开时还没翻完」的快照，同时不阻塞渲染。
     */
    function scheduleIdleTraversal() {
        if (State.idleSweep !== null) return;
        const run = () => {
            State.idleSweep = null;
            // 等空闲期间又换页了：新导航已经负责过，别再扫一遍
            if (State.observedBody !== document.body) return;
            traversePage('恢复补扫');
        };
        if (typeof window.requestIdleCallback === 'function') {
            State.idleSweep = window.requestIdleCallback(run, { timeout: 1500 });
        } else {
            State.idleSweep = setTimeout(run, 200);
        }
    }

    /**
     * 页面载入 / 导航时挂描述翻译按钮（非 React 页面，如 gist）。
     *
     * GitHub 仓库页同时渲染窄屏（NarrowOnly）与桌面侧栏（HideWhenNarrow）两份 About 描述，
     * 由 CSS 决定显示哪一份；两份都要挂，否则宽屏没有按钮。
     * 仓库页不在这里挂：SSR 树还没被 React 接管，插入节点会触发 hydration mismatch，
     * 由 watchReactCommits 在 React 提交之后挂。
     */
    function mountDescButton() {
        if (!State.featureSet.enable_transDesc) return;
        const descSelector = CONFIG.DESC_SELECTORS[State.pageConfig?.currentPageType];
        if (!descSelector) return;
        transDesc(descSelector);
    }

    /**
     * React 提交之后补挂描述翻译按钮。
     *
     * GitHub 新版 UI 是 SSR HTML + 客户端 React app（React 19，react-core）。
     * 载入时往 SSR 描述后面插按钮会造成 hydration mismatch，React 丢弃 SSR 树重渲染，按钮随之消失。
     * react-core 在每次 root 提交后记 performance mark（react-root:commit:<app>），
     * 以这个「提交结束」事件为准，提交后再挂。机制与实测见 docs/github-react.md。
     * 浮层 / 下拉里后来渲染的描述不走 root 提交，由突变批次补挂（batchAddedDesc）。
     */
    function watchReactCommits() {
        if (typeof PerformanceObserver !== 'function') return;
        try {
            // Chromium 不支持 entryTypes + buffered 的组合（控制台会报错），
            // 且该组合下 buffered 被忽略；只有单个 type 才能回放注册前的 mark。
            new PerformanceObserver((list) => {
                if (list.getEntries().some(entry => entry.name.startsWith('react-root:commit:'))) {
                    safe(mountDescButton, '描述翻译')();
                }
            }).observe({ type: 'mark', buffered: true });
        } catch (e) {
            console.error('[GitHub 中文化插件] React 提交监听失败:', e);
        }
    }

    /**
     * 处理Turbo页面加载事件
     * 在新页面加载后执行必要的翻译
     */
    function handleTurboLoad() {
        applyPage('页面导航');
    }

    /* =========================== 页面应用入口 =========================== */

    /**
     * 应用当前页面 —— 首次载入与 Turbo 换页共用这一条路径。
     *
     * 两条路径曾经各写一份：首次载入不翻标题 / 选择器（晚注入时一直缺译文），
     * Turbo 载入又会在同一次载入里把整棵树走两遍（DOMContentLoaded + turbo:load）。
     * 现在统一到这里，由 hasFreshTraversal() 决定还要不要重走 DOM。
     * @param {string} reason - 触发原因（用于调试日志）
     */
    function applyPage(reason) {
        if (!document.body) return;

        State.currentURL = window.location.href;
        updatePageConfig(reason);

        // before-render 已经挂好的观察器直接沿用；没有页面配置时也要挂上
        const preAttached = State.observedBody === document.body && !!State.mutationObserver;
        if (!preAttached) setupMutationObserver();

        // Fork: 图片补扫不依赖页面配置（404 等页面可能没有配置），先启动
        safe(startImageSweeper, '图片补扫')();

        const pageConfig = State.pageConfig;
        if (!pageConfig) return;

        // 恢复访问时快照里已是译文：交给预挂的观察器和空闲补扫，不做同步全量遍历
        if (State.visitAction === 'restore' && preAttached) {
            scheduleIdleTraversal();
        } else if (!hasFreshTraversal()) {
            traversePage('页面遍历');
        }

        safe(transTitle, '标题翻译')(); // 翻译页面标题
        safe(transBySelector, '选择器翻译')(); // 通过选择器翻译特定元素
        // 仓库页等 React 提交后再挂（watchReactCommits）；gist 等非 React 页面载入即挂
        if (pageConfig.currentPageType !== 'repository' || typeof PerformanceObserver !== 'function') {
            safe(mountDescButton, '描述翻译')();
        }
        safe(startTimeSweeper, '时间补扫')();
        safe(startTextSweeper, '文本补扫')();
    }

    /* ==================== Fork: 图片内文字汉化 ====================
     * GitHub 部分界面文案是画在图片里的，DOM 文本替换碰不到：
     *  1) 404 页的插图是 data URI SVG，"This is not the web page…" 是矢量路径；
     *  2) 仓库 README 的 shields.io 徽章（Star/Fork/Issue/License…）文字在 URL 的 label 参数里。
     * 这两类都在运行时改写图片本身，翻译成内地中文。
     * ================================================================ */
    const imageSwept = new WeakSet();

    /* 徽章文案公式化翻译 —— 不依赖大小写敏感的硬编码 key。
     * shields.io 徽章的英文出现在两处：
     *   A) query：?label=Star / ?message=passing
     *   B) path ：/badge/version-1.2.3-blue（label-message-color，末段颜色不翻）
     * 两段文案都走同一条流水线：URL 解码 → 归一化 → 词典 + 复数规则 + 数字后缀规则。
     * 这样 Star/Stars/stars/STAR、Version/version、GreasyFork Installs 等变体一并覆盖。 */
    const BADGE_DICT = {
        'star': '星标', 'stargazer': '星标用户',
        'fork': '派生', 'issue': '议题',
        'pr': '拉取请求', 'pull request': '拉取请求',
        'license': '许可', 'licence': '许可',
        'version': '版本', 'ver': '版本',
        'build': '构建', 'build status': '构建状态',
        'coverage': '覆盖率', 'code coverage': '代码覆盖率',
        'download': '下载量', 'install': '安装量', 'greasyfork install': '安装量',
        'passing': '通过', 'failing': '失败', 'unknown': '未知',
        'maintenance': '维护中', 'development': '开发中',
        'contributor': '贡献者', 'contributing': '参与贡献',
        'release': '发行版', 'latest': '最新',
        'back to top': '返回顶部', 'pr welcome': '欢迎拉取请求',
        'chat': '聊天', 'npm': 'npm', 'pypi': 'PyPI',
        // 图片标签（alt）与徽章常见词：星标/版本/编程语言/许可证等
        'language': '语言', 'language name': '语言名', 'languages': '语言',
        'top language': '主要语言', 'programming language': '编程语言',
        'homepage': '主页', 'website': '网站', 'documentation': '文档',
        'platform': '平台', 'operating system': '操作系统',
        'stars': '星标', 'forks': '派生', 'watchers': '关注者',
        'size': '大小', 'activity': '活跃度', 'status': '状态'
    };

    // 词典查找：先查原形，再试去尾 s（stars→star, issues→issue, installs→install）
    function lookupBadge(norm) {
        if (BADGE_DICT[norm]) return BADGE_DICT[norm];
        if (/s$/.test(norm) && BADGE_DICT[norm.slice(0, -1)]) return BADGE_DICT[norm.slice(0, -1)];
        return null;
    }

    // 翻译一段徽章文案；未命中原样返回（数字/版本号/颜色/品牌名天然保留）。
    function translateBadgeText(raw) {
        if (!raw) return raw;
        let s = raw;
        try { s = decodeURIComponent(s); } catch (e) { /* 原样 */ }
        // 开头的 emoji / 符号（如 🤝_）作为前缀保留，只翻译后面的 ASCII 文案
        const pm = /^([^\x00-\x7F]+[\s_]*)/.exec(s);
        const prefix = pm ? pm[1] : '';
        const body = prefix ? s.slice(prefix.length) : s;
        const norm = body.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
        if (!norm) return raw;
        const direct = lookupBadge(norm);
        if (direct) return prefix + direct;
        // 数字后缀：stars 1.2k → 星标 1.2k
        const nm = /^(.*?)(\s+[\d.,]+[kKMB+]?.*)$/.exec(norm);
        if (nm) {
            const z = lookupBadge(nm[1].trim());
            if (z) return prefix + z + nm[2];
        }
        return raw;
    }

    /* 图片标签（img 的 alt）翻译：形如 "GitHub stars" / "license GPL-3.0" /
     * "version 1.2.3" / "language JavaScript" / "GreasyFork installs"。
     * 这些是徽章图的文字说明，词库只有精确词条所以一直没翻。
     * 严格限定为「关键词 + 修饰语」的短标签模式，避免误伤 "Chat with Copilot" 这类句子。
     * 品牌名（GitHub/GreasyFork）、语言名（JavaScript）、版本号、数字原样保留。 */
    function translateImageLabel(raw) {
        if (!raw) return raw;
        // 单词标签（如 "Stars"、"BACK_TO_TOP"）交给定段的徽章翻译器
        if (raw.trim().split(/\s+/).length === 1) return translateBadgeText(raw);

        // 模式一：<品牌> <关键词>  →  GitHub stars / GitHub forks / GreasyFork installs
        const brand = /^(GitHub|GreasyFork|npm|PyPI|Docker|Travis|Codecov|Shields)\s+(.+)$/i.exec(raw);
        if (brand) {
            const zh = translateBadgeText(brand[2]);
            if (zh !== brand[2]) return brand[1] + ' ' + zh;
            return raw;
        }

        // 模式二：<关键词> <值>  →  license GPL-3.0 / version 1.2.3 / language JavaScript
        const parts = raw.trim().split(/\s+/);
        if (parts.length < 2 || parts.length > 4) return raw;
        const keyZh = translateBadgeText(parts[0]);
        if (keyZh === parts[0]) return raw; // 首词不是已知徽章关键词，放弃（保护普通句子）
        // 「值」必须像徽章内容：数字/版本号（1.2.3、95%）、已知语言/许可证名、
        // 或带数字连字符的标识（GPL-3.0）。普通英文词组（with Copilot / History）放弃。
        const VALUES = /^(JavaScript|TypeScript|Python|Java|C\+\+|C#|Go|Rust|Ruby|PHP|Swift|Kotlin|Dart|Shell|HTML|CSS|Vue|React|Node|SQL|R|Lua|Perl|Scala|MIT|Apache|GPL|BSD|MPL|ISC|AGPL|LGPL|none|unknown)$/i;
        const rest = parts.slice(1);
        if (rest.length === 1) {
            if (!/[\d.]/.test(rest[0]) && !VALUES.test(rest[0])) return raw;
        } else {
            // 多词值时，每段都得带数字/连字符标识，否则视为普通句子
            if (!rest.every(p => /[\d\-]/.test(p))) return raw;
        }
        const hasOtherKey = rest.some(p => translateBadgeText(p) !== p);
        if (hasOtherKey) return raw;
        return keyZh + ' ' + rest.join(' ');
    }

    // 解码 camo 代理的 hex 尾部，拿到原始 URL（非 camo 直链返回 null）
    function decodeCamoUrl(src) {
        try {
            const m = /camo\.githubusercontent\.com\/[^/]+\/([0-9a-f]+)$/i.exec(src);
            if (!m) return null;
            return decodeURIComponent(Array.from(m[1].match(/../g), h => '%' + h).join(''));
        } catch (e) { return null; }
    }

    function translateBadge(img, src) {
        const orig = decodeCamoUrl(src) || src;
        if (orig.indexOf('shields.io') < 0) return false;
        let next = orig;
        let changed = false;
        // A) query 参数 label / message
        next = next.replace(/([?&](?:label|message)=)([^&]*)/g, (full, key, val) => {
            const zh = translateBadgeText(val);
            if (zh && zh !== val) { changed = true; return key + encodeURIComponent(zh); }
            return full;
        });
        // B) badge 路径 /badge/label-message-color（末段颜色不翻）
        next = next.replace(/(\/badge\/)([^?#]+)/g, (full, head, tail) => {
            const parts = tail.split('-');
            if (parts.length < 2) return full;
            let segChanged = false;
            const out = parts.map((p, i) => {
                if (i === parts.length - 1) return p; // 颜色段
                const zh = translateBadgeText(p);
                if (zh !== p) { segChanged = true; return encodeURIComponent(zh); }
                return p;
            });
            if (!segChanged) return full;
            changed = true;
            return head + out.join('-');
        });
        if (!changed) return false;
        img.src = next;
        img.setAttribute('data-gh-badge-zh', '1');
        return true;
    }

    function translate404Image(img, src) {
        if (src.indexOf('data:image/svg+xml;base64,') !== 0) return false;
        // 只处理含 404 提示语的插图，避免误伤别的 SVG
        let svg;
        try { svg = atob(src.slice('data:image/svg+xml;base64,'.length)); }
        catch (e) { return false; }
        // 英文提示是矢量路径，SVG 源码里没有可匹配的文本；用 viewBox 尺寸识别。
        // 404 文字插图的 viewBox 固定为 "0 0 805 274"（背景大图是 1259x465）。
        if (!/viewBox="0 0 805 274"/.test(svg)) return false;
        if (/data-gh-zh404/.test(svg)) return true; // 已翻过（ASCII 标记，atob 后仍可读）

        // 在英文区域（viewBox 805x274，x 16-236 / y 122-214）盖白底，写中文
        const overlay = '<g data-gh-zh404="1"><rect x="14" y="120" width="230" height="112" fill="#ffffff"/>'
            + '<text x="22" y="152" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif" font-size="19" font-weight="bold" fill="#33607A">这里没有你要找的</text>'
            + '<text x="22" y="180" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif" font-size="19" font-weight="bold" fill="#33607A">网页。</text></g>';
        const zhSvg = svg.replace(/<\/svg>\s*$/, overlay + '</svg>');
        if (zhSvg === svg) return false;
        try {
            // 用 UTF-8 安全编码（SVG 含中文）
            const bytes = new TextEncoder().encode(zhSvg);
            let bin = '';
            for (let i = 0; i < bytes.length; i += 0x8000) {
                bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
            }
            img.src = 'data:image/svg+xml;base64,' + btoa(bin);
            return true;
        } catch (e) { return false; }
    }

    /* Markdown 正文（README）里的图片是仓库作者的内容，其 alt 属于作者文字，
     * 不属于 GitHub 界面文案，一律不翻译。图内文字（徽章 URL）的汉化不受此限制。 */
    const MD_IMAGE_SCOPE = 'article.markdown-body, #translate-me, .markdown-body, [data-testid="markdown-body"]';
    function isMarkdownImage(img) {
        return !!(img && img.closest && img.closest(MD_IMAGE_SCOPE));
    }

    function sweepImages() {
        const imgs = document.querySelectorAll('img');
        for (const img of imgs) {
            // 图片标签（alt）独立于图内文字处理；已因 src 处理过的图也要检查 alt
            // 但 Markdown 正文里的图片 alt 是作者内容，跳过
            const alt = img.getAttribute && img.getAttribute('alt');
            if (alt && !isMarkdownImage(img)) {
                const altZh = translateImageLabel(alt);
                if (altZh && altZh !== alt) img.setAttribute('alt', altZh);
            }
            if (imageSwept.has(img)) continue;
            const src = img.currentSrc || img.src || '';
            let changed = false;
            if (src.indexOf('data:image/svg+xml;base64,') === 0) {
                changed = translate404Image(img, src);
            } else if (src.indexOf('camo.githubusercontent.com') >= 0 || src.indexOf('shields.io') >= 0) {
                changed = translateBadge(img, src);
            }
            if (changed) imageSwept.add(img);
        }
    }

    let imageSweepTimer = null;
    function startImageSweeper() {
        if (imageSweepTimer) clearInterval(imageSweepTimer);
        let ticks = 0;
        sweepImages();
        imageSweepTimer = setInterval(() => {
            safe(sweepImages, '图片补扫执行')();
            ticks += 1;
            if (ticks >= 20) { clearInterval(imageSweepTimer); imageSweepTimer = null; }
        }, 1000);
    }

    /**
     * Fork: <relative-time> 由 React 异步挂载、shadow DOM 延迟渲染，
     * 且 Turbo 快照可能 cloneNode 导致逐元素观察器丢失。
     * 用短时定时器全局补扫所有时间元素，翻过的用 WeakSet 标记避免重复开销。
     */
    let timeSweepTimer = null;
    const timeSweptElements = new WeakSet();
    function sweepTimeElements() {
        const els = document.querySelectorAll('relative-time');
        for (const el of els) {
            if (timeSweptElements.has(el)) continue;
            const title = el.getAttribute && el.getAttribute('title');
            const shadowText = el.shadowRoot ? el.shadowRoot.textContent : '';
            const hasEnglish = (title && /[A-Za-z]{3}/.test(title)) ||
                               (shadowText && /[A-Za-z]{3}/.test(shadowText));
            if (!hasEnglish) continue;
            if (el.shadowRoot) transTimeElement(el.shadowRoot);
            transTimeElementTitle(el);
            // 翻译成功后标记；若 shadow 仍为空则下次再试（不标记）
            const nowTitle = el.getAttribute('title') || '';
            const nowShadow = el.shadowRoot ? el.shadowRoot.textContent : '';
            if (!/[A-Za-z]{3}/.test(nowTitle) && (!nowShadow || !/[A-Za-z]{3}/.test(nowShadow))) {
                timeSweptElements.add(el);
            }
        }
    }
    function startTimeSweeper() {
        if (timeSweepTimer) clearInterval(timeSweepTimer);
        let ticks = 0;
        timeSweepTimer = setInterval(() => {
            safe(sweepTimeElements, '时间补扫执行')();
            ticks += 1;
            if (ticks >= 24) { clearInterval(timeSweepTimer); timeSweepTimer = null; } // 约 24 秒后停止
        }, 1000);
        sweepTimeElements(); // 立即扫一次
    }

    /* 通用文本补扫：菜单/下拉在展开前是隐藏节点（innerText 为空），展开后仅 display 变化，
     * MutationObserver 捕获不到，导致「关闭用户导航菜单」这类 aria-label 始终是英文。
     * 用有限轮次的低频全量遍历兜底；transText 幂等，已译成的中文不会二次命中。 */
    let textSweepTimer = null;
    function startTextSweeper() {
        if (textSweepTimer) clearInterval(textSweepTimer);
        let ticks = 0;
        if (State.pageConfig) safe(traversePage, '文本补扫执行')('文本补扫');
        textSweepTimer = setInterval(() => {
            if (State.pageConfig) safe(traversePage, '文本补扫执行')('文本补扫');
            ticks += 1;
            if (ticks >= 30) { clearInterval(textSweepTimer); textSweepTimer = null; } // 约 30 秒后停止
        }, 1000);
    }

    /**
     * 全量遍历当前 body，成功后才记为「已遍历」；失败留给下一次导航重试
     * @param {string} label - 错误标签
     */
    function traversePage(label) {
        try {
            traverseNode(document.body);
            markPageTraversed();
        } catch (e) {
            console.error(`[GitHub 中文化插件] ${label} 出错:`, e);
        }
    }

    /**
     * 当前 body 是否已按当前 URL 完整遍历过。
     * DOMContentLoaded 与 turbo:load 会先后触发同一次页面载入，第二次不必再走一遍树；
     * 两次之间的增量变化由 MutationObserver 负责，不依赖这里重扫。
     */
    function hasFreshTraversal() {
        return State.lastTraversal !== null
            && State.lastTraversal.body === document.body
            && State.lastTraversal.url === window.location.href;
    }

    /**
     * 记录「当前 URL + body 已完整遍历」，供 hasFreshTraversal() 判定
     */
    function markPageTraversed() {
        State.lastTraversal = { url: window.location.href, body: document.body };
    }

    /* =========================== 页面配置管理 =========================== */

    /**
     * 更新页面配置 — 页面类型变化时重建 State.pageConfig
     * 同一页面类型内只更新路径：词库、正则规则和翻译缓存都与具体路径无关，
     * 站内翻页（议题列表、仓库之间）不必重新展开词库和重算前置过滤。
     * @param {string} trigger - 触发更新的原因（用于调试）
     */
    function updatePageConfig(trigger) {
        let newType = detectPageType();
        // Fork: 未识别的页面（如 404、错误页）回退到公共词典，
        // 否则 pageConfig 为 null 会让这类页面的公共界面文案（页脚/搜索框）完全不翻。
        if (!newType && I18N[CONFIG.LANG]?.public) newType = 'public';
        if (!newType) {
            State.pageConfig = null;
        } else if (newType !== State.pageConfig?.currentPageType) {
            State.pageConfig = buildPageConfig(newType);
        } else {
            State.pageConfig.currentPath = window.location.pathname;
        }
        console.log(`【Debug】${trigger}触发, 页面类型为 ${State.pageConfig?.currentPageType}`);
    }

    /**
     * 构建页面配置对象
     * @param {string} pageType - 页面类型
     * @returns {Object} 页面配置对象
     */
    function buildPageConfig(pageType) {
        const conf = I18N.conf;
        const dict = I18N[CONFIG.LANG];
        const pageDict = dict[pageType] || {};

        // 合并公共（'*'）与页面特定的选择器列表
        const pickSelectors = key => [...(conf[key]['*'] || []), ...(conf[key][pageType] || [])];

        const regexpRules = [ // 合并公共和页面特定的正则规则
            // Fork: docs 自带简中机翻术语不统一，先在文档页统一为内地译法。
            // 六.2：fork 三条由全局替换收窄为 GitHub fork 固定搭配，避免误伤
            // 进程 fork、区块链硬分叉、餐具「叉子」等语境。
            ...(pageType === 'docs' ? [
                [/存储库/g, '仓库'],
                [/复刻(?=(?:此|该|一个|你的|自己的|现有的)?(?:仓库|分支|拉取请求|项目))/g, '派生'],
                [/叉子(?=(?:此|该|一个|你的|自己的|现有的)?(?:仓库|分支|拉取请求|项目))/g, '派生'],
                [/分叉(?=(?:此|该|一个|你的|自己的|现有的)?(?:仓库|分支|拉取请求|项目))/g, '派生'],
                [/单击/g, '点击'],
                ...(!/^\/[a-z-]+\/site-policy\//i.test(location.pathname) ? [[/您/g, '你']] : []),
                [/自述文件/g, 'README'],
            ] : []),
            ...(pageDict.regexp || []),
            ...(dict.public.regexp || []),
            // Fork: 上游定义了 time-regexp 却从未接入主流程，导致相对时间与日期不翻译。
            // 这组是全局时间格式规则（"6 hours ago"、"last week"、"Nov 29, 2026" 等），
            // 追加在末尾，优先级低于业务规则，避免误伤。
            ...(dict.public['time-regexp'] || []),
            // Fork: 首页动态的星标增长统计（"123 new stars this week"）
            [/(\d+) new stars this week/, '本周新增 $1 个星标'],
            [/(\d+) stars today/, '今日新增 $1 个星标'],
            [/(\d+) new stars (?:this|last) week/, '本周新增 $1 个星标'],
            // Fork: 开发者设置/应用授权页的动态数字与重复句式
            [/^(\d+) applications$/, '$1 个应用'],
            [/^Last used within the last (\d+) months$/, '最近 $1 个月内使用过'],
            [/^(.+?) will no longer be able to access your GitHub account\. You cannot undo this action\.$/, '$1 将无法再访问你的 GitHub 账户。此操作无法撤销。'],
            // Fork: 悬停标签（title/tooltip）里的动态文案
            [/^View (.+)'s full-sized avatar$/, '查看$1的大尺寸头像'],
            [/^GitHub profile of (.+)$/, '$1 的 GitHub 个人资料'],
            [/^View details for (.+), (.+)$/, '查看$1（$2）的详细信息'],
            [/^(.+)'s avatar$/, '$1 的头像'],
            [/^Permalink: (v?[\d.]+) \((\d{4}-\d{2}-\d{2})\)$/, '永久链接：$1（$2）'],
            [/^Permalink: (.+)$/, '永久链接：$1'],
            [/^(\d+) users starred this repository$/, '$1 位用户为这个仓库加了星标'],
            [/^Star this repository \((\d+)\)$/, '为这个仓库加星标（$1）'],
            [/^Starred, click to unstar this repository \((\d+)\)$/, '已加星标，点击取消（$1）'],
            [/^Repository menu: (.+)$/, '仓库菜单：$1'],
            [/^Move (.+) up$/, '上移 $1'],
            [/^Move (.+) down$/, '下移 $1'],
            [/^Pin (.+) to your profile$/, '将 $1 固定到你的个人信息页'],
            [/^Select (.+) to attach to conversation$/, '选择 $1 附加到对话'],
            [/^(.+\.[\w]+), \(File\)$/, '$1（文件）'],
            [/^(.+), \(Directory\)$/, '$1（目录）'],
            [/^You own (.+) and are not a member of any organizations$/, '你拥有 $1，且不属于任何组织'],
            [/^Watch: Participating in (.+)\. (\d+) users are watching this repository\. Click to change subscription settings\.$/, '关注：正在参与 $1。有 $2 位用户关注了此仓库。点击可更改订阅设置。'],
            [/^404 “This is not the web page you are looking for”$/, '404“这里没有你要找的网页”'],
            [/^GitHub Actions$/, 'GitHub Actions'],
            [/^Search (.+) for$/, '在 $1 中搜索'],
            [/^Search Owner (.+) for$/, '在所有者 $1 中搜索'],
            [/^([\d,.]+[kKmM]?) items$/, '$1 项'],
            [/^items$/, '项'],
            // 赞助页演示文案：金额是变量，只翻结构
            [/^\$([\d,]+) a month$/, '每月 $1 美元'],
            [/^Become a sponsor to (.+)$/, '成为 $1 的赞助者'],
            // Fork: 全站清查补充的通用句型（文档步骤、分页、计数、帮助中心）
            [/^Go to tab (\d+)$/, '转到标签页 $1'],
            [/^Step (\d+):?\s*(.*)$/, '第 $1 步：$2'],
            [/^Part (\d+):\s*(.*)$/, '第 $1 部分：$2'],
            [/^Page (\d+)(\.\.\.)?$/, '第 $1 页$2'],
            [/^Showing ([\d,]+)-([\d,]+) of ([\d,]+)$/, '显示第 $1–$2 项，共 $3 项'],
            [/^([\d,.]+[kKmM]?) forks$/, '$1 个派生'],
            [/^([\d,.]+[kKmM]?) comments$/, '$1 条评论'],
            [/^([\d,.]+[kKmM]?) stars$/, '$1 个星标'],
            [/^(\d+,?\d*) Commits$/, '$1 次提交'],
            [/^(\d+) checks passed$/, '$1 项检查通过'],
            [/^(\d+) check was pending$/, '$1 项检查待处理'],
            [/^(\d+) reactions?$/, '$1 个表情回应'],
            [/^Topic: (.+)$/, '话题：$1'],
            [/^([\d,.]+[kKmM]?) participants$/, '$1 位参与者'],
            // 讨论区角色标签：人名是变量不进词库，只翻括号里的固定角色词
            [/^(.*?) ?\(author\)$/, '$1（作者）'],
            [/^(.*?) ?\(participant\)$/, '$1（参与者）'],
            [/^(.*?) ?\(collaborator\)$/, '$1（协作者）'],
            [/^(.*?) ?\(owner\)$/, '$1（所有者）'],
            [/^(.*?) ?\(member\)$/, '$1（成员）'],
            [/^([\d,.]+[kKmM]?) Articles$/, '$1 篇文章'],
            // 人名混合体：固定结构靠正则接住，人名部分保留原文（第八节）
            [/^Posts by (.+)$/, '$1 发布的文章'],
            // 文件内容创建者提示：文件名/人名/时间是变量，只翻固定结构
            [/^(.+) content, created by (.+) on (.+)$/, '$1 内容，由 $2 于 $3 创建'],
            [/^Expand file up from line (\d+)$/, '从第 $1 行向上展开文件'],
            [/^Expand file down from line (\d+)$/, '从第 $1 行向下展开文件'],
            [/^Expand file from line (\d+) to line (\d+)$/, '展开文件第 $1 行到第 $2 行'],
            [/^Diff for: (.+)$/, '差异文件：$1'],
            [/^Expand all lines: (.+)$/, '展开全部行：$1'],
            [/^branch (\d+) times, most recently from (.+)$/, '从 $2 派生了 $1 次分支，最近一次来自'],
            [/^Lines changed: ([\d,]+) additions? & ([\d,]+) deletions?$/, '改动行数：新增 $1 行，删除 $2 行'],
            // BFS 逐个甄别：GitHub 固定句式的变量混合体，只翻结构、变量保留原文（第八节）
            [/^(\d+) comments?: (.+)$/, '$1 条评论：$2'],
            [/^(\d+) pull requests in (.+)$/, '$2 中有 $1 个拉取请求'],
            [/^(\d+) stars in (.+)$/, '$2 中有 $1 个星标'],
            [/^Here are ([\d,]+) public repositories matching this topic\.\.\.$/, '以下是与该话题匹配的 $1 个公开仓库……'],
            [/^This user is the owner of the (.+) repository\.$/, '此用户是 $1 仓库的所有者。'],
            [/^commits by (.+)$/, '提交者：$1'],
            [/^thumbs up \((\d+)\): (.+)$/, '👍（$1）：$2'],
            [/^Upvote: (\d+)$/, '赞同：$1'],
            // 第五轮 BFS 逐个甄别：trending / topics / 讨论区固定句式
            [/^It looks like we don[’']t have any trending repositories for your choices\.$/, '看起来没有符合你所选条件的热门仓库。'],
            [/^It looks like we don[’']t have any trending repositories for (.+)\.$/, '看起来没有与 $1 匹配的热门仓库。'],
            [/^Clear language$/, '清除语言筛选'],
            [/^(\d+) issues in (.+)$/, '$2 中有 $1 个议题'],
            [/^(\d+) forks in (.+)$/, '$2 中有 $1 个派生'],
            [/^([\d,.]+[kKmM]?) followers$/, '$1 位关注者'],
            [/^(\d+) of (\d+) checks passed$/, '$2 项检查中有 $1 项通过'],
            [/^Read story: (.+)$/, '阅读故事：$1'],
            [/^This user has previously committed to the (.+) repository\.$/, '此用户此前曾向 $1 仓库提交过代码。'],
            [/^(.+)'s past year of commit activity$/, '$1 过去一年的提交活动']
        ];
        return {
            currentPageType: pageType, // 当前页面类型
            currentPath: window.location.pathname, // 当前路径
            titleStaticDict: applyTermContrast(pageDict.title?.static || {}), // Fork: 译法覆盖
            titleRegexpRules: pageDict.title?.regexp || [],
            staticDict: applyTermContrast({ // 合并公共和页面特定的静态词典（Fork: 译法覆盖）
                ...dict.public.static,
                ...(pageDict.static || {})
            }),
            regexpRules,
            // 与 regexpRules 一一对应的「匹配时必然出现的字面量」，用于跳过不可能命中的规则
            regexpPrefilters: regexpRules.map(([pattern]) => getRequiredLiteral(pattern)),
            ignoreMutationSelectors: pickSelectors('ignoreMutationSelectorPage').join(', '), // 忽略的突变选择器
            // Fork: 用户要求新闻类（github.blog）标题与正文保持原文不翻译。
            // 博客文章标题、摘要、正文属于内容而非界面文案，按 hostname 追加忽略选择器。
            ignoreSelectors: [
                pickSelectors('ignoreSelectorPage').join(', '),
                ...(location.hostname === 'github.blog' ? [
                    'article',                        // 文章卡片与文章正文容器
                    'main h1[class*="post"], main h1[class*="article"], article h1', // 新闻标题
                    'a[class*="post-card__link"]',    // 首页文章卡片标题
                    '[class*="post-card"] p[class*="color-fg-muted"]', // 文章卡片摘要，不再误伤 Cookie 声明
                    '[class*="post-content"]',        // 文章正文
                ] : []),
            ].filter(Boolean).join(', '), // 忽略的选择器
            characterData: (conf.characterDataPage || []).includes(pageType), // 是否监视文本节点变化
            transSelectors: [ // 翻译选择器规则
                ...(dict.public.selector || []),
                ...(pageDict.selector || [])
            ],
            transCache: new Map(), // 当前页面类型的翻译结果缓存（文本 -> 译文/false）
        };
    }

    /* =========================== 页面类型检测 =========================== */

    /**
     * 全局路由保留首段（与 rePagePath 的全局首段一致，并包含组织页别名 organizations）。
     * 这些首段是站点固定路径，不可能是账号名 / 组织名。
     */
    const RESERVED_ROOTS = new Set([
        'home', 'dashboard', 'feed', 'copilot', 'spark', 'signup', 'account_verifications',
        'login', 'logout', 'session', 'sessions', 'password_reset', 'orgs', 'organizations',
        'explore', 'topics', 'notifications', 'watching', 'stars', 'issues', 'pulls', 'repos',
        'search', 'trending', 'showcases', 'new', 'import', 'settings', 'installations',
        'marketplace', 'apps', 'account', 'projects', 'redeem', 'discussions', 'collections',
        'sponsors', 'sponsoring', 'github-copilot', 'codespaces', 'developer', 'features',
        'security', 'pricing', 'sitemap', 'education', 'mcp', 'users',
    ]);

    /**
     * 当前页面对应的仓库（owner/repo），取自 GitHub 的 octolytics 元数据。
     * Turbo 导航期间元数据会短暂缺失，调用方自行处理空串。
     * @returns {string} 形如 "owner/repo" 的小写串；缺失时为空串
     */
    function readRepositoryNwo() {
        const content = document.head
            .querySelector('meta[name="octolytics-dimension-repository_nwo"]')
            ?.content;
        return (content || '').trim().toLowerCase();
    }

    /**
     * 从 pathname 推断当前页面归属的账号 / 组织名。
     * 保留首段（settings / notifications 等）是站点固定路径，返回 null。
     * @returns {string|null} 小写的账号 / 组织名
     */
    function getOwnerFromPath() {
        const segments = window.location.pathname.toLowerCase().split('/').filter(Boolean);
        if (!segments.length) return null;

        if (segments[0] === 'orgs' || segments[0] === 'organizations') {
            return segments[1] || null;
        }
        // notifications / settings / marketplace 这类保留路径的首段不是账号名
        if (RESERVED_ROOTS.has(segments[0])) return null;
        return segments[0];
    }

    /**
     * Turbo 导航会暂时拿掉 analytics-location。
     * 仅在元数据缺失或无法识别时按路径回退，已有元数据仍优先。
     * 全局路由按完整首段排除，避免没有结尾锚点的 rePagePath 把 settings-tools 当成 settings。
     */
    function isFallbackRepositoryPath(pathname) {
        const segments = pathname.split('/');
        if (segments.length < 3) return false;

        const owner = segments[1];
        const repo = segments[2];
        function isSegment(segment) {
            return /^[A-Za-z0-9._-]+$/.test(segment) && !/^\.+$/.test(segment);
        }
        if (!isSegment(owner) || !isSegment(repo)) return false;
        if (RESERVED_ROOTS.has(owner.toLowerCase())) return false;

        const extra = segments.slice(3);
        const isRoot = extra.length === 0 || (extra.length === 1 && extra[0] === '');
        if (isRoot) {
            // /<org>/enterprise_plan 与 /<org>/sponsoring 属于组织路径，不是仓库根路径
            const repoName = repo.toLowerCase();
            return repoName !== 'enterprise_plan' && repoName !== 'sponsoring';
        }
        if (extra.some(segment => segment === '' || segment === '.' || segment === '..')) return false;
        return I18N.conf.rePagePathRepo.test(pathname);
    }

    /**
     * 检测当前页面类型
     * @returns {string|boolean} 页面类型或false（如果未识别）
     */
    function detectPageType() {
        const { PAGE_MAP } = CONFIG;
        const { hostname, pathname, search } = window.location;

        // 基础配置
        const site = PAGE_MAP[hostname] || 'github'; // 通过站点映射获取基础类型
        const isLogin = document.body.classList.contains("logged-in");
        const metaLocation = (document.head.querySelector('meta[name="analytics-location"]')?.content || '').trim();
        const metaUsable = /\/<(?:user-name|org-login)>/.test(metaLocation);

        // 页面特征检测
        const isSession = document.body.classList.contains("session-authentication");
        const isHomepage = pathname === '/' && site === 'github';
        const isProfile = document.body.classList.contains("page-profile") || metaLocation === '/<user-name>';
        // 元数据优先；Turbo 暂时拿掉 analytics-location 时再按仓库路径回退
        const isRepository = /\/<user-name>\/<repo-name>/.test(metaLocation)
            || !!readRepositoryNwo()
            || (!metaUsable && isFallbackRepositoryPath(pathname));
        const isOrganization = /\/<org-login>/.test(metaLocation) || /^\/(?:orgs|organizations)/.test(pathname);

        let pageType;
        // 根据页面特征确定页面类型
        switch (true) { // 使用 switch(true) 模式处理多条件分支
            case isSession: // 登录/认证页面
                pageType = 'session-authentication';
                break;
            case site !== 'github': // 特殊站点（gist / status / skills / education）
                pageType = site;
                break;
            case isProfile: { // 用户资料页面
                const tabParam = new URLSearchParams(search).get('tab');
                pageType = pathname.includes('/stars') ? 'page-profile/stars'
                         : tabParam ? `page-profile/${tabParam}`
                         : 'page-profile';
                break;
            }
            case isHomepage: // 首页/仪表盘
                pageType = isLogin ? 'dashboard' : 'homepage';
                break;
            case isRepository: { // 代码仓库页面
                const repoMatch = pathname.match(I18N.conf.rePagePathRepo);
                pageType = repoMatch ? `repository/${repoMatch[1]}` : 'repository';
                break;
            }
            case isOrganization: { // 组织页面
                const orgMatch = pathname.match(I18N.conf.rePagePathOrg);
                pageType = orgMatch ? `orgs/${orgMatch[1] || orgMatch.slice(-1)[0]}` : 'orgs';
                break;
            }
            default: { // 默认页面类型
                const pathMatch = pathname.match(I18N.conf.rePagePath);
                pageType = pathMatch ? (pathMatch[1] || pathMatch.slice(-1)[0]) : false;
            }
        }

        // 验证页面类型是否有效。
        // 没有专用词典是正常情况：updatePageConfig 会回退 public，公共界面文案照常翻译。
        // 这类路径（pricing / security / 404 / 新上线的营销页）不该刷 console.warn，
        // 否则用户每次访问都以为插件坏了；只在开发模式下留一条调试记录。
        if (pageType === false || (pageType !== 'docs' && !I18N[CONFIG.LANG]?.[pageType])) {
            if (CONFIG.DEV) {
                const reason = pageType === false
                    ? '路径未匹配任何页面规则，回退公共词典'
                    : `词库中缺少 "${pageType}" 的专用词典，回退公共词典`;
                console.debug('[i18n] %s', reason, {
                    url: window.location.href,
                    hostname,
                    pathname,
                    site,
                    pageType,
                    isLogin,
                    metaLocation
                });
            }
            return false;
        }

        return pageType;
    }

    /* =========================== MutationObserver =========================== */

    /**
     * 批次里是否新增了描述节点（含包着描述的祖先子树）。
     * react-root:commit 只覆盖 React root 的提交：浮层、下拉菜单、侧栏等运行时渲染
     * 走的是普通状态更新，不会重新打 commit mark。这些新插入的描述节点只能靠这份
     * 「新增节点」事件补挂（插入发生在 React 已渲染的 DOM 上，不会再触发 hydration mismatch）。
     * @param {MutationRecord[]} batch
     * @param {string} selector - 描述元素的选择器
     * @returns {boolean}
     */
    function batchAddedDesc(batch, selector) {
        return batch.some(({ addedNodes }) =>
            [...addedNodes].some(node =>
                node.nodeType === 1 &&
                (node.matches(selector) || node.querySelector(selector))));
    }

    /**
     * 处理攒下的突变批次（一帧一次）
     */
    function flushMutationBatch() {
        State.mutationFlush = null;
        if (!State.pendingMutations.length) return;

        const batch = State.pendingMutations;
        State.pendingMutations = [];
        if (!State.pageConfig) return;

        try {
            processMutations(batch);

            // 只有仓库首页会渲染 About 浮层；gist 等页面在载入时挂载即可
            if (State.pageConfig.currentPageType === 'repository' &&
                batchAddedDesc(batch, CONFIG.DESC_SELECTORS.repository)) {
                mountDescButton();
            }
        } finally {
            // 本次遍历产生的写入会再次进入观察器队列，若不丢弃，下一帧会重复遍历自己的译文。
            // 这里的记录都来自同步执行的本次批次；页面自己的异步渲染在回调之后才会发生。
            State.mutationObserver?.takeRecords();
        }
    }

    /**
     * 安排一次批次处理；没有 requestAnimationFrame 的环境（测试/极老浏览器）
     * 保持同步处理，避免行为变化。
     */
    function scheduleMutationFlush() {
        if (State.mutationFlush) return;
        if (typeof window.requestAnimationFrame === 'function') {
            const id = window.requestAnimationFrame(flushMutationBatch);
            State.mutationFlush = {
                cancel() {
                    window.cancelAnimationFrame?.(id);
                },
            };
        } else {
            flushMutationBatch();
        }
    }

    /**
     * 换 body 时丢弃上一份文档攒下的突变，避免继续处理已断开的节点。
     */
    function resetMutationBatch() {
        State.pendingMutations = [];
        if (State.mutationFlush) {
            State.mutationFlush.cancel();
            State.mutationFlush = null;
        }
    }

    /**
     * 创建DOM变化观察器
     * 监听页面变化并触发翻译
     */
    function createMutationObserver() {
        return new MutationObserver(
            safe((mutations) => {
                const currentURL = window.location.href;
                // 当没有 onurlchange 支持时，通过 Observer 检测 URL 变化
                if (!State.urlChangeHandler && currentURL !== State.currentURL) {
                    State.currentURL = currentURL;
                    updatePageConfig("URL变化 (MutationObserver)");
                }

                State.pendingMutations.push(...mutations);
                scheduleMutationFlush();
            }, 'MutationObserver')
        );
    }

    /**
     * 把观察器挂到指定 body 上 — 允许传入尚未插入文档的新 body，
     * 这样 Turbo 换 body 时，React 水合产生的那批变更从第一帧就被接住。
     * @param {Element} body
     */
    function attachMutationObserver(body) {
        resetMutationBatch();
        State.mutationObserver?.disconnect();
        State.mutationObserver = createMutationObserver();
        State.mutationObserver.observe(body, CONFIG.OBSERVER_CONFIG);
        State.observedBody = body;
    }

    /**
     * 设置DOM变化观察器（当前文档 body）
     */
    function setupMutationObserver() {
        State.observedBody = null;
        if (!document.body) return;
        attachMutationObserver(document.body);
    }

    /**
     * 处理MutationObserver检测到的变化
     * 收集突变节点、过滤忽略选择器、对祖先-后代关系去重，仅遍历顶层节点
     * @param {Array} mutations - 变化记录数组
     */
    function shouldIgnoreMutationNode(node) {
        const element = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
        if (!element) return true;

        const ignoredSelectors = State.pageConfig?.ignoreMutationSelectors;
        return !!(ignoredSelectors && element.closest?.(ignoredSelectors));
    }

    function processMutations(mutations) {
        const { characterData } = State.pageConfig;
        const nodesToProcess = new Set();
        const collect = node => {
            if (!shouldIgnoreMutationNode(node)) nodesToProcess.add(node);
        };

        // 收集需要处理的节点：新增节点、变化的属性、文本变化（页面开启时）
        for (const { target, addedNodes, type } of mutations) {
            if (type === 'childList') {
                for (const node of addedNodes) collect(node);
            } else if (type === 'attributes' || (type === 'characterData' && characterData)) {
                collect(target);
            }
        }

        // 祖先也在集合里时只遍历祖先：后代已在它的子树内，不必重复走
        const topNodes = new Set();
        for (const node of nodesToProcess) {
            let ancestor = node.parentElement;
            while (ancestor && !nodesToProcess.has(ancestor)) ancestor = ancestor.parentElement;
            if (!ancestor) topNodes.add(node);
        }

        if (CONFIG.DEV) console.log("DOM变化(已过滤)", topNodes);

        // 仅遍历顶层节点
        topNodes.forEach(node => {
            traverseNode(node);
        });
    }

    /* =========================== DOM 遍历与节点处理 =========================== */

    /**
     * 面包屑里的账号名 / 仓库名是标识符，不是界面文案（#824）
     * 例：github.com/community/community 不应显示成「社区 / 社区」
     * @param {Element} element
     * @returns {boolean} 是否应跳过该链接
     */
    function isBreadcrumbIdentifierLink(element) {
        if (element.tagName !== 'A') return false;
        if (!element.closest?.('nav[data-component="Breadcrumbs"]')) return false;

        const linkPath = element.pathname?.toLowerCase().replace(/\/+$/, '');
        if (!linkPath) return false;

        const repository = readRepositoryNwo();
        if (repository) {
            const [owner] = repository.split('/');
            return linkPath === `/${owner}` || linkPath === `/${repository}`;
        }

        // 元数据缺失时按 pathname 推断：只有「/首段」是账号名时首项才是标识符；
        // notifications / settings / marketplace 这类保留路径的首项是界面文案，不能拒翻。
        const owner = getOwnerFromPath();
        return !!owner && linkPath === `/${owner}`;
    }

    /**
     * 名称类文本不参与翻译：路径、文件/文件夹名、仓库名、作者名、分支名等。
     * 返回 true 时既跳过文本节点本身，也跳过其属性文案。
     */
    function isIdentifierNode(node) {
        const text = node && node.nodeValue;
        if (looksLikeIdentifierText(text)) return true;
        if (looksLikeCommandText(text)) return true;
        const el = node && node.parentElement;
        if (!el) return false;
        if (isCodeLikeNode(node)) return true;
        if (isBreadcrumbIdentifierLink(el)) return true;

        const link = el.closest?.('a[href]');
        if (link) {
            const hoverType = (link.getAttribute('data-hovercard-type') || '').toLowerCase();
            if (/user|org|repo/.test(hoverType)) return true;

            const href = link.getAttribute('href') || '';
            const path = href.replace(/^https?:\/\/github\.com/i, '').split(/[?#]/)[0];
            if (/^\/(?:[^\/?#]+\/)/.test(path)) {
                const segments = path.split('/').filter(Boolean);
                if (segments.includes(text.trim())) return true;
                if (/\/(?:blob|tree|commits?|commit|releases?|tags?)\//.test(path) &&
                    looksLikeIdentifierText(text)) return true;
            }
        }

        const hints = [el.className, link?.className,
            el.getAttribute('data-testid'), link?.getAttribute('data-testid')]
            .filter(value => typeof value === 'string').join(' ');
        if (/(repo|repository|author|owner|branch|filename|file[-_ ]?name|path|commit|treeitem)/i.test(hints) &&
            looksLikeIdentifierText(text)) return true;

        return false;
    }

    /**
     * 遍历节点树并进行翻译
     * @param {Node} rootNode - 要遍历的根节点
     */
    function traverseNode(rootNode) {
        const start = performance.now();

        // 文本节点直接处理
        if (rootNode.nodeType === Node.TEXT_NODE) {
            handleTextNode(rootNode);
            return;
        }

        // 忽略选择器在遍历期间不变，提到过滤器外，避免每个节点都读一遍配置
        const ignoreSelectors = State.pageConfig.ignoreSelectors;

        // 创建TreeWalker遍历节点树
        const treeWalker = document.createTreeWalker(
            rootNode,
            NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
            node => {
                if (node.nodeType === Node.ELEMENT_NODE) {
                    if (ignoreSelectors && node.matches(ignoreSelectors)) {
                        return NodeFilter.FILTER_REJECT; // 跳过忽略的选择器
                    }
                    if (isBreadcrumbIdentifierLink(node)) {
                        return NodeFilter.FILTER_REJECT; // 跳过账号名 / 仓库名
                    }
                } else if (node.nodeType === Node.TEXT_NODE && isIdentifierNode(node)) {
                    return NodeFilter.FILTER_REJECT; // 路径、文件名、作者名等标识符不翻
                }
                return NodeFilter.FILTER_ACCEPT; // 接受其他节点
            }
        );

        let currentNode;
        // 遍历所有节点
        while ((currentNode = treeWalker.nextNode())) {
            if (currentNode.nodeType === Node.ELEMENT_NODE) {
                handleElementNode(currentNode);
            } else if (currentNode.nodeType === Node.TEXT_NODE) {
                handleTextNode(currentNode);
            }
        }

        // 性能监控
        const duration = performance.now() - start;
        if (duration > 10) {
            console.log(`节点遍历耗时: ${duration.toFixed(2)}ms`);
        }
    }

    /**
     * 处理文本节点
     * @param {Node} node - 文本节点
     */
    function handleTextNode(node) {
        // 文本域的子文本是它的默认值（用户内容），翻了就破坏编辑器内容（#727）
        if (node.parentElement?.tagName === 'TEXTAREA') return;
        if (isCodeLikeNode(node)) return; // 代码、路径、标识符不参与全量治理
        if (isIdentifierNode(node)) return; // 路径、文件/文件夹名、仓库名、作者名等保持原文
        // Fork: 官方中文正文里存在 ** 渲染残留和港台旧译法，先全量清理再翻译。
        // 直接改 nodeValue 会让后续 transText 基于清理后的文本命中词条。
        const cleaned = sanitizePageText(node.nodeValue || '');
        if (cleaned && cleaned !== node.nodeValue) node.nodeValue = cleaned;
        // Fork: 不能按 500 字符划门槛。GitHub 的 Cookie 声明整段只有 469 字符，
        // 旧逻辑会整段查词库失败后直接漏掉。只要一段里有多个句子就先拆句翻译，
        // 命中后返回；短句仍走原路径，避免无意义地重复查词库。
        const raw = node.nodeValue || '';
        if (node.length > 60 && /[.!?。！？]\s+/.test(raw)) {
            if (transLongTextNode(node)) return;
        }
        transElementAttrs(node, 'data'); // 翻译文本内容
    }

    /**
     * 翻译超长文本节点：按句末标点切分成短句，逐句查词库后拼回。
     * 只处理被确认是界面文案的容器（cookie 横幅、文档正文、状态页说明）；
     * 代码、pre、textarea 等由 ignoreSelectors / handleTextNode 前置检查排除。
     * @param {Text} node
     */
    function transLongTextNode(node) {
        const raw = node.nodeValue;
        if (!raw || !/[A-Za-z]{2}/.test(raw)) return false;
        // 先按整段查词库：词库里的隐私声明/政策正文是按整段落存的句子级长 key，
        // 整段命中率最高，且能一次替换整段，避免切句后碎片对不上词条。
        const whole = transText(raw, node);
        if (whole) { node.nodeValue = whole; return true; }
        // 整段未命中再按句末标点切分逐句翻译，覆盖词库按短句存的场景。
        const parts = raw.split(/((?<=[.!?。！？])\s+)/);
        if (parts.length < 2) return false;
        let changed = false;
        const rebuilt = parts.map(part => {
            if (!/[A-Za-z]{2}/.test(part)) return part; // 纯分隔符/中文原样
            const t = transText(part, node);
            if (t) { changed = true; return t; }
            return part;
        });
        if (changed) { node.nodeValue = rebuilt.join(''); return true; }
        return false;
    }

    /**
     * 处理元素节点
     * @param {Element} node - 元素节点
     */
    function handleElementNode(node) {
        // Fork: 悬停标签（title 属性）对所有元素统一翻译。
        // 上游只在 BUTTON/A/SPAN 分支翻 title，DIV/IMG/INPUT/LABEL 等元素的
        // 悬停提示（如「Star this repository」「Permalink…」）一直是英文。
        transElementAttrs(node, 'title');

        // 按标签分派；只有需要继续检查 tooltipped 的分支才走到末尾
        switch (node.tagName) {
            case "RELATIVE-TIME": { // 相对时间元素
                if (node.shadowRoot) {
                    transTimeElement(node.shadowRoot);
                    // Fork: shadow DOM 内容是异步渲染的，首次遍历时往往还是空的。
                    // 挂一个观察器，等文本出现/变化后再翻译，只挂一次。
                    if (!node.__ghTimeShadowObserved) {
                        node.__ghTimeShadowObserved = true;
                        try {
                            const obs = new MutationObserver(() => transTimeElement(node.shadowRoot));
                            obs.observe(node.shadowRoot, { childList: true, subtree: true, characterData: true });
                            transTimeElement(node.shadowRoot); // 再试一次，覆盖刚渲染的情况
                        } catch (e) { /* shadow 不可观察时忽略 */ }
                    }
                }
                transTimeElementTitle(node); // Fork: 翻译 title 属性里的完整日期
                return;
            }

            case "INPUT":
            case "TEXTAREA": { // 输入框和文本域
                // 标签本身已由通用遍历到达（不在忽略表里），这里只碰界面文案属性：
                // 文本域的子文本是默认值，由 handleTextNode 拦截，不在这里处理。
                //
                // 注意：这段在 #774（2026-08 把 input/textarea 加进忽略表）之前一直是生效的，
                // 后来被忽略表挡成死代码、改由旁路补翻；单管线重构后又回到这里。
                // 它翻译 value 是长期行为，不是误留的死代码——不要因为“看起来走不到”就删。
                transElementAttrs(node, 'ariaLabel'); // 可访问名称（占位符之外的屏幕阅读器文案）
                if (/^(?:button|submit|reset)$/.test(node.type)) {
                    // value 是按钮文案；只有 submit 带 name 时它同时是原生表单的提交值，
                    // GitHub 现在基本不用原生表单提交，暂不特判——若遇到提交异常先查这里
                    transElementAttrs(node.dataset, 'confirm'); // 确认对话框文本
                    transElementAttrs(node, 'value'); // 值属性
                } else {
                    transElementAttrs(node, 'placeholder'); // 占位符
                }
                return;
            }

            case "OPTGROUP": // 选项组
                transElementAttrs(node, 'label'); // 标签文本
                return;

            case "BUTTON": // 按钮
                transElementAttrs(node, [
                    'title',
                    'cancelConfirmText'
                ]);
                transElementAttrs(node.dataset, [
                    'confirm', // 确认文本
                    'confirmText', // 确认按钮文本
                    'confirmCancelText', // 取消按钮文本
                    'disableWith', // 禁用提示
                    'visibleText'
                ]);
                break;

            case "A":
            case "SPAN":
                transElementAttrs(node, 'title'); // 标题提示
                transElementAttrs(node.dataset, 'visibleText'); // 可见文本
                break;
        }

        // Fork: GitHub 新版 UI 的按钮普遍用 aria-label 而没有 tooltipped 类，
        // 上游只对 tooltipped 元素翻译 ariaLabel，导致「关闭导航菜单」等按钮提示一直是英文。
        // 对所有元素统一翻译 ariaLabel；无该属性的元素会在 transElementAttr 内直接跳过。
        transElementAttrs(node, 'ariaLabel');

        // 带有 tooltipped 样式的元素
        if (typeof node.className === 'string' && node.className.includes('tooltipped')) {
            transElementAttrs(node, 'ariaLabel');
        }

        // Fork: 用 getAttribute 统一兜底 title / alt / aria-label。
        // ariaLabel 的 DOM 属性与 getAttribute 在部分元素上不同步，且 alt/title 此前只在少数标签分支处理；
        // 这里对所有元素按真实属性翻译，保证悬停提示与图片说明不漏。
        if (node.getAttribute) {
            for (const a of ['title', 'alt', 'aria-label']) {
                const v = node.getAttribute(a);
                if (!v) continue;
                // Markdown 正文里的图片 alt 是仓库作者内容，不翻译
                if (a === 'alt' && isMarkdownImage(node)) continue;
                let r = transText(v, node);
                // 图片标签（alt）里的徽章式短文案词库无精确词条，用公式化翻译器兜底
                if (!r && a === 'alt') r = translateImageLabel(v);
                if (r) node.setAttribute(a, r);
            }
        }
    }

    /* =========================== 翻译功能 =========================== */

    /**
     * 翻译页面标题
     */
    function transTitle() {
        const { titleStaticDict, titleRegexpRules } = State.pageConfig;
        const text = document.title;
        let result = titleStaticDict[text];

        // 静态词条未命中才跑正则
        if (!result) {
            for (const [pattern, replacement] of titleRegexpRules) {
                const translated = text.replace(pattern, replacement);
                if (translated !== text) {
                    result = translated;
                    break;
                }
            }
        }

        // 应用翻译结果
        if (result) {
            document.title = result;
        }
    }

    /**
     * 翻译时间元素
     * @param {Element} element - 时间元素
     */
    function transTimeElement(element) {
        // Fork: relative-time 的 shadow DOM 内含 svg 图标 + 文本节点，
        // 直接整体覆盖 element.textContent 会破坏结构且被 React 重新渲染覆盖。
        // 改为遍历每个文本节点逐个翻译，保留 DOM 结构。
        if (!element) return;
        const applyRules = (text) => {
            let result = text.replace(/\bon\s+/gi, (match, offset) => offset === 0 ? " " : "");
            if (State.pageConfig) {
                const rules = State.pageConfig.regexpRules || [];
                for (const [pattern, replacement] of rules) {
                    const next = result.replace(pattern, replacement);
                    if (next !== result) result = next;
                }
            }
            return result;
        };
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
            const text = node.nodeValue;
            if (!text || !/[A-Za-z]{3}/.test(text)) continue;
            const result = applyRules(text);
            if (result !== text) node.nodeValue = result;
        }
    }

    /**
     * Fork: 翻译 <relative-time> 宿主元素的 title 属性（如 "Nov 15, 2026, 13:45 GMT+8"）。
     * 上游 handleElementNode 的 RELATIVE-TIME 分支只处理 shadowRoot，漏掉了 title。
     */
    function transTimeElementTitle(node) {
        const title = node.getAttribute && node.getAttribute('title');
        if (!title || !State.pageConfig) return;
        let result = title;
        for (const [pattern, replacement] of State.pageConfig.regexpRules || []) {
            const next = result.replace(pattern, replacement);
            if (next !== result) result = next;
        }
        if (result !== title) node.setAttribute('title', result);
    }

    /**
     * 翻译元素的单个属性
     * @param {Object} target - 元素对象或元素数据集
     * @param {string} attrName - 要翻译的属性名
     */
    function transElementAttr(target, attrName) {
        const text = target[attrName];
        if (!text) return;
        if (looksLikeIdentifierText(text)) return; // URL、路径、文件名等属性值保持原文

        // Docs 官方机翻也会写进 title / placeholder / aria-label / alt。
        // 先做中文质量治理，再查英文词库；治理本身命中时也要写回。
        const sanitized = sanitizePageText(text);
        const result = transText(sanitized, target, attrName);
        if (result) {
            target[attrName] = result;
        } else if (sanitized !== text) {
            target[attrName] = sanitized;
        }
    }

    /**
     * 批量翻译元素的多个属性
     * @param {Object} target - 元素对象或元素数据集
     * @param {string|string[]} attrs - 要翻译的属性名或属性名数组
     */
    function transElementAttrs(target, attrs) {
        if (Array.isArray(attrs)) {
            for (const attrName of attrs) transElementAttr(target, attrName);
        } else {
            transElementAttr(target, attrs);
        }
    }

    /**
     * 通过选择器翻译特定元素
     */
    function transBySelector() {
        State.pageConfig.transSelectors?.forEach(([selector, result]) => {
            const element = document.querySelector(selector);
            if (element) {
                element.textContent = result; // 应用翻译
            }
        });
    }

    /**
     * 翻译文本内容
     * @param {string} text - 要翻译的文本
     * @returns {string|boolean} 翻译后的文本或 false
     */
    function transText(text, target, attrName) {
        // 跳过不需要翻译的文本：不含英文字母和 , . 的文本一律不查词库
        //（空文本、纯数字、纯中文都落在这里；有英文的文本才可能命中词条或正则）
        if (!/[a-zA-Z,.]/.test(text) && State.pageConfig?.currentPageType !== 'docs') {
            return false;
        }

        // 清理文本：去除首尾空格和多余空白（\s 已覆盖不换行空格 \u00a0）
        const trimmedText = text.trim();
        const cleanedText = trimmedText.replace(/\s+/g, ' ');

        // 获取翻译
        const contextSig = buildContextSignature(cleanedText, target, attrName);
        const result = fetchTransResult(cleanedText, contextSig);
        if (result && result !== cleanedText) {
            return text.replace(trimmedText, result);
        }

        return false;
    }

    // 单页翻译结果缓存上限：文本重复率高（导航、按钮、时间），缓存命中率远高于随机内容，
    // 上限只是防止长时间会话里无限增长。
    const TRANS_CACHE_LIMIT = 5000;

    /**
     * 清空当前页面的翻译结果缓存 — 正则功能开关变化后必须调用，
     * 否则会命中「关闭正则时算出的未命中结果」而漏翻。
     */
    function resetTransCache() {
        if (State.pageConfig) State.pageConfig.transCache = new Map();
    }

    /**
     * 提取正则规则「一旦匹配就必然出现在文本里」的字面量，用来跳过不可能命中的规则。
     * 只认长度 >= 4 的纯字母连续段，并保守放弃以下情况：
     * - 带 i 标志（大小写不敏感，includes 会误判）
     * - 任意位置的 `|`（分支不共享字面量）
     * - 前后向断言 / 被可选量词修饰的组（字面量可能不出现）
     * - 字面量本身后跟可选量词（可能零次出现）
     * 返回 null 表示这条规则必须照常执行。
     * @param {RegExp} pattern
     * @returns {string|null}
     */
    function getRequiredLiteral(pattern) {
        if (!pattern || pattern.flags.includes('i')) return null;
        const source = pattern.source;
        if (source.includes('|')) return null;
        if (/\(\?<?[=!]/.test(source)) return null; // 前后向断言一律不参与
        // 右花括号用 charCode 表示，避免测试里按花括号配对提取函数时被字面量干扰
        const optional = char => char === '?' || char === '*' || char === String.fromCharCode(123);

        let best = '';
        let run = '';
        let inClass = false;
        const flush = end => {
            if (run.length >= 4 && !optional(source[end]) && run.length > best.length) {
                best = run;
            }
            run = '';
        };

        for (let i = 0; i < source.length; i += 1) {
            const char = source[i];
            if (char === '\\') {
                if (!inClass) flush(i); // 转义序列不是字面量字母
                i += 1;
            } else if (inClass) {
                if (char === ']') inClass = false;
            } else if (char === '[') {
                flush(i);
                inClass = true;
            } else if (char === ')') {
                if (optional(source[i + 1])) return null; // 整个组被可选量词修饰
                flush(i);
            } else if (char === '(' || char === '^' || char === '$') {
                flush(i);
            } else if (/[A-Za-z]/.test(char)) {
                run += char;
            } else {
                flush(i);
            }
        }
        flush(source.length);
        return best || null;
    }

    /**
     * 从词库获取翻译 — 直接读取 State.pageConfig
     * @param {string} text - 要翻译的文本
     * @returns {string|boolean} 翻译结果或 false
     */
    function fetchTransResult(text, contextSig) {
        if (!State.pageConfig) return false;
        // 命令、文档内部、代码正文是硬性不翻译范围，优先于词库整句命中：
        // 即使词库里存在同形键，命令行正文也不能被翻译。
        if (looksLikeCommandText(text)) return false;

        const pageConfig = State.pageConfig;

        // 语境整句：同一原文按 DOM 环境选译法，优先于裸词库整句命中。
        // 有语境词条的 text 一律绕开 text->译文 缓存：同一 text 在不同环境译法不同，
        // 缓存会让第一次的译法污染后续所有语境。
        if (contextSig && GH_CONTEXT_TERMS[text]) {
            const contextual = pickContextTranslation(text, contextSig);
            if (contextual !== null) {
                MissedTermsManager.cleanup(text, pageConfig.currentPath);
                return contextual;
            }
        }

        // 未命中词条记录依赖「每次查询都记账」，开启时绕开缓存以保证行为不变（仅开发者模式）。
        const cache = State.featureSet.enable_missedTerms ? null : pageConfig.transCache;
        if (cache) {
            const cached = cache.get(text);
            if (cached !== undefined) return cached;
        }

        let result = false;

        // 匹配顺序：整句精确匹配词库优先；整句没命中，才继续向下走正则兜底。
        const staticResult = pageConfig.staticDict[text];
        if (typeof staticResult === 'string') {
            result = staticResult;
        } else if (State.featureSet.enable_RegExp) {
            // 正则规则查找：先用「必然出现的字面量」跳过不可能命中的规则
            const { regexpPrefilters, regexpRules } = pageConfig;
            for (let index = 0; index < regexpRules.length; index += 1) {
                const required = regexpPrefilters?.[index];
                if (required && !text.includes(required)) continue;
                const [pattern, replacement] = regexpRules[index];
                const translated = text.replace(pattern, replacement);
                if (translated !== text) {
                    result = translated;
                    break;
                }
            }
        }

        if (result !== false) {
            // 命中的词条可能还挂在未命中记录里：命中即清理
            MissedTermsManager.cleanup(text, pageConfig.currentPath);
        } else if (State.featureSet.enable_missedTerms) {
            // 未命中才记账，并刷新菜单里的计数
            MissedTermsManager.record(text, pageConfig.currentPath);
            refreshMenuStates();
        }

        if (cache) {
            if (cache.size >= TRANS_CACHE_LIMIT) cache.clear();
            cache.set(text, result);
        }

        return result;
    }

    /* =========================== 远程翻译 =========================== */

    /**
     * 为每个还没挂载的描述元素添加翻译按钮
     * @param {string} selector - 描述元素的选择器
     */
    function transDesc(selector) {
        for (const host of document.querySelectorAll(selector)) {
            // 按钮或翻译结果已在描述后面：重复调用不叠按钮
            if (host.nextElementSibling?.matches('.translate-button, .translation-result')) {
                continue;
            }

            const button = document.createElement('div');
            button.classList.add('translate-button');
            button.textContent = '翻译';
            button.addEventListener('click', () => handleTransClick(button, host));
            host.after(button);
        }
    }

    /**
     * 处理翻译按钮点击事件
     * @param {Element} button - 翻译按钮元素
     * @param {Element} element - 要翻译的元素
     */
    function handleTransClick(button, element) {
        if (button.disabled) return;
        button.disabled = true; // 防止重复点击

        const descText = element.textContent.trim();
        if (!descText) {
            button.disabled = false;
            return;
        }

        // 发起远程翻译请求
        requestRemoteTrans(descText)
            .then(result => {
                showTransResult(element, button, result);
            })
            .catch(error => {
                console.error('翻译失败:', error);
                button.disabled = false; // 启用按钮以允许重试
            });
    }

    /**
     * 显示翻译结果
     * @param {Element} element - 原始元素
     * @param {Element} button - 翻译按钮
     * @param {string} result - 翻译结果
     */
    function showTransResult(element, button, result) {
        const { name, url } = CONFIG.TRANS_ENGINES[State.transEngine];

        // 创建结果容器 — 结构与不可信文本分离，防止 XSS
        const resultContainer = document.createElement('div');
        resultContainer.className = 'translation-result';
        resultContainer.innerHTML = `
            <span class="translation-credit">
                由 <a target='_blank' href='${url}'>${name}</a> 翻译👇
            </span>
            <br/>
            <div class="translation-content"></div>
        `;

        // API 响应文本使用 textContent，禁止 HTML 解析
        resultContainer.querySelector('.translation-content').textContent = result;

        // 移除按钮并显示结果
        button.remove();
        element.after(resultContainer);
    }

    /**
     * 请求远程翻译API
     * @param {string} text - 要翻译的文本
     * @returns {Promise<string>} 翻译结果
     */
    async function requestRemoteTrans(text) {
        const { url_api, method, headers, getRequestData, responseIdentifier } =
            CONFIG.TRANS_ENGINES[State.transEngine];
        const requestData = getRequestData(text);

        // 使用GM_xmlhttpRequest发起跨域请求
        const responseText = await new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method,
                url: url_api,
                headers,
                data: method === 'POST' ? JSON.stringify(requestData) : null,
                params: method === 'GET' ? requestData : null, // For GET requests
                timeout: 10000, // 10秒超时
                onload: res => resolve(res.responseText),
                onerror: reject,
            });
        });

        // 从响应中提取翻译结果；解析失败与结果缺失都以 reject 结束
        const result = getNestedProperty(JSON.parse(responseText), responseIdentifier);
        if (!result) throw new Error('翻译结果无效');
        return result;
    }

    /**
     * 安全获取嵌套对象属性
     * 支持路径格式如 'biz[0]?.sectionResult[0]?.dst'
     *   - '?.' 在路径中作为可选链标记被忽略，实际按强制访问处理
     * @param {Object} obj - 目标对象
     * @param {string} path - 属性路径
     * @returns {*} 属性值或 undefined
     */
    function getNestedProperty(obj, path) {
        // 移除路径中的 ?. 标记（讯飞API返回的路径表示可选，但此处按强制处理）
        const cleanPath = path.replace(/\?\./g, '.');
        return cleanPath.split('.').reduce((acc, part) => {
            if (!acc) return undefined;
            const match = part.match(/^(\w+)(?:\[(\d+)\])?$/);
            if (!match) return undefined;
            const key = match[1];
            const index = match[2];
            // 处理数组索引或对象属性
            return index !== undefined ? acc[key]?.[index] : acc[key];
        }, obj);
    }

    /* =========================== 未命中词条管理器 =========================== */
    const MissedTermsManager = {
        /**
         * 未命中词条数据结构（简洁模式）
         * {
         *   [pathname]: {
         *     "原始文本1": "",
         *     "原始文本2": "",
         *     ...
         *   }
         * }
         */
        data: GM_getValue("missedTerms", {}),

        /**
         * 记录未命中词条
         * @param {string} text - 未翻译的文本
         * @param {string} path - 当前页面路径
         */
        record(text, path) {
            if (!path) return false;
            const bucket = this.data[path] || (this.data[path] = {});
            if (text in bucket) return false; // 词条已存在

            bucket[text] = "";
            this.save();
            return true; // 新增词条
        },

        /**
         * 清理已命中的词条
         * @param {string} text - 已翻译的文本
         * @param {string} path - 当前页面路径
         */
        cleanup(text, path) {
            const bucket = path ? this.data[path] : null;
            if (!bucket || !(text in bucket)) return false;

            delete bucket[text];

            // 如果该路径下没有词条了，删除路径条目
            if (Object.keys(bucket).length === 0) delete this.data[path];
            this.save();
            return true;
        },

        /**
         * 清空所有词条
         */
        clearAll() {
            this.data = {};
            this.save();
        },

        /**
         * 获取统计信息
         * @returns {Object} 统计信息
         */
        getStats() {
            const paths = Object.keys(this.data);
            const totalTerms = paths.reduce((sum, path) =>
                sum + Object.keys(this.data[path]).length, 0
            );
            return { totalPaths: paths.length, totalTerms: totalTerms };
        },

        /**
         * 导出数据
         * @returns {Object} 导出数据
         */
        exportData() {
            const data = this.data;
            const stats = this.getStats();
            return {
                metadata: {
                    exportedAt: new Date().toISOString(),
                    version: "1.0",
                    ...stats
                },
                data
            };
        },

        /**
         * 保存数据到存储
         */
        save() {
            GM_setValue("missedTerms", this.data);
        }
    };

    /* =========================== 用户菜单 =========================== */

    /**
     * 1. 动态菜单管理
     */
    function refreshMenuStates() {
        // 注销所有动态菜单
        Object.values(State.dynamicMenus).forEach(id => GM_unregisterMenuCommand(id));
        State.dynamicMenus = {};

        // 仅开发者模式下显示未命中词条相关菜单
        if (!CONFIG.DEV) return;

        // 切换菜单
        const toggleLabel = `未命中词条记录：${State.featureSet.enable_missedTerms ? "开" : "关"}`;
        State.dynamicMenus.toggle = GM_registerMenuCommand(toggleLabel, () => {
            const newState = !State.featureSet.enable_missedTerms;
            State.featureSet.enable_missedTerms = newState;
            GM_setValue("enable_missedTerms", newState);

            if (!newState) {
                MissedTermsManager.clearAll();
                GM_notification("未命中词条记录已禁用，所有记录已清空");
            } else {
                GM_notification("未命中词条记录已启用");
            }

            refreshMenuStates();
        });

        // 启用 + 有词条时显示导出和清空菜单
        if (State.featureSet.enable_missedTerms) {
            const stats = MissedTermsManager.getStats();
            const hasData = stats.totalTerms > 0;

            if (hasData) {
                // 导出菜单
                State.dynamicMenus.export = GM_registerMenuCommand(
                    `📥 导出未命中词条 (${stats.totalTerms}条)`,
                    () => {
                        const exportData = MissedTermsManager.exportData();
                        const blob = new Blob([JSON.stringify(exportData, null, 2)], {
                            type: "application/json"
                        });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = `GitHub_未命中词条_${new Date().toISOString().split('T')[0]}.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                    }
                );

                // 清空菜单
                State.dynamicMenus.clear = GM_registerMenuCommand(
                    "🗑️ 清空未命中词条",
                    () => {
                        if (confirm(`确定要清空所有未命中词条吗？\n共 ${stats.totalPaths} 个页面，${stats.totalTerms} 个词条`)) {
                            MissedTermsManager.clearAll();
                            GM_notification("未命中词条记录已清空");
                            refreshMenuStates();
                        }
                    }
                );

                // 查看统计菜单
                State.dynamicMenus.stats = GM_registerMenuCommand(
                    "📊 查看统计",
                    () => {
                        const s = MissedTermsManager.getStats();
                        GM_notification({
                            title: "未命中词条统计",
                            text: `页面数: ${s.totalPaths}\n词条数: ${s.totalTerms}`,
                            timeout: 5000
                        });
                    }
                );
            }
        }
    }

    /**
     * 2. 静态菜单创建
     * @param {Object} config - 菜单配置
     */
    function createMenuCommand(config) {
        const { label, key, callback } = config;
        let menuId;

        // 菜单标签直接显示当前状态（开/关），一眼可辨，不用猜“启用/禁用”这类动作词
        const getMenuLabel = () =>
            `${label}：${State.featureSet[key] ? "开" : "关"}`;

        // 切换功能状态
        const toggle = () => {
            const newState = !State.featureSet[key];
            // 保存到存储
            GM_setValue(key, newState);
            State.featureSet[key] = newState;
            // 显示通知
            GM_notification(`${label}已${newState ? '启用' : '禁用'}`);

            // 执行回调
            callback?.(newState);

            // 重新注册菜单（更新标签）
            GM_unregisterMenuCommand(menuId);
            menuId = GM_registerMenuCommand(getMenuLabel(), toggle);
        };

        // 初始注册菜单
        menuId = GM_registerMenuCommand(getMenuLabel(), toggle);
    }

    /**
     * 3. 主菜单设置
     */
    function setupMenuCommands() {
        const menuConfigs = [
            {
                label: "正则功能",
                key: "enable_RegExp",
                callback: (enabled) => {
                    // 缓存里可能存着「关闭正则时算出的未命中结果」，切换后必须先失效
                    resetTransCache();
                    if (enabled && State.pageConfig) traversePage('菜单触发遍历');
                }
            },
            {
                label: "描述翻译",
                key: "enable_transDesc",
                callback: (enabled) => {
                    if (enabled) {
                        mountDescButton();
                    } else {
                        // 禁用描述翻译，移除所有按钮；重新启用时再挂
                        document.querySelectorAll('.translate-button')
                            .forEach(button => button.remove());
                    }
                }
            },
            {
                label: "Docs 官方机翻重译",
                key: "docs_force_en",
                callback: () => {}
            }
        ];

        // 为每个配置创建静态菜单
        menuConfigs.forEach(config => createMenuCommand(config));

        // 初始化动态菜单
        refreshMenuStates();
    }

    /**
     * 总开关菜单：独立于 startDomWork 注册，总开关关闭时也能在油猴菜单里重新打开。
     * 切换会 reload 页面——关闭时恢复站点原文，开启时重新注入译文。
     */
    function setupMasterMenu() {
        let menuId;
        const label = () => `汉化总开关：${State.featureSet.ghcn_master ? '开' : '关'}`;
        const toggle = () => {
            const next = !State.featureSet.ghcn_master;
            GM_setValue('ghcn_master', next);
            State.featureSet.ghcn_master = next;
            GM_notification(`汉化已${next ? '开启' : '关闭'}，即将刷新页面`);
            GM_unregisterMenuCommand(menuId);
            menuId = GM_registerMenuCommand(label(), toggle);
            setTimeout(() => location.reload(), 60);
        };
        menuId = GM_registerMenuCommand(label(), toggle);
    }

    /**
     * 弹窗开关兜底：gm-shim 直接改 GM 值后会派发这个事件。
     * 即使主脚本没有注册菜单（例如 Docs 中文页路径未命中词库），
     * 弹窗里的开关也能即时生效。
     */
    function setupPopupFeatureListener() {
        window.addEventListener('ghcn-feature-toggle', event => {
            const detail = event && event.detail;
            if (!detail || !Object.prototype.hasOwnProperty.call(State.featureSet, detail.key)) return;
            const value = !!detail.value;
            State.featureSet[detail.key] = value;
            GM_setValue(detail.key, value);

            if (detail.key === 'ghcn_master') {
                // 总开关影响整页 DOM，必须刷新才能恢复原文 / 重新注入译文
                setTimeout(() => location.reload(), 60);
            } else if (detail.key === 'enable_RegExp') {
                resetTransCache();
                if (value && State.pageConfig) traversePage('弹窗开关触发遍历');
            } else if (detail.key === 'enable_transDesc') {
                if (value) {
                    mountDescButton();
                } else {
                    document.querySelectorAll('.translate-button')
                        .forEach(button => button.remove());
                }
            }
            refreshMenuStates();
        });
    }

    /* =========================== 启动 =========================== */
    init();
})(window, document);
