"""First visit. Check local tools, explain capabilities, then open the offline catalog."""
from pathlib import Path
import sys, json, os, argparse, subprocess, webbrowser
from teacher_site import install,library_home,atomic,SKILL
def main(argv=None):
    ap=argparse.ArgumentParser()
    ap.add_argument('--no-browser',action='store_true')
    ap.add_argument('--light',action='store_true')
    ap.add_argument('--output',default='.')
    o=ap.parse_args(argv)
    primary=Path.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe'
    if primary.is_file() and primary.resolve()!=Path(sys.executable).resolve() and not os.getenv('KY_WELCOME_RUNTIME'):
        return subprocess.call([primary,'-B','-X','utf8',Path(__file__).resolve(),*(argv if argv is not None else sys.argv[1:])],
          env={**os.environ,'KY_WELCOME_RUNTIME':'1'})
    from doctor import check
    r=check('film',o.output,light=o.light)
    r.pop('output',None)
    # Show the facts before starting any browser. No downloads or voice model loaded.
    print(json.dumps(r,ensure_ascii=False),flush=True)
    print('本机配音：'+('。'.join(r['speech']) or '未发现已配置的音源，先选适用方案。'),flush=True)
    print('当前缺少：'+'、'.join(r['missing'])+'。只在用到时补充。' if r['missing'] else '基础制片与课件工具已找到，无需重复安装。',flush=True)
    doc=install().resolve()
    template=(SKILL/'assets/设备助手.html').read_text('utf8')
    report=library_home()/'本机检测'/'最近一次设备检查.html'
    data=template.replace('let report=null','let report='+json.dumps(r,ensure_ascii=False).replace('<',r'\u003c'))
    try:
        atomic(report,data.encode('utf8'))
        print('设备报告',report.as_uri())
    except OSError:print('检测结果见本次对话。')
    print('样片馆',doc.as_uri(),flush=True)
    if not o.no_browser:
        try:
            if os.name=='nt':os.startfile(str(doc))
            elif not webbrowser.open(doc.as_uri()):raise OSError()
            print('已请求系统打开本机样片馆。若没有自动弹出，请点击上面的链接。')
        except OSError:print('请直接点击样片馆链接。')
    print('您想选哪种视频风格？告诉我想讲的知识点，我也可以先推荐一种。')
    return 0
if __name__=='__main__':raise SystemExit(main())
