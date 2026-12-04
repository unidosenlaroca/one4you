import json
import sys
from pathlib import Path
from lxml import html

source, target = map(Path, sys.argv[1:])
doc = html.parse(str(source)).getroot()
fields = []
section_names = {
    'importamos':'Encomendas', 'sobre':'Sobre', 'catalogo':'Catálogo',
}
for el in doc.iter():
    if not isinstance(el.tag, str):
        continue
    chain = [el, *el.iterancestors()]
    if any(e.tag in ('script','style','template') for e in chain):
        continue
    group = 'Geral'
    for e in chain:
        if e.tag == 'section':
            group = section_names.get(e.get('id'), 'Vitrine inicial' if 'hero' in e.classes else 'Categorias')
            break
        if e.tag in ('header','footer','dialog'):
            group = {'header':'Cabeçalho','footer':'Rodapé','dialog':'Ficha de produto'}[e.tag]
            break
    attrs = [k for k in ('alt','src','href','placeholder','aria-label') if k in el.attrib]
    attrs = [k for k in attrs if (k != 'href' or el.tag == 'a') and (k != 'src' or el.tag == 'img')]
    if el.tag == 'meta' and el.get('name') == 'description':
        attrs += ['content']
    for key, val in [('text',el.text),('tail',el.tail), *((k,el.get(k)) for k in attrs)]:
        if val and val.strip() and not (key in ('text','tail') and val.strip() in ('↑','↓','↗','→','×','✦','•')):
            ident = str(len(fields))
            el.set('data-edit-'+key, ident)
            fields.append(dict(id=ident, group=group, kind=key, value=val.strip(), default=val))
target.joinpath('index.html').write_text(html.tostring(doc, encoding='unicode', doctype='<!doctype html>'))
target.joinpath('fields.json').write_text(json.dumps(fields, ensure_ascii=False))
