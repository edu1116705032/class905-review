# 905 班期中复盘 · 三合一手机版

一个横屏优先的手机入口页，顶部三个按钮切换三种内容。

| 按钮 | 内容 | 说明 |
|---|---|---|
| ① 针对七班 | `a/` | 37 页网页版复盘（10 种语言、3 种风格） |
| ② 905 期中 | `b/` | 14 页网页版复盘，含东莞高中分数线页 |
| ③ 学情 PPT | `c/` | 39 页原版 PPT，已导出为图片，可左右滑动翻页 |

## 结构

```
index.html      入口页（三个按钮 + 全屏横屏）
a/              网页 A
b/              网页 B（含 schools.html）
c/index.html    幻灯片查看器
c/s01.jpg…      39 页幻灯片图片
```

## 本地预览

```bash
python -m http.server 8811
# 打开 http://127.0.0.1:8811/
```

## 部署到 GitHub Pages

1. 新建一个 **Public** 仓库（名字随意，例如 `class905-review`）。
2. 在本目录执行：

```bash
git remote add origin https://github.com/<你的用户名>/class905-review.git
git branch -M main
git push -u origin main
```

3. 仓库 → Settings → Pages → Source 选 `Deploy from a branch`，Branch 选 `main` / `root`，保存。
4. 等 1 分钟左右，地址是 `https://<你的用户名>.github.io/class905-review/`。

目录里已经放好 `.nojekyll`，避免 GitHub 用 Jekyll 处理静态文件。
