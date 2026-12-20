# 根据教学任务卡生成微课

本地模板有两个。数学用两份楼梯推导连续自然数求和，可改末尾练习。美术用馆藏版画《神奈川冲浪里》比较轮廓、定位船只和讨论远近，可改画面上的教学文字。两者都输出 32 秒 1080 × 1920 竖屏视频、合成配乐和音效、独立字幕、检查记录及配套课堂练习。画面已有教学文字，没有真人或合成人声。课堂练习要与 MP4 放在同一目录，用浏览器打开。独立 MP4 没有按钮。

## 使用方式

本机的项目根目录提供“制作微课.cmd”。双击在制作台选择示例或粘贴任务卡，检查后生成。也可以把单个 JSON 文件拖到启动器上。输出在 output 的独立目录。智能体生成的内容需要人带到本地，程序没有连接任何在线模型。

在本技能目录中运行如下 PowerShell。新电脑需 Python 3.10+、numpy、Node.js、可由 Node 加载的 @napi-rs/canvas、可解码 H.264 并编码 libx264 和 AAC 的 FFmpeg，以及可用的中文字体。图形窗口另需 tkinter。可用 FFMPEG_BINARY、LESSON_NODE 和 NODE_PATH 指向已安装的依赖。程序优先查找本机 Codex 所带的 Node，支持 PATH 上的 Node，支持 imageio-ffmpeg。字体使用微软雅黑和华文中宋，换系统后检查中文。

```powershell
$py="$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"
& $py -X utf8 scripts/render_card.py assets/examples/示范任务_8层.json --check-only
& $py -X utf8 scripts/render_card.py assets/examples/示范任务_8层.json 成片-数学-v1
& $py -X utf8 scripts/render_card.py assets/examples/示范任务_名画.json 成片-名画-v1
```

## 数据范围

- 数学使用 {"template":"staircase","layers":8}。练习层数为 6 至 15 的整数，例题固定为五层。检查程序列举每一格和旋转后的坐标，验证无重叠且铺满长方形。改变 layers 后检查 24 秒到片尾、最后两条字幕、练习的选项与独立解释题。本地课堂练习另出一道未讲过的层数题。
- 美术见 [完整名画任务卡](../assets/examples/示范任务_名画.json)。每句 1 至 22 个字符，不换行。固定图像决定位置和对错。opening 请学生比较，look 引导观察甲，first 解释浪尖，second 描述远峰，reveal 固定为“乙，才是富士山。”，frame 谈构图，ask 请找船，answer 以“三艘船，”开头，question 追问浪和山看上去谁更高，principle 与 meaning 说明近大远小。更换画作时重新设计取景、坐标与题目。不要直接替换图片。检查程序核对文件指纹、字段和几个句式，不能识别所有矛盾。图像源自 [大都会艺术博物馆藏品 JP2972](https://www.metmuseum.org/art/collection/search/56353)，开放标注为 Public Domain。原始馆藏记录在 assets/wave。
- 学生在配套网页到达两个提问点时暂停。答错后给提示，可重看和再答。片尾有迁移题和对照要点，学生主动导出时才生成自测 JSON。记录仅含本次作答和自行输入的解释，提醒不要填写个人资料。首次答对、再答和开放说明分开解读，题目的作答时间含思考或停留，不能直接视为能力或教学效果。

使用其他主题时，根据原始材料设计新的镜头与检查方法。优先选用真实演示或针对学科编写画面，再用 [媒体工具](media.md) 组装与检查。
