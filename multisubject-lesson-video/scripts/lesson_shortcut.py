"""Create a per-user document shortcut using the Unicode Windows shell interface.
This works with Simplified Chinese paths even when the system ANSI locale differs.
"""
import ctypes as C
from pathlib import Path
from uuid import UUID

def shell_link(link:Path, target:Path):
    ole=C.WinDLL('ole32')
    def guid(s):return (C.c_byte*16).from_buffer_copy(UUID(s).bytes_le)
    cls=guid('00021401-0000-0000-C000-000000000046')
    wide=guid('000214F9-0000-0000-C000-000000000046')
    persist=guid('0000010b-0000-0000-C000-000000000046')
    vp=C.c_void_p
    shell=vp();file=vp()
    def check(result):
        if result<0:raise OSError('Windows shell HRESULT 0x%08x'%(result&0xffffffff))
    def call(this,slot,types,*args):
        entry=C.cast(this,C.POINTER(C.POINTER(vp))).contents[slot]
        fn=C.WINFUNCTYPE(C.c_long,vp,*types)(entry)
        result=fn(this,*args)
        check(result)
    def path():
        buf=C.create_unicode_buffer(32768)
        call(shell,3,[C.c_wchar_p,C.c_int,vp,C.c_uint],buf,len(buf),None,4)
        return buf.value
    def load():
        check(ole.CoCreateInstance(C.byref(cls),None,1,C.byref(wide),C.byref(shell)))
        call(shell,0,[vp,vp],C.byref(persist),C.byref(file))
    def release():
        for obj in (file,shell):
            if obj.value:
                call(obj,2,[])
                obj.value=None
    check(ole.CoInitialize(None))
    try:
        load()
        if link.exists():
            call(file,5,[C.c_wchar_p,C.c_uint],str(link),0)
            return path()
        call(shell,20,[C.c_wchar_p],str(target))
        call(shell,9,[C.c_wchar_p],str(target.parent))
        call(shell,7,[C.c_wchar_p],'课影工坊 · 教师样片馆')
        call(file,6,[C.c_wchar_p,C.c_int],str(link),1)
        release()
        load()
        call(file,5,[C.c_wchar_p,C.c_uint],str(link),0)
        if Path(path())!=target:raise OSError('开始菜单目标路径不符')
        return path()
    finally:
        release()
        ole.CoUninitialize()
