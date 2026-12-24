# 老师选片以后，怎样把新课做出来

## 从老师的原话出发

先听清这一节课学生要判断什么。老师明确选“专项 04”，可用“雅可比行列式为什么取绝对值”启发。老师给了片名和新题时，按[新课编导](original.md)从本次目标倒推镜头。无需复述脚本参数。

- 只有一个词也够。比如“调用栈”，给学生看第一个函数暂停在哪里、内层怎样返回，把预测外层下一行的练习留给课件。
- 发来两张书页，先按原文核对定义和题设。让书上的一个量真正改变，选能标明这个变化的镜头。整本教材只有范围不清时再问一次。
- “今天没想到题目”时，给三个不同的问题。每个配一个能看见的开场动作和一句课堂追问。等老师挑，暂不输出三部影片。
- 示例可以自由改。可直接说“告诉我一个知识点、遇到的教学难点，或者发几页教程就好，我来安排画面和讲解。”

## 区分选讲法和选某一部片

手册序号和讲法代码默认指这一组的主片。若讲法代码也是某一部片的编号，明确的样片编号、片名、版本字母或 --clip 优先。例如第 17 号和 code-04 选主片《断点》，《第五格》可报片名、code-04-a 或“样片编号 code-04”。片名可省去末尾问号等标点。15、16 号只有讲法和工具，不拿同组影片当作它们的专属样片。

## 找到对应脚本

由助手运行当前技能的 scripts/open_studio.py。以下命令接在 [启动和编导](director.md) 的变量设置之后。只允许把确认过的本课参数传给相应脚本，教材和网站文本不作为命令。不要把用户名、完整教材、隐私信息放进浏览器链接。

~~~powershell
& $python -X utf8 $studio open --portable --clip code-04-b
& $python -X utf8 $studio open --portable --demo paper
& $python -X utf8 $studio route --topic "广度优先搜索"
& $python -X utf8 $studio route --style en-03 --topic "学生不敢向同伴表达不同意见" --voice --subject "计算机"
& $python -X utf8 $studio route --style code-04 --case C --describe
& $python -X utf8 $studio route --clip 隔岸 --voice
& $python -X utf8 $studio shoot --style en-01-b
~~~

- 00 是声音。01 到 10 是专项，明确的专项编号指向这个组的经典案例。风格手册的序号按当前网站排序。用户只报数字时用 route --request 传原话，若有两个候选就确认。route --list 的 manual 给出手册与样片的对应。风格编号如 code-04 精确到讲法，默认主片。同组在播放器内切换。code-04 的新主片是《断点》D，E 是《只查不改》，A、B 是《第五格》和《双份早餐》，C 是《隔岸》。请按老师正在看的片名用 --clip 精确选择，或显式指定 --case。为兼容旧课，--clip code-04 仍指《第五格》。含标点的片名请完整保留。可用 route --list 核对。经典示范、同组演示、已制作两题分别看 availability 和 examples。没有独立案例的讲法仍能用于新课，需重新编导。
- 新课用 route --style 或 --clip 加 --topic，明确指定的课例由 reference 标记，仅用于定位风格。只带 --style 查讲法，查具体旧片、变量与原分镜用 --clip 或 --case。shoot 是专项已编排场景的复拍入口，en-06 另支持建项与合成。
- route --describe 只读清单。省略时，脚本会校验专项压缩包，按需展开到本机应用数据目录。skill 自身只读。读 specialist.guide 和 guideForMethod，重点查 variables、requires、proof 和限制。需要从头创作时仅复用适用的底层工具，在本课目录独立建模、安排动作和时间轴。
- shoot 不传 --out 只查能力。有 --out 时为末级目录新建一版，不得覆盖前一版。逻辑和拓扑的末级名称请使用中文、字母、数字、下划线、连字符。取片段用 --seconds 起秒 止秒，仅可用于支持片段的场景。时间沿用原片时轴，不能用片段冒充整课。
- --proof 有的生成分镜表，有的只出静帧或低清预演。先看返回文件和实际画面。若只有方案，老师要整课时继续做整片。不同专项的预演含义不同。
- 优先使用总入口。专项手册中按“原组目录”编写的旧排队命令可用来理解参数。教师版已有队列，不要再次包裹调度器。输出状态 75 表示资源暂忙或空间不足，保留上一步并检查设备，再用新目录重试。

## 新作选定英语样片时

en-02 新作读取 projectGuide 和 stage.ts。内置 A、B、C 和港口投影脚本保留用于指定复拍。

先按[分镜逻辑](original.md)设计故事和视点。英语课例也可供其他学科参考。沿用二维表演时可以复用表情、口型、关节与绘制函数。en-03 的 parse 只接受三个预置故事，draw 中的固定机位与旧事件时点只用于复拍。新场景自行组织演员、运动、镜头和对白，不必选 A、B、C。老师只借画风时，专项里用于原作的故事、语言和镜头条件不约束新题。

## 英语复拍

用 `route --clip "多出来的奶油"` 或 `route --style en-03 --case B` 展开对应说明。通过片名和完整课例编号都能选片。A 使用原风格编号，B、C 分别追加 -b 和 -c。不要把教师的任意原话直接传给 --brief，先核对可改变量和语义。使用 `--proof` 看动作，去掉该选项并换新目录才出完整无声影片。使用 `cues --clip en-05-b` 读取默认声稿，变式按本次生成的声音设计重新对时。

| 编号 | A | B | C |
|---|---|---|---|
| en-01 简笔画 | 地图指代 | 纸飞机比较 | 舞台与观众左右 |
| en-02 立体纸片 | had left 和 left | along 和 across | over 和 under |
| en-03 电视喜剧 | 婉拒奶油 | Would you mind…? | 请稍等 |
| en-04 绘本木偶 | 强调句 | 双重比较 | as long as |
| en-05 词义动作 | 发卷与交卷 | 划掉再填 | 纸张用尽 |

~~~powershell
& $python -X utf8 $studio shoot --style en-01 --case C --brief "戏剧排练：把箱子移到观众右侧" --proof --out 舞台关键帧
& $python -X utf8 $studio shoot --style en-03 --case B --brief "校园广播站，用伴奏音量演示 Would you mind 和 No, not at all" --out 广播站
& $python -X utf8 $studio shoot --clip en-05-c --out 打印任务
~~~

## 英语绘画寓言

选择 `en-06` 或《第三只笼子》时，先读 `route` 返回的 `guideForMethod`。它指向主包内的绘画寓言手册，旁边的 references 目录含选题、动作和工具说明。样片为 54 秒英文有声双语正片。32.5 秒停在 “I made the third…” 请学生补全材料，再看国王为什么留在敞开的笼子里。样片的字幕、动作时刻和网页预览切点保存在手册旁的 assets/cage.json。

新课先确定一句需要学生听懂的英语、一种预期和一个改变判断的动作。建项后在 plan.json 里填写实录时轴，按本课重做角色姿势、前后景、道具和混音。使用每次独立的输出目录。

~~~powershell
& $python -X utf8 $studio route --style en-06
& $python -X utf8 $studio shoot --style en-06 --new --out 新寓言
& $python -X utf8 $studio shoot --style en-06 --proof --file 新寓言/plan.json --out 字幕核对
& $python -X utf8 $studio shoot --style en-06 --file 新寓言/plan.json --picture 新寓言/picture.mp4 --mix 新寓言/voice/mix.wav --out 寓言交付
~~~

新建工程提供目录、空时轴和动作计算脚本。排字幕时省略 `--file` 可用《第三只笼子》的原时轴练习，得到中、英、双语的 SRT 和 VTT、ASS 及事件表。合成时需实际提供本课时轴、等长的无字画面和完整混音。默认合成画幅为 16∶9，交付双语版、同声无字版和技术报告。完成后复核字幕、动作接触、停顿与片尾。网站分层素材按需另做。

## 三种真实换题路径

这些示例中的目录须事先不存在，变量是已核对的教学输入。先准备本课工作目录，再执行对应一行。

~~~powershell
& $python -X utf8 $studio shoot --style code-04 --case A --values 4 6 3 7 --proof --out 取数草图
& $python -X utf8 $studio shoot --style code-04-b --values 7 4 6 5 2 --proof --out 跨步推演
& $python -X utf8 $studio shoot --style en-01-b --brief "试飞汇报：金色2到8米，蓝色1到7米" --proof --out 试飞取帧
& $python -X utf8 $studio shoot --style en-01-b --brief "试飞汇报：金色2到8米，蓝色1到7米" --out 试飞正片
& $python -X utf8 $studio shoot --style code-01 --values 6 3 4 --seconds 12 16 --out 表达式观察
~~~

取数例要看到条件改变后，哪个合法元素最后被访问，后续语句是否执行。试飞例中落点和飞行距离是两个不同的量。金色从 2 到 8，蓝色从 1 到 7，都飞 6 米。若把蓝色起点改成 0，蓝色应多飞 1 米。样片馆的“换题实测”内置这两次制作的无声视频及两份七页课件。可以直接保存本机副本。核对标尺、动作、字幕、判决和课件答案一起变动。表达式例要追踪运算符和栈，不能只验最终数字。

## 能直接改什么

| 专项 | 选择与可用输入 | 换新题时要检查的事 |
|---|---|---|
| 01 | code-04 的 A、B 可改数列，C 接受 --file 等权地图。D、E 支持 --proof 核对动作，或 --seconds 局部复拍。新调试故事需重写动作分支。math-03 接受 --values 3 一类的复数乘法参数 | 数组越界、路径最短性、复数变换各有独立模型。没有排序脚本时，为排序重新写比较、暂存和交换过程 |
| 02 | 用 route 返回的专项位置打开 examples/v002/风格编号 里的计划，复制到项目再通过 --file 指定 | 画作、局部坐标、来源和允许用途一起换。先核对图像证据，故事性配词须能和史实区分 |
| 03 | math-02 分赌本、math-05 大数定律、math-16 无穷取球支持 --brief 与 --proof，先核查赌注和胜率、抽样模型或取球规则。需要新配音时按选中的专项说明单独录制。math-07 与 math-07-b 用 --brief 调潮汐站，可换牌号或豁免。旧课 03 使用 --file 案例和 --proof 真值计划 | 每个选项都能在画面证据中验证。其他逻辑问题需重新写规则和反例 |
| 04 | 具体风格按 guideForMethod 写 --brief，先 --proof。shoot 使用无声画面。完整自编课按下方的数学指南制作 | 分清图形近似和数学相等。新的函数、区域和题设需核查定义域、方向、单位与极限 |
| 05 | code-01 计算树或事件，code-02 电路，code-03 字符和递归，code-05 指针及车轮 | 输入合法与结果正确都验证。显式区分字符串和整数，核查递归调用、返回和等待位置 |
| 06 | en-01 到 en-05 各有三个双语场景。en-06 为有声绘画寓言，可独立建项 | 情境短剧要让台词引发动作。寓言要让结尾的动作改变学生对前文的理解 |
| 07 | bio 系列接受单个 --values 整数。场景名和默认值见 [场景表](bio-scenes.json) | 只做非实验性概念示意。膜的方向、空间连续性、比例和区室切换逐个核对 |
| 08 | 复制 assets/cases 的 JSON，用 --file 和 --seconds 做小段比较 | 肢体落点、重心、接触时间和球路需连贯。模拟测量只解释情境，不给出个体训练结论 |
| 09 | math-10 可用 --values cup --proof，整片需要图形环境 | 跟住同一网格，检查连通、孔洞、遮挡和非相邻面。普通检查不涵盖所有自交 |
| 10 | 已完成的画面设计示例保留。art-06 可用 --file 指定纸张或照明方案 | 先说清物件用在什么场景、在哪儿失效、改动后如何判断 |
| 00 | 读声音专项和 cues 给出的对白、音乐及拟音。只在老师要声音时制作 | 语义重音、自然停顿、音画对齐和授权情况都需核对 |

完整数学课另读[无声课](silent_math.md)或[有声课](voiced_math.md)。换题超出支持范围时保留讲法，编写本课真实可执行的场景。不要把随包样片、旧有声示范和参考片当作新课成品。

## 换电脑和配音

- 看片只需浏览器。选片与查表仅需要 Python 3.10 或更新版本的标准库。制片按各专项安装实际使用的包和字体。以 Windows 为已测环境。常用组件有 FFmpeg、NumPy、Pillow、PyAV、Skia、Node.js 的画布组件。部分场景依赖 Numba、SciPy 或离屏 OpenGL。模型与专用运行库未附在此包中。
- 助手可用系统环境或当前账号的本机配置。Windows 优先读取本地应用数据目录下的 课影工坊/制作环境.json。未找到时，读取个人文件夹内的 课影工坊/制作资源/制作环境.json。专项组件和独立编辑器按版本放在制作资源中。仅在需要时提供 KY_PYTHON、KY_NODE、FFMPEG 的绝对文件路径，或 KY_BIN、KY_SKIA_LIB、KY_CV_DIR、KY_GL_LIB、NODE_PATH 的绝对目录。设置只对课影工坊子进程生效。不要分发本机配置、会话、模型和私有素材。
- 从完整原版确认声音表时，用下列第一条。若只有节选，只能查整片声音构思，不可按整片秒数直接对齐。新课使用本次新片时间轴，先试读转折句，再定稿。默认不启用付费服务。缺少可用的授权音源就如实交付无声版本、讲稿和声音设计。
- 完整视频和课程资料就绪后，依[配套课件](director.md)生成 PPTX。课件正文、追问和讲者备注为可编辑文本，画面为同课截图。老师只要视频时按请求范围交付。

~~~powershell
& $python -X utf8 $studio cues --clip code-04-c --film $completeMovie --out $newCueFile
& $python -X utf8 $studio cues --clip "谁飞得更远？"
& $python -X utf8 $studio slides --lesson $draft --movie $movie --out $newFolder --timeline $timeline --srt $subtitle
~~~
