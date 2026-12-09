# FXEA — Static Website (Cloudflare Pages ready)

面向海外 FX/CFD 经纪商的 B2B 官网。纯静态多页面，无构建工具、无框架、无后端依赖，整个文件夹可直接上传部署到 **Cloudflare Pages**。

> 品牌为 FXEA，Logo 已置于 `assets/logo.png`；域名、邮箱等仍为占位内容，上线前按下方清单替换。

## 目录结构

```
broker-site/
├── index.html          # 首页（英文，默认语言）
├── crm.html            # Broker CRM 产品页
├── bridge.html         # Liquidity Bridge 产品页
├── features.html       # 功能总览 / 对比表
├── contact.html        # 预约演示表单页（Formspree）
├── 404.html            # Cloudflare Pages 自定义 404
├── sitemap.xml         # 站点地图（25 个 URL，含 hreflang 互链）
├── robots.txt          # 搜索引擎抓取规则（域名占位）
├── _headers            # 安全头 + 缓存策略（Cloudflare Pages 专用）
├── zh/                 # 简体中文版（同样 5 个页面）
├── es/                 # 西班牙语版
├── ja/                 # 日语版
├── ar/                 # 阿拉伯语版（RTL 从右到左）
└── assets/
    ├── style.css       # 全站共享样式（含语言切换器与 RTL 适配）
    ├── main.js         # 汉堡导航 + 表单校验/提交（原生 JS，无依赖）
    ├── logo.png        # 站点标识（顶栏 Logo + favicon + apple-touch-icon）
    └── images/
        └── og-cover.jpg  # 社交分享封面（og:image）
```

## 多语言说明

- 5 个语言版本：英文（根目录）、`zh`、`es`、`ja`、`ar`，每语言 5 个页面完全独立，URL 形如 `/ja/crm.html`
- 页面互链：每页 `<head>` 中都有全套 `hreflang` 标签（含 `x-default`），`sitemap.xml` 同步声明 alternates，搜索引擎可分别收录
- 语言切换入口有两处：顶栏右上角的「地球图标 + 当前语言」下拉按钮（移动端同样可见），以及页脚的语言链接行；点击后跳到当前页面对应的语言版本
- 阿拉伯语页面 `<html lang="ar" dir="rtl">`，样式表中已针对 RTL 调整表格对齐与字距
- 表单提示文案（发送中 / 成功 / 失败）通过表单 `data-msg-*` 属性区分语言，JS 读取后展示
- 新增语言时：复制一个语言目录，改 `<html lang>`、页面文案与所有 `hreflang`/语言链接即可

## 本地预览

在本目录下任选一条命令：

```bash
# Python（Windows/macOS/Linux 自带或常见）
python -m http.server 8080

# 或 Node
npx serve .
```

然后打开 http://localhost:8080 。不要直接双击 HTML 用 `file://` 打开（JS 与表单行为受限）。

## 部署到 Cloudflare Pages

### 方式一：直接上传（最快）
1. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Upload assets**
2. 把本目录整个文件夹拖进去（保持上面的结构，`_headers`、`404.html` 会被自动识别）
3. 填项目名，部署完成后获得 `*.pages.dev` 域名

### 方式二：连接 Git 仓库
1. 本目录推送到 GitHub / GitLab
2. Pages 项目选择该仓库
3. 构建命令留空，输出目录填 `/`（若仓库根即站点根）
4. 后续 push 自动重新部署

> `_redirects` 当前未配置（无重定向需求）。如需要，在根目录新建 `_redirects`，例如：
> `/old-page /contact.html 301`

## 上线前替换清单

| 位置 | 占位内容 | 改成 |
|------|----------|------|
| 全局搜索 `fxea.dpdns.org` | 占位域名（canonical / og:url / sitemap.xml / robots.txt / og:image） | 你的真实域名 |
| 所有页面顶部 / 页脚品牌 | `FXEA` 文字与 `assets/logo.png` | 正式公司名 / 高清 Logo |
| `contact.html` 邮箱 | `sales@fxea.dpdns.org`、`support@fxea.dpdns.org` | 真实邮箱 |
| `contact.html` 表单 `action` | `https://formspree.io/f/YOUR_FORM_ID` | 你的 Formspree 表单 ID |
| 页面 `<title>` / `meta description` | 英文示例文案 | 按定位微调 |

## 联系表单（Formspree）接入步骤

1. 在 [formspree.io](https://formspree.io) 注册并新建 Form，得到形如 `f/abcdwxyz` 的 ID
2. 把 `contact.html` 中表单 `action="https://formspree.io/f/YOUR_FORM_ID"` 的 `YOUR_FORM_ID` 替换为该 ID
3. 完成。`assets/main.js` 会用 fetch 提交并显示成功 / 失败提示；未配置 ID 时页面会明确提示"表单端点未配置"
4. 已内置反垃圾蜜罐字段（`_gotcha`）与 HTML5 前端校验（必填、邮箱格式、最小长度）

## 风格与性能说明

- 深色金融科技风：深蓝底 `#0a101f` + 青蓝主色 `#22d3ee`，当前页导航高亮，全站统一 Book a Demo 按钮
- 响应式：≤820px 启用汉堡菜单；支持键盘访问（skip link、aria-expanded、focus-visible）与 `prefers-reduced-motion`
- 图标全部为内联 SVG；`og-cover.jpg` 位于 `assets/images`，新增照片类图片优先 WebP 并加 `loading="lazy"` 和 `alt`
- SEO：每页独立 title / description / canonical / OG 标签、语义化标签（header / nav / main / footer）
- 安全与缓存：`_headers` 配置 CSP、X-Frame-Options、nosniff、Referrer-Policy 等；HTML 不缓存，静态资源缓存 1 天
- 页脚含合规免责声明：不构成投资建议、不作收益承诺
