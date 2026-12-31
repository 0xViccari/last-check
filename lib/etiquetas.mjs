/** As etiquetas <script> que valem: fora de comentário e fora do texto de outro script. Uma passada só, para página quebrada não prender. */
export function etiquetasDeScript(html) {
  const s = html.toLowerCase(), achou = [];
  for (let i = s.indexOf("<"); i >= 0;) {
    if (s.startsWith("<!--", i)) { const f = s.indexOf("-->", i + 4); if (f < 0) break; i = s.indexOf("<", f); continue; }
    if (!/^<script[\s>/]/.test(s.slice(i, i + 8))) { i = s.indexOf("<", i + 1); continue; }
    const abre = s.indexOf(">", i); if (abre < 0) break;
    achou.push(html.slice(i, Math.min(abre + 1, i + 4000)));
    const fim = s.indexOf("</script", abre); if (fim < 0) break;
    i = s.indexOf("<", fim + 1);
  }
  return achou;
}
