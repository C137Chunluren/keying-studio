"""Bundle a trusted, lesson-specific HTML source with our offline rendering kit.

The input is a page authored by the lesson creator, never an uploaded photo or OCR.
Only text is assembled here. Nothing from the source is executed by the builder.
"""
import argparse
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1]
SLOT = '<!-- KEYING_WORKBENCH -->'
ROOM_SLOT = '<!-- KEYING_LAB_ROOM -->'


def bundle(source, target):
    source, target = Path(source), Path(target)
    lesson = source.read_text(encoding='utf-8-sig')
    if lesson.count(SLOT) != 1 or target.suffix.lower() != '.html':
        raise ValueError('请在 HTML 源文件中保留一个工坊组件标记，输出到新的 .html。')
    lab = (SKILL / 'assets' / '理科互动.html').read_text(encoding='utf8')
    start = lab.index('<script type="text/plain" id="three-mit">')
    end = lab.index('<script id="config"', start)
    kit = lab[start:end]
    for tag in ('three-mit', 'three-engine', 'workbench'):
        if kit.count(f'id="{tag}"') != 1:
            raise ValueError('三维组件不完整，请核对理科互动页。')
    if ROOM_SLOT in lesson:
        marker = '<img id="room" alt="" src="data:image/png;base64,'
        if lesson.count(ROOM_SLOT) != 1 or lab.count(marker) != 1:
            raise ValueError('实验室背景或模板标记缺失、重复。')
        start = lab.index(marker)
        end = lab.index('">', start) + 2
        lesson = lesson.replace(ROOM_SLOT, lab[start:end])
    target.parent.mkdir(exist_ok=True, parents=True)
    with target.open('x', encoding='utf8') as stream:
        stream.write(lesson.replace(SLOT, kit))
    return target.resolve()


def main():
    parser = argparse.ArgumentParser(description='将本课模型、三维材质与渲染器合成独立离线页。')
    parser.add_argument('--source', type=Path, default=SKILL / 'references' / 'conical-pendulum.html')
    parser.add_argument('--out', type=Path, required=True)
    args = parser.parse_args()
    print(bundle(args.source, args.out).as_uri())


if __name__ == '__main__':
    main()
