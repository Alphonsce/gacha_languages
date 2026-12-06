"""Smoke-test installed Nachtwache using adb + WebView accessibility (stdlib only)."""
import re
import subprocess as sp
import sys
import time
from xml.etree import ElementTree as ET

def adb(*args, binary=False):
    return sp.check_output(['adb', *args], text=not binary, timeout=30)

def find(label=None, cls=None, timeout=45):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            adb('shell','uiautomator','dump','/sdcard/nachtwache-window.xml')
            tree = ET.fromstring(adb('exec-out','cat','/sdcard/nachtwache-window.xml',binary=True))
            for n in tree.iter('node'):
                if cls and n.get('class') != cls: continue
                if label and not any(label.lower() in n.get(k,'').lower() for k in ('text','content-desc')): continue
                return n
        except (ET.ParseError,sp.SubprocessError): pass
        time.sleep(1)
    raise RuntimeError(f'Missing Android accessibility element: {label or cls}')

def tap(n):
    x,y,X,Y = map(int,re.findall(r'\d+',n.get('bounds')))
    adb('shell','input','tap',str((x+X)//2),str((y+Y)//2))
adb('shell','am','start','-W','-n','dev.nachtwache.app/.MainActivity')
tap(find(cls='android.widget.EditText'))
adb('shell','input','text','Mira')
adb('shell','input','keyevent','KEYCODE_BACK')
tap(find('Вступить в патруль'))
tap(find('Начать'))
find('Hallo!')
tap(find('Продолжить'))
find('Tschüss!')
# Stored mission index should survive a process restart.
adb('shell','am','force-stop','dev.nachtwache.app')
adb('shell','am','start','-W','-n','dev.nachtwache.app/.MainActivity')
find('Tschüss!')
if len(sys.argv)>1:
    with open(sys.argv[1],'wb') as out: out.write(adb('exec-out','screencap','-p',binary=True))
print('Android smoke passed: WebView rendered onboarding; IME/name, lesson navigation and process restore succeeded.')
