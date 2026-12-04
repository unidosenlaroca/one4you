import { parse, serialize } from 'parse5';

const groups = {
  importamos: 'Encomendas',
  sobre: 'Sobre',
  catalogo: 'Catálogo',
  header: 'Cabeçalho',
  footer: 'Rodapé',
  dialog: 'Ficha de produto',
};
const skipped = new Set(['script', 'style', 'template']);
const decorative = new Set(['↑', '↓', '↗', '→', '×', '✦', '•']);

export function editableContent(source) {
  const document = parse(source, { scriptingEnabled: false });
  const fields = [];

  function visit(node, group) {
    const tag = node.tagName;
    if (skipped.has(tag)) return;

    if (tag) {
      const attrs = Object.fromEntries(node.attrs.map(({ name, value }) => [name, value]));
      if (tag === 'section') {
        group = Object.hasOwn(groups, attrs.id) ? groups[attrs.id] :
          (attrs.class?.split(/\s+/).includes('hero') ? 'Vitrine inicial' : 'Categorias');
      } else if (['header', 'footer', 'dialog'].includes(tag)) {
        group = groups[tag];
      }
      const siblings = node.parentNode.childNodes;
      const next = siblings[siblings.indexOf(node) + 1];
      const first = node.childNodes[0];
      const entries = [
        ['text', first?.nodeName === '#text' ? first.value : undefined],
        ['tail', next?.nodeName === '#text' ? next.value : undefined],
      ];
      for (const name of ['alt', 'src', 'href', 'placeholder', 'aria-label', 'content']) {
        if (name === 'src' && tag !== 'img') continue;
        if (name === 'href' && tag !== 'a') continue;
        if (name === 'content' && !(tag === 'meta' && attrs.name === 'description')) continue;
        entries.push([name, attrs[name]]);
      }
      for (const [kind, original] of entries) {
        const value = original?.trim();
        if (!value || (['text', 'tail'].includes(kind) && decorative.has(value))) continue;
        const id = String(fields.length);
        node.attrs.push({ name: 'data-edit-' + kind, value: id });
        fields.push({ id, group, kind, value, default: original });
      }
    }
    for (const child of node.childNodes ?? []) visit(child, group);
  }

  visit(document, 'Geral');
  return { page: serialize(document), fields };
}
