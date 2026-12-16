# Ziwei Luo 的学术主页

[访问主页](https://algolzw.github.io/) · [查看部署状态](https://github.com/Algolzw/Algolzw.github.io/actions)

## 修改内容

英文主页位于 [`/`](_pages/about.md)，中文主页位于 [`/zh/`](_pages/zh.md)。两页共用论文列表、头像和社交链接。更新简介、动态、经历、项目和奖项时，请分别编辑两份 Markdown。导航和按钮文案在 [`_data/home_labels.yml`](_data/home_labels.yml)。

点击头像上的文档图标可在站内预览简历。预览和下载共用页面的 `cv` 字段。更新时直接替换 `files/ziwei-luo-cv-en.pdf` 和 `files/ziwei-luo-cv-zh.pdf`，无需另生成预览图。两个文件发布后均可公开访问。

预览器在点击时加载本站的 PDF.js。升级时请同步更新 `assets/js/cv-preview.js` 中的版本目录和 `assets/pdfjs/` 下的文件。当前使用 `pdfjs-dist` 的 `legacy/build` 中两个压缩模块（扩展名改为 `.js`），以及中文字体所需的 `cmaps/Adobe-GB1-UCS2.bcmap` 和对应许可文件。

在 GitHub 打开下表中的文件，点击铅笔编辑，选择 **Commit changes** 并提交到 `master`。GitHub Pages 构建完成后，刷新主页即可。也可以在本地修改，检查差异后提交并推送。

| 内容 | 文件 | 修改位置 |
| --- | --- | --- |
| 个人简介 | [`_pages/about.md`](_pages/about.md) | 第二个 `---` 下方的 Markdown 段落 |
| 新闻、经历、项目 | [`_pages/about.md`](_pages/about.md) | `news`、`experience`、`projects` 各列表 |
| 审稿、教学、奖项 | [`_pages/about.md`](_pages/about.md) | `service`、`awards` |
| 论文和筛选 | [`_data/publications.yml`](_data/publications.yml) | 每篇论文是一条记录，按文件顺序展示 |
| 姓名、邮箱、所在地、头像和社交账号 | [`_config.yml`](_config.yml) | `title`、`description` 和 `author`，其中 Twitter、GitHub、LinkedIn 填用户名 |
| 头像和论文配图 | [`images/`](images/) | 上传图片后核对文件名和大小写 |
| 布局、配色和动画 | [模板](_layouts/home.html)、[样式](assets/css/profile.css)、[高斯动画](assets/js/diffusion.js) | 日常更新内容时无需修改 |

## 添加新闻

在 `_pages/about.md` 的 `news:` 下方插入一行，最新的放在最前面。使用空格缩进，保留原有的 `news:`。首页默认显示前五条。

```yaml
  - ["Jan 2027", "A new paper on **diffusion models** is available."]
```

## 添加论文

将配图放进 `images/`，再把下列示例复制到 `_data/publications.yml` 顶部，替换示例内容。中英文主页默认显示第一个分类「精选」。点击「全部」会一次显示所有论文，其他分类超过五篇时可展开查看。

```yaml
- title: "Paper title"
  authors: "Ziwei Luo†, Coauthor†"
  venue: "Conference 2027"
  topics: ["diffusion", "vision"]
  image: "paper-figure.png"
  paper: "https://example.org/paper"
  code: "https://github.com/owner/repo"
  project: "/project-name/"
  tweet: "https://x.com/username/status/123"
  summary: "One sentence describing the main result."
  summary_zh: "用一句话概括主要结果。"
```

- 暂时没有图片、代码、项目页、推文或摘要时，删除对应的整行。
- `image` 只填文件名。GitHub 仓库链接会自动显示该仓库的 Star 徽章。作者名后的 `†` 自动显示为上标。
- `summary_zh` 留空时，中文版会显示英文摘要。论文标题和作者共用原文。
- 在论文的 `topics` 列表里加入 `"selected"`，即可同时收录到英文页的 Selected 和中文页的精选中。移除此项即可取消精选，保留原有研究方向。
- 研究方向可选 `diffusion`、`vision`、`language`、`rl`。新分类需先在两个页面的 `topics` 下添加相同的键名和各自的显示名。
- 如要同时在 Projects 栏展示项目，另在 `_pages/about.md` 的 `projects` 列表中添加一行。

## 本地预览

安装与项目兼容的 Ruby 和 Bundler 后，在仓库根目录运行 `bundle install` 和 `bundle exec jekyll serve`，打开 [本地首页](http://127.0.0.1:4000/)。修改 `_config.yml` 后要重启服务。不要直接编辑自动生成的 `_site/`。
