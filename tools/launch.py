"""Serve the Pages folder on the local Mac only."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser, sys
root=Path(__file__).resolve().parent.parent/'docs'
class FlightHandler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kw):
        super().__init__(*args,directory=str(root),**kw)
    def list_directory(self,path):
        self.send_error(404)
    def log_message(self,*_):
        pass
with ThreadingHTTPServer(('127.0.0.1',0),FlightHandler) as server:
    url='http://127.0.0.1:'+str(server.server_port)+'/'
    print('Alien Air  •  '+url+'\n遊戲期間請保留本視窗。按 Control + C 結束。',flush=True)
    if '--no-open' not in sys.argv:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
