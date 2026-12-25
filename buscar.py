#!/usr/bin/env python3
"""Recuperação seletiva de Markdown. Python 3.10+, sem dependências externas."""
import argparse
import re
import subprocess
import sys
from pathlib import Path
from html.parser import HTMLParser

ID = r'[A-Z0-9]+(?:-[A-Z0-9]+)+-\d+'
DECL = re.compile(r'^(?:\[(' + ID + r')\]|\*\*\[(' + ID + r')\]\*\*)$')
HEADING = re.compile(r'^ {0,3}(#{1,6})(?:[ \t]+(.*?)|[ \t]*)$')
FENCE = re.compile(r'^ {0,3}(`{3,}|~{3,})(.*)$')


def mask_code(text):
    """Preserva linhas e posições, ocultando blocos cercados e indentados."""
    result = []
    fence = None
    for line in text.splitlines(keepends=True):
        raw = line.rstrip('\r\n')
        match = FENCE.match(raw)
        hidden = bool(fence) or raw.startswith(('    ', '\t'))
        if fence:
            if match and match[1][0] == fence[0] and len(match[1]) >= len(fence) and not match[2].strip():
                fence = None
        elif match and not (match[1][0] == '`' and '`' in match[2]):
            fence = match[1]
            hidden = True
        result.append(re.sub(r'[^\r\n]', ' ', line) if hidden else line)
    return ''.join(result)


def sections(text, visible):
    lines = text.splitlines(keepends=True)
    clean = visible.splitlines(keepends=True)
    boundaries = []
    for i, line in enumerate(clean):
        raw = line.rstrip('\r\n')
        match = HEADING.fullmatch(raw)
        if match and len(match[1]) <= 2:
            title = re.sub(r'[ \t]+#+[ \t]*$', '', match[2] or '').strip()
            decl = DECL.fullmatch(title) if len(match[1]) == 2 else None
            boundaries.append((i, i, (decl[1] or decl[2]) if decl else None))
        elif i and re.fullmatch(r' {0,3}(?:=+|-+)[ \t]*', raw) and clean[i-1].strip() and not HEADING.fullmatch(clean[i-1].rstrip('\r\n')) and not re.match(r'^\s*[-*+>]\s', clean[i-1]):
            boundaries.append((i-1, i, None))
    for j, (start, heading_end, ident) in enumerate(boundaries):
        if ident:
            end = boundaries[j+1][0] if j+1 < len(boundaries) else len(lines)
            yield ident, start+1, f'## **[{ident}]**\n' + ''.join(lines[heading_end+1:end])


class Spans(HTMLParser):
    def __init__(self, text, target):
        super().__init__(convert_charrefs=False)
        self.text = text
        self.target = target
        self.offsets = [0]
        for line in text.splitlines(keepends=True):
            self.offsets.append(self.offsets[-1]+len(line))
        self.stack = []
        self.results = []

    def pos(self):
        row, col = self.getpos()
        return self.offsets[row-1]+col

    def handle_starttag(self, tag, attrs):
        if tag == 'span':
            refs = (dict(attrs).get('data-ref') or '').split()
            self.stack.append((self.pos()+len(self.get_starttag_text()), self.target in refs))

    def handle_endtag(self, tag):
        if tag == 'span' and self.stack:
            start, selected = self.stack.pop()
            if selected:
                self.results.append((start, self.text[start:self.pos()]))


def mask_inline(text):
    # Delimitadores de código inline com a mesma quantidade de crases.
    pattern = re.compile(r'(?<!`)(`+)(?!`)([\s\S]*?)(?<!`)\1(?!`)')
    return pattern.sub(lambda m: re.sub(r'[^\r\n]', ' ', m[0]), text)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('id', help='ID exato, por exemplo GEMN-RSPT-001')
    parser.add_argument('--raiz', type=Path, help='Raiz do repositório; padrão: raiz Git atual')
    mode = parser.add_mutually_exclusive_group()
    for name in ('secao', 'inline', 'todos'):
        mode.add_argument('--'+name, dest='modo', action='store_const', const=name)
    parser.set_defaults(modo='secao')
    args = parser.parse_args()
    if not re.fullmatch(ID, args.id):
        parser.error('ID inválido')
    try:
        root = args.raiz
        if root is None:
            root = Path(subprocess.check_output(['git','rev-parse','--show-toplevel'], text=True, stderr=subprocess.DEVNULL).strip())
        root = root.resolve(strict=True)
        if not root.is_dir():
            raise ValueError('A raiz deve ser um diretório')
        declarations = {}
        fragments = []
        for path in sorted(root.rglob('*.md')):
            if not path.is_file() or path.is_symlink() or '.git' in path.relative_to(root).parts:
                continue
            text = path.read_text(encoding='utf-8-sig')
            visible = mask_code(text)
            visible = re.sub(r'<!--.*?(?:-->|\Z)', lambda m: re.sub(r'[^\r\n]', ' ', m[0]), visible, flags=re.S)
            for ident, line, content in sections(text, visible):
                declarations.setdefault(ident, []).append((path.relative_to(root), line, content))
            if args.modo != 'secao':
                spans = Spans(text, args.id)
                spans.feed(mask_inline(visible))
                spans.close()
                if any(selected for _, selected in spans.stack):
                    raise ValueError(f'Span associado não fechado: {path.relative_to(root)}')
                fragments.extend(content for _, content in sorted(spans.results))
        duplicates = {k:v for k,v in declarations.items() if len(v)>1}
        if duplicates:
            for ident, occurrences in sorted(duplicates.items()):
                print(f'ID duplicado: {ident}: '+', '.join(f'{p}:{n}' for p,n,_ in occurrences), file=sys.stderr)
            return 3
        if args.id not in declarations:
            print(f'ID não encontrado: {args.id}', file=sys.stderr)
            return 2
        section = declarations[args.id][0][2].rstrip()
        output = []
        if args.modo != 'inline':
            output.append(section)
        if args.modo != 'secao':
            output.extend(fragment.strip() for fragment in fragments)
        if not output:
            print(f'Nenhum fragmento inline associado: {args.id}', file=sys.stderr)
            return 2
        print('\n\n'.join(output))
        return 0
    except (OSError, UnicodeError, ValueError, subprocess.CalledProcessError) as exc:
        print(f'Erro: {exc}. Verifique a raiz (--raiz) e os arquivos.', file=sys.stderr)
        return 4


if __name__ == '__main__':
    sys.exit(main())
