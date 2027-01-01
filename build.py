from pathlib import Path
root = Path(__file__).parent
def read(name):
    return (root/name).read_text(encoding='utf8')
(root/'RegLens-v0.5.html').write_text(read('template.html').replace('/*WEIGHTS*/',read('model.json')).replace('/*VECTORS*/',read('vectors.json')).replace('/*BROWSER*/',read('browser.js')).replace('/*ENGINE*/',read('engine.js')),encoding='utf8')
(root/'docs/index.html').write_bytes((root/'RegLens-v0.5.html').read_bytes())
