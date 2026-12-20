"""Portable, editable slide deck with optional video stills. No model or GPU required."""
import argparse, io, json, math, os, shutil, subprocess, sys
from pathlib import Path
def main(argv=None):
 ap=argparse.ArgumentParser(description='从同课脚本生成可编辑的轻量版课件')
 ap.add_argument('--lesson',type=Path,required=True)
 ap.add_argument('--movie',type=Path);ap.add_argument('--timeline',type=Path);ap.add_argument('--srt',type=Path)
 ap.add_argument('--out',type=Path,required=True)
 a=ap.parse_args(argv)
 try:
  from pptx import Presentation
  from pptx.dml.color import RGBColor
  from pptx.util import Inches,Pt
  from pptx.enum.shapes import MSO_SHAPE
  from pptx.enum.text import MSO_ANCHOR
 except ImportError:raise SystemExit('轻量课件需要 python-pptx。请让助手查看设备助手，未安装前先保留讲稿和练习。')
 data=json.loads(a.lesson.read_text('utf-8-sig'))
 q=data.get('lesson',data)
 scenes=q['scenes']
 if not 1<=len(scenes)<=24 or not all(isinstance(s,dict) and s.get('heading') and s.get('text') for s in scenes):raise ValueError('请准备 1 至 24 幕，每幕含 heading 和 text。')
 for k in ('title','question','answer'):
  if not str(q.get(k,'')).strip():raise ValueError('缺少 '+k)
 if a.out.exists():raise FileExistsError('请另建课件目录。')
 if a.movie and (not a.movie.is_file()or a.movie.suffix.lower()!='.mp4'):raise ValueError('找不到已完成的 MP4。')
 spans=[]
 if a.timeline:
  axis=json.loads(a.timeline.read_text('utf-8-sig'));axis=axis.get('scenes',[]) if isinstance(axis,dict)else axis
  spans=[(float(t['start']),float(t['end']))for t in axis if t.get('kind','scene')=='scene']
  if len(spans)!=len(scenes)or any(not (0<=s<e<86400)for s,e in spans):raise ValueError('核对镜头时间轴。')
 else:
  pos=0
  for s in scenes:
   end=pos+float(s.get('seconds',7))
   if not pos<end<86400:raise ValueError('镜头时长超限。')
   spans.append((pos,end));pos=end
 ff=os.environ.get('FFMPEG_BINARY')or shutil.which('ffmpeg')
 if a.movie and not ff:
  try:
   import imageio_ffmpeg
   ff=imageio_ffmpeg.get_ffmpeg_exe()
  except (ImportError,RuntimeError):pass
 prs=Presentation();I=Inches;prs.slide_width=I(13.333);prs.slide_height=I(7.5)
 prs.core_properties.author='课影工坊';prs.core_properties.title=str(q['title'])
 def text(s,x,y,w,h,t,size=22,bold=False,color='143D3A'):
  b=s.shapes.add_textbox(I(x),I(y),I(w),I(h));tf=b.text_frame;tf.word_wrap=True;tf.vertical_anchor=MSO_ANCHOR.MIDDLE
  tf.margin_left=tf.margin_right=I(.03)
  tf.text=str(t)
  for p in tf.paragraphs:
   p.font.name='Microsoft YaHei';p.font.size=Pt(size);p.font.bold=bold;p.font.color.rgb=RGBColor.from_string(color)
  return b
 def slide(kind,notes):
  s=prs.slides.add_slide(prs.slide_layouts[6]);s.background.fill.solid();s.background.fill.fore_color.rgb=RGBColor.from_string('FBF9F2')
  text(s,.7,.27,11.9,.52,kind+'    /    '+str(len(prs.slides)).zfill(2),16,True,'AD422B')
  text(s,.7,6.89,11.9,.36,'课影工坊     ·     '+str(q.get('subject')or '课堂探究'),12,False,'58716E')
  s.notes_slide.notes_text_frame.text=str(notes)
  return s
 def headline(s,word,y=1.0):text(s,.72,y,11.9,1.38,word,31 if len(str(word))<45 else 22,True)
 s=slide('课堂问题',q.get('goal')or q['question']);headline(s,q['title'],1.55)
 text(s,.72,3.35,11.6,2.35,q['question'],24 if len(q['question'])<72 else 17)
 hits=0;missing=[]
 for i,scene in enumerate(scenes):
  s=slide('观察与解释',scene.get('teacherNote')or scene.get('cue')or scene['text'])
  headline(s,scene['heading']);first,last=spans[i]
  when=float(scene.get('frameAt',(first+last)*.5))
  if not math.isfinite(when) or when<0:raise ValueError('请核对选帧时间。')
  pic=None
  if ff and a.movie:
   r=subprocess.run([ff,'-nostdin','-v','error','-ss',str(when),'-i',str(a.movie.resolve()),'-frames:v','1','-vf','scale=1280:720:force_original_aspect_ratio=decrease','-c:v','png','-f','image2pipe','pipe:1'],capture_output=True,timeout=45)
   if r.returncode==0 and r.stdout:
    pic=s.shapes.add_picture(io.BytesIO(r.stdout),I(6.9),I(2.5))
    ratio=min(I(5.7)/pic.width,I(3.45)/pic.height)
    pic.width=int(pic.width*ratio);pic.height=int(pic.height*ratio)
    pic.left=I(9.7)-pic.width//2;pic.top=I(4.15)-pic.height//2
    hits+=1
  if a.movie and pic is None:missing.append(i+1)
  text(s,.72,2.4,5.95 if pic else 11.7,3.4,scene['text'],18 if len(scene['text'])>68 else 22)
  if scene.get('prompt'):text(s,.72,5.86,11.8,.94,scene['prompt'],15 if len(scene['prompt'])<70 else 12,True,'A64026')
 s=slide('回到问题',q['answer']);headline(s,'现在，你的判断是什么？')
 text(s,.72,2.65,11.8,1.55,q['question'],18 if len(q['question'])<90 else 15,True)
 text(s,.72,4.25,11.8,2.15,q['answer'],18 if len(q['answer'])<115 else 15)
 if q.get('transfer'):
  s=slide('换一个条件',q.get('transferAnswer')or '请引导学生说明判断依据。');headline(s,'如果改变条件呢？')
  text(s,.72,2.8,11.7,2.9,q['transfer'],22)
 a.out.mkdir(parents=True,exist_ok=False)
 dest=a.out/'lesson.pptx';prs.save(dest)
 chk=Presentation(dest)
 assert len(chk.slides)==len(prs.slides) and all(any(i.has_text_frame and i.text for i in s.shapes)for s in chk.slides)
 print(json.dumps({'file':str(dest),'slides':len(chk.slides),'stills':hits,'missingFrames':missing,'review':'已重开核对原生文本，请用授课电脑检查换行和帧位置。'},ensure_ascii=False))
if __name__=='__main__':main()