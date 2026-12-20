# 课影工坊

**一句话、一个知识点，或一页课本。把学生卡住的地方，做成一段能看懂的动画、一张能动手试的图和一份可修改的课件。**

[下载完整教师包](https://github.com/C137Chunluren/keying-studio/releases/latest/download/multisubject-lesson-video.zip)　·　[下载完整仓库 ZIP](https://github.com/C137Chunluren/keying-studio/archive/refs/heads/main.zip)　·　[查看理科互动设计](multisubject-lesson-video/references/interactive.md)

![离线样片馆，火柴人调试课和同类换题入口](docs/样片馆.jpg)

## 第一次使用

1. 下载上面的教师包并**解压**，也可用绿色 **Code → Download ZIP** 下载本仓库，再进入 `multisubject-lesson-video` 文件夹。
2. 双击 `assets/课影工坊.html`。用近期版 Edge、Chrome 或 Firefox 打开，能离线观看、切换同风格的换题片、试用互动实验。源码版请保留 assets 整个目录。
3. 想让 AI 制作新课，把完整的 `multisubject-lesson-video` 文件夹交给支持本地 Skill 的 AI 助手安装。使用 Codex 时，也可将它放到个人文件夹下的 `.codex/skills/`，重启或新开会话。先让助手读 SKILL.md。若平台只有对话权限，可先让它设计分镜，在有本地文件和运行权限的电脑上制作。

> 打开课影工坊。我在教大学物理，学生不明白为什么销还在转，滑杆却停下来了。帮我先做一个能拖动的图，再配一道课堂判断题。

也可以直接发一个知识点、教材中的指定页，或者让助手推荐三个选题。文字仅是示例。

## 带进教室

- **样片馆**　43 种讲法，按内容编排成 49 组，共 91 部样片与对照。主片内可切换不同题目。含有声作品、无声试映和片段，逐项标注。已有课例能帮助选风格，新题需按内容重新设计。
- **理科互动**　先猜滑杆方向，再把曲柄从 22° 转到 30° 和 60°。调整槽角，保存成一份离线 HTML。也可以试割线趋近切线、波的叠加。网页的原图对照只在本机发生。读懂新题图、为新问题生成控件与模型由有视觉能力的 AI 助手完成。
- **设备助手**　没有独立显卡也能看片、操作图形。需要制片时请助手检查电脑、匹配官方工具，先出轻量预览。新视频、语音、三维镜头和 PPT 的依赖随任务而异。
- **课堂材料**　可以只要一个图，也可制作短片、分段讲稿、字幕、可编辑 PPT 和课堂练习。请教师在授课前核对假设、术语与答案。

![斜槽机构课堂实验，可拖动曲柄、改变槽角和观察换向](docs/课堂实验.jpg)

**课堂上可以这样试**　把斜槽设为 60°，请学生先判断滑杆在哪里停下来。拖过 30° 时滑杆瞬间停下，但销 A 仍在运动。把斜槽设为 45°，让学生自己找出两次换向。右上角“保存互动页”可以把当前条件带到另一台电脑。

## 进阶用法

在技能目录中，助手可以用 Python 3.10+ 执行以下命令。离线看片不需要命令行。

```text
python scripts/open_studio.py open --portable
python scripts/open_studio.py doctor --task film --light
python scripts/open_studio.py route --list
python scripts/open_studio.py interactive --model slot --out 斜槽课堂.html
```

[设备与工具](multisubject-lesson-video/references/device.md) · [拍摄和课件](multisubject-lesson-video/references/director.md) · [专项路由](multisubject-lesson-video/references/dispatch.md)

## 使用范围

这是 AI 辅助的课堂创作与示范项目。样片、预置脚本和 AI 针对新题的创作有各自的适用条件。新题请核对定义、边界、教材来源和生成结果。不含大模型权重、私人音色、密钥或商业软件。工具页仅在点击链接或请求联网检测时访问外部站点。先遮住姓名和学号，不要将无关资料发给模型。

片库“使用与来源”和各专项中的出处记录用于追溯作品。馆藏图像保留各机构的来源与许可说明，第三方工具、字体和素材遵守各自许可。本仓库未授予对第三方内容的额外权利。
