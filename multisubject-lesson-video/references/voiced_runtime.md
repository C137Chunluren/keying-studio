# 本机声画工具配置

使用已有的 Python 3.10+、Node.js、@napi-rs/canvas、FFmpeg、FFprobe，及运行 00 的本地 CUDA、Qwen3-TTS 1.7B CustomVoice 预设模型。语音环境还需 torch、qwen-tts、numpy、soundfile、scipy 及兼容的 transformers。引擎只读取本地权重，预设成人声可替换为许可的本地方案。安装包不附加权重或账号。

无参数运行 scripts/classroom_av.py 可查看解析结果。程序会优先读取 KY_PYTHON、KY_NODE、KY_NODE_PATH、KY_FFMPEG、KY_FFPROBE、KY_MODEL 环境变量，或从 scripts/av.local.json 取本机 python、node、node_path、ffmpeg、ffprobe、model。python 指配置好 Qwen3-TTS 的解释器，node_path 指含 @napi-rs/canvas 的 node_modules 目录，model 指向包含 config.json 的模型文件夹。可执行文件使用完整路径。配置只保存在本机，不写令牌。缺少组件时明确缺项，已具备其他本地方法也可使用。
