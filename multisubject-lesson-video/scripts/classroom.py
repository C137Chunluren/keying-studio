"""Create a local classroom page next to a rendered lesson. No external resources."""
import json
from pathlib import Path

def make_page(q, path):
    d={"movie":path.name,"card":q,"name":path.stem}
    if q["template"]=="staircase":
        n=q["layers"]
        m=7 if n!=7 else 9
        d.update(subject="数学  ·  图形与数",goal="看一组楼梯怎样变成长方形。试着在公式出现前，解释为什么最后要除以二。",
            watch=["注意蓝色和橙色各是一份什么。","观察每行有几块，再试试最后一道新题。","对照刚才的想法和答案。"],
            steps=[
              dict(t=9.75,back=3.7,title="拼成的长方形代表几份楼梯？",ask="从蓝色和橙色分别占的格子判断。",opts=[
                ["一份","看看橙色楼梯从哪里来。它只是移动了位置吗？"],
                ["两份","对。橙色是蓝色的副本，翻转不改变砖块数量。想求一份，应该怎么办？"],
                ["五份","五是行数。留意橙色和蓝色分别从哪里来。"]],key=1),
              dict(t=25.88,back=18.6,title=f"{n} 层楼梯拼好后，每行几块？",ask="把最短的一排和最长的一排放在一起看。",opts=[
                [f"{n+1} 块",f"对。每行共 {n+1} 块，有 {n} 行。还记得怎样从两份回到一份吗？"],
                [f"{n} 块","这是最长一排的数量。它旁边还拼了最短的一排。"],
                [f"{n*2} 块","同一行两边并非都是最长的一排。再看两份如何相接。"]],key=0)
            ],transfer=f"如果换成 {m} 层，怎样求一份的砖数？",
            probe="不用背公式。请解释长方形的两条边各表示什么，为什么要除以二。",
            rubric=f"拼起来有 {m} 行，每行 {m+1} 块。两份全等、无重叠、无空缺，一份是 {m} × {m+1} ÷ 2 = {m*(m+1)//2} 块。仅写答案没有解释依据。")
    else:
        d.update(subject="美术  ·  名画观察",goal="从两块白色的轮廓出发，找到山和船。请用画面里的线索说明自己的判断。",
          watch=["先看两块白色轮廓，再看它们的下方。","视线从左到右，找一找细长的木色形状。","注意浪与山的大小关系，想想哪个离我们近。"],
          steps=[
            dict(t=3.05,back=.05,title="哪个局部是真正的富士山？",ask="选择后，试着说出一条能从画面里找到的线索。",opts=[
              ["甲","沿着左上方散开的白点，看看它们下方的深蓝色。再想想，哪一处轮廓比较连续？"],
              ["乙","看到了。乙的白色轮廓下是连续的山坡。请在接下来的全画里找到它。"]],key=1),
            dict(t=20.25,back=17.94,title="浪里能找到几艘船？",ask="把画面按从左到右的顺序再扫一遍。",opts=[
              ["两艘","看看左侧的浪下，还有一条斜斜的木色细线。"],
              ["四艘","沿着船身追完整条弧线，留意浪花可能把同一条船分成两段。"],
              ["三艘","对。接下来逐一核对左边、底部和右侧三处位置。"]],key=2)
          ],transfer="能让手里的铅笔看起来比远处的楼还高吗？",
          probe="想象用相机取景。铅笔和楼分别应该在哪儿？这能证明铅笔在现实中比楼高吗？",
          rubric="铅笔靠近镜头，楼在远处，两者在画面上的相对大小会改变。指出观察距离与画面大小的关系，并区分画面比例和实际尺寸。")
    source=Path(__file__).resolve().parent.parent/"assets/lesson.html"
    data=json.dumps(d,ensure_ascii=False).replace("<",r"\u003c").replace(">",r"\u003e").replace("&",r"\u0026")
    (path.parent/"课堂练习.html").write_text(source.read_text(encoding="utf-8").replace("__LESSON_DATA__",data),encoding="utf-8")
