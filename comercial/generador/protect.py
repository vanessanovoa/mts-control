import re, sys, zipfile
src, dst = sys.argv[1], sys.argv[2]
zin = zipfile.ZipFile(src)
files = {n: zin.read(n) for n in zin.namelist()}
doc = files['word/document.xml'].decode()
fields = ['[Nombre de la empresa]', '[Nombre y cargo del contacto]', '[dd/mm/aaaa]', '[INS-MTS-0000]',
          '[Nombre y apellido]', '[correo electrónico]', '[teléfono]']
n = 0
for f in fields:
    pat = re.compile(r'<w:r>(?:(?!</w:r>).)*?<w:t[^>]*>' + re.escape(f) + r'</w:t></w:r>', re.S)
    m = pat.findall(doc)
    assert len(m) == 1, (f, len(m))
    n += 1
    doc = doc.replace(m[0], f'<w:permStart w:id="{n}" w:edGrp="everyone"/>{m[0]}<w:permEnd w:id="{n}"/>')
files['word/document.xml'] = doc.encode()
s = files['word/settings.xml'].decode()
prot = '<w:documentProtection w:edit="readOnly" w:enforcement="1"/>'
# va después de zoom/proofState/etc. y antes de defaultTabStop
s = s.replace('<w:defaultTabStop', prot + '<w:defaultTabStop', 1)
assert prot in s
files['word/settings.xml'] = s.encode()
with zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED) as z:
    for k, v in files.items():
        if not k.endswith('/'): z.writestr(k, v)
print('campos editables:', n)
