"""First visit. Check local tools, explain capabilities, then open the offline catalog."""
from pathlib import Path
import sys, json, os, argparse, subprocess, webbrowser
from teacher_site import install_library,library_home,data_home,atomic,SKILL

def first_visit(report):
    # Save the pending decision before creating any files that identify a previous user.
    state=data_home()/'opening.state'
    try:
        if state.is_file():
            return state if state.read_bytes()==b'pending' else None
        if report.is_file() or (data_home()/'site.sha256').is_file():
            return None
        atomic(state,b'pending')
        return state
    except OSError:
        return None

def launch(doc,intro,pending):
    show_intro=bool(pending and intro)
    target=intro if show_intro else doc
    try:
        if os.name=='nt':os.startfile(str(target))
        elif not webbrowser.open(target.as_uri()):raise OSError()
    except (OSError,webbrowser.Error):
        print('请直接点击上面的放映厅或样片馆链接。' if show_intro else '请直接点击样片馆链接。')
        return
    if show_intro:
        try:atomic(pending,b'opened')
        except OSError:print('无法保存首次打开记录，下次可能再次播放开场。')
        print('已请求系统打开离线放映厅。开场结束后自动进入样片馆，可点击“跳过开场”或按 End。若没有声音，轻点画面。')
    else:
        print('已请求系统打开本机样片馆。若没有自动弹出，请点击上面的链接。')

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
    report=library_home()/'本机检测'/'最近一次设备检查.html'
    pending=first_visit(report)
    doc,intro=install_library()
    template=(SKILL/'assets/设备助手.html').read_text('utf8')
    data=template.replace('let report=null','let report='+json.dumps(r,ensure_ascii=False).replace('<',r'\u003c'))
    try:
        atomic(report,data.encode('utf8'))
        print('设备报告',report.as_uri())
    except OSError:print('检测结果见本次对话。')
    print('样片馆',doc.as_uri(),flush=True)
    if intro:
        print('放映厅（含开场）',intro.as_uri(),flush=True)
    elif pending:
        print('离线开场资源不可用，可直接进入样片馆。')
    if not o.no_browser:
        launch(doc,intro,pending)
    print('您想选哪种视频风格？告诉我想讲的知识点，我也可以先推荐一种。')
    return 0
if __name__=='__main__':raise SystemExit(main())
