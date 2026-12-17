#!/usr/bin/env python3
"""Build the single-file prototype page: src/head.html + scenario data + src/engine.js -> index.html"""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent
data = [json.loads((root/'data'/f).read_text()) for f in ('larchmont.json','meridian.json')]
blob = json.dumps(data, ensure_ascii=False, separators=(',',':')).replace('<','\\u003c')
html = (root/'src'/'head.html').read_text() \
  + '<script type="application/json" id="scn">'+blob+'</script>\n<script>\n' \
  + (root/'src'/'engine.js').read_text() + '\n</script>\n</body>\n</html>\n'
(root/'index.html').write_text(html)
print('wrote', root/'index.html', len(html), 'bytes')
