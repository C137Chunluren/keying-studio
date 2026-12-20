"""本机任务卡制作台。仅接受两类已知 JSON 数据。"""
import os, json, sys, threading, queue, subprocess, datetime
from pathlib import Path
import tkinter as tk
from tkinter import filedialog, messagebox
from render_card import ASSETS, parse, review, render

PAPER="#f6f4ed"
INK="#142f43"
BLUE="#0f706d"
GRAY="#485f6d"

class Studio:
    def __init__(self,w,base):
        self.w=w
        self.base=base
        self.done=queue.Queue()
        self.busy=False
        self.last=None
        w.title("课影工坊  /  本地制作台")
        w.configure(bg=PAPER)
        w.minsize(720,535)
        w.geometry("860x640")
        w.protocol("WM_DELETE_WINDOW", self.close)
        def row(bg=PAPER,pad=0):
            p=tk.Frame(w,bg=bg)
            p.pack(fill='x',padx=pad)
            return p
        def action(parent,title,fn,fg=INK,bg="#e2e8e6",side="left"):
            b=tk.Button(parent,text=title,command=fn,fg=fg,bg=bg,
                activebackground="#f8c86b",activeforeground=INK,bd=0,
                font=("Microsoft YaHei UI",11,"bold"),padx=14,pady=8,cursor="hand2")
            b.pack(side=side,padx=(0,8))
            return b
        def label(p,s,fg,size,bold=False,**kwargs):
            return tk.Label(p,text=s,bg=p.cget("bg"),fg=fg,anchor="w",justify="left",
                font=("Microsoft YaHei UI",size,"bold" if bold else "normal"),**kwargs)
        bar=row(INK)
        label(bar,"课影工坊",PAPER,19,True).pack(side="left",padx=(25,14),pady=14)
        label(bar,"本地制作台    /    32 秒竖屏微课","#b0d7d5",11).pack(side="left")
        label(bar,"MP4    +    SRT    +    课堂练习","#f6cb7f",10,True).pack(side="right",padx=26)
        head=row(pad=24)
        label(head,"01    选择示例，或导入自己的任务卡",INK,13,True).pack(pady=(15,8),anchor="w")
        p=row(pad=24)
        self.buttons=[]
        self.buttons.append(action(p,"数学 · 10 层",lambda:self.sample("10层")))
        self.buttons.append(action(p,"数学 · 8 层",lambda:self.sample("8层")))
        self.buttons.append(action(p,"美术 · 看画",lambda:self.sample("名画")))
        self.buttons.append(action(p,"打开 JSON",self.load))
        self.buttons.append(action(p,"粘贴任务卡",self.paste,"white",BLUE,side="right"))
        p=row(pad=24)
        label(p,"数学可改末题层数（6 至 15）。美术可改 11 句讲稿，取景、标记与时长固定。",GRAY,10).pack(anchor="w",pady=9)
        box=tk.Frame(w,bg="white",highlightbackground="#bfcac6",highlightthickness=1)
        box.pack(fill="both",expand=True,padx=24)
        scroll=tk.Scrollbar(box)
        scroll.pack(side="right",fill="y")
        self.text=tk.Text(box,relief="flat",height=8,width=70,wrap="word",padx=14,pady=10,
                font=("Microsoft YaHei UI",11),fg=INK,yscrollcommand=scroll.set,undo=True)
        self.text.pack(fill="both",expand=True)
        scroll.configure(command=self.text.yview)
        self.text.bind("<<Modified>>",self.changed)
        p=row(pad=24)
        label(p,"02    复核内容，再生成微课",INK,13,True).pack(anchor="w",pady=(11,3))
        self.info=label(p,"",GRAY,10,wraplength=660,height=2)
        self.info.pack(anchor="w")
        f=row(pad=24)
        self.buttons.append(action(f,"检查任务卡",self.inspect))
        self.buttons.append(action(f,"生成微课",self.start,"white",BLUE))
        self.openbtn=action(f,"打开结果文件夹",self.open_result,side="right")
        self.openbtn.configure(state="disabled")
        label(row(pad=24),"任务卡只在本机处理。结果保存在 output 下，每次新建目录。",GRAY,10).pack(pady=11,anchor="w")
        self.sample("10层")

    def note(self,s,err=False):
        self.info.config(text=s,fg="#a33220" if err else BLUE)

    def changed(self,event=None):
        if self.text.edit_modified():
            self.text.edit_modified(False)
            if not self.busy:
                self.note("请核对当前题目。提交前可再次检查。")
    def replace(self,s):
        self.text.delete("1.0","end")
        self.text.insert("1.0",s)
        self.text.edit_modified(False)
        return self.inspect()
    def read(self,f):
        try:
            if f.stat().st_size>32768: raise ValueError("文件过大，请仅选取任务卡。")
            self.replace(f.read_text(encoding="utf-8-sig"))
        except (ValueError,OSError) as e:
            self.note(str(e),True)
    def sample(self,s):
        self.read(ASSETS/"examples"/("示范任务_"+s+".json"))
    def load(self):
        f=filedialog.askopenfilename(title="导入任务卡",filetypes=[("JSON","*.json"),("文本","*.txt")])
        if f:self.read(Path(f))
    def paste(self):
        try:
            s=self.w.clipboard_get()
            if len(s)>8192:raise ValueError("内容过长，请复制任务卡部分。")
            self.replace(s)
        except (ValueError,tk.TclError) as e:
            self.note("没有可用的文本任务卡。请先复制 JSON。",True)
    def inspect(self):
        try:
            q=parse(self.text.get("1.0","end-1c"))
            a=review(q)
            if "tiles" in a:
                self.note("几何复算通过。%d 层拼成 %d 行、每行 %d 块。一份应有 %d 块。请检查学生能否说明为何取一半。"%(a["layers"],a["layers"],a["columns"],a["tiles"]))
            else:
                self.note("已核对馆藏图与指定句式。请确认甲是浪尖、乙是富士山，三艘船与字幕相符，问题没有提前给出答案。")
            return q
        except (OSError,ValueError) as e:
            self.note(str(e)[:145],True)
    def start(self):
        if self.busy: return
        q=self.inspect()
        if not q:return
        output=self.base/"output"/(datetime.datetime.now().strftime("%Y%m%d-%H%M%S-%f")+"-"+q["template"])
        self.lock(True)
        self.note("正在绘制 960 帧、合成音轨并检查视频。请等待完成提示。")
        def work():
            try:
                path=render(q,output)
                self.done.put((path,None))
            except Exception as exc:
                self.done.put((None,str(exc)))
        threading.Thread(target=work,daemon=True).start()
        self.w.after(180,self.poll)
    def lock(self,b):
        self.busy=b
        for item in [self.text]+self.buttons:item.configure(state="disabled" if b else "normal")
        self.openbtn.configure(state="disabled" if b or not self.last else "normal")
    def poll(self):
        try:path,err=self.done.get_nowait()
        except queue.Empty:
            self.w.after(180,self.poll)
            return
        self.last=path
        self.lock(False)
        if err:self.note("未完成。"+err[:125],True)
        else:self.note("已生成 "+path.name+"，完整解码通过。打开结果文件夹，运行“课堂练习.html”体验提问与反馈。")
    def open_result(self):
        if self.last:os.startfile(self.last.parent)
    def close(self):
        if self.busy:
            self.note("正在合成，请等完成后再关闭。")
        else:self.w.destroy()

if __name__=="__main__":
    w=tk.Tk()
    studio=Studio(w,Path.cwd())
    w.mainloop()
