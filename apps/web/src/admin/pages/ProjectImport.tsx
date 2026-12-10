import { useState, type ChangeEvent } from 'react';
import { Download, FileUp, LoaderCircle } from 'lucide-react';
import { ApiError, apiUpload } from '../../lib/api';

interface ImportPage {
  id: number | null;
  title: string;
  slug: string;
  action: 'CRIAR' | 'ATUALIZAR';
  sections: number;
  assets: number;
  published: boolean;
}

interface ImportResponse { pages: ImportPage[]; dryRun: boolean }

export function ProjectImport() {
  const [file, setFile] = useState<File | null>(null);
  const [publish, setPublish] = useState(false);
  const [preview, setPreview] = useState<ImportPage[] | null>(null);
  const [validatedFile, setValidatedFile] = useState('');
  const [validatedPublish, setValidatedPublish] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null);
    setPreview(null);
    setValidatedFile('');
    setError('');
    setNotice('');
  }

  function packageForm() {
    if (!file) throw new Error('Selecione o arquivo JSON do projeto.');
    const form = new FormData();
    form.append('package', file);
    form.append('publish', String(publish));
    return form;
  }

  async function validatePackage() {
    setBusy(true);
    setError('');
    setNotice('');
    setPreview(null);
    try {
      const result = await apiUpload<ImportResponse>('/site-import/preview', packageForm());
      setPreview(result.pages);
      setValidatedFile(file?.name ?? '');
      setValidatedPublish(publish);
      setNotice('Validação concluída. Nenhuma página foi alterada.');
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : cause instanceof Error ? cause.message : 'Não foi possível validar o modelo.');
    } finally { setBusy(false); }
  }

  async function importPackage() {
    if (!file || !preview || validatedFile !== file.name || validatedPublish !== publish) {
      setError('Valide o arquivo novamente antes de importar.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await apiUpload<ImportResponse>('/site-import', packageForm());
      setPreview(result.pages);
      setValidatedFile('');
      setNotice(`${result.pages.length} página(s) importada(s). As páginas não publicadas ficam como rascunho.`);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : cause instanceof Error ? cause.message : 'Não foi possível importar o projeto.');
    } finally { setBusy(false); }
  }

  const previewIsCurrent = Boolean(file && preview && validatedFile === file.name && validatedPublish === publish);

  return <div className="mx-auto max-w-4xl space-y-6">
    <header>
      <p className="text-sm font-medium text-brand-dark">Conteúdo do site</p>
      <h1 className="mt-1 text-2xl font-semibold">Importar projeto</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-500">Baixe um modelo editável, personalize páginas e imagens fora do painel e envie o pacote JSON para criar ou atualizar páginas.</p>
    </header>

    <section className="panel space-y-4 p-5 sm:p-6">
      <div>
        <h2 className="font-semibold">Modelo de referência</h2>
        <p className="mt-1 text-sm text-ink-500">O pacote do Vasconcelos inclui o manifesto e os arquivos de imagem. Edite os textos e configurações no JSON; mantenha as referências `asset:` e os arquivos juntos.</p>
      </div>
      <a href="/api/site-import/template" className="btn-ghost inline-flex" download>
        <Download size={16} /> Baixar modelo Vasconcelos (.json)
      </a>
    </section>

    <section className="panel space-y-5 p-5 sm:p-6">
      <div>
        <h2 className="font-semibold">Enviar modelo editado</h2>
        <p className="mt-1 text-sm text-ink-500">O arquivo é validado antes de qualquer gravação. Os slugs existentes serão atualizados em vez de duplicados.</p>
      </div>

      <label className="block">
        <span className="label">Pacote do projeto (.json, até 20 MB)</span>
        <input className="input" type="file" accept=".json,application/json" onChange={selectFile} />
        {file && <span className="mt-1 block text-xs text-ink-500">Selecionado: {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB</span>}
      </label>

      <label className="flex items-start gap-3 rounded-md border border-ink-100 p-3 text-sm">
        <input type="checkbox" checked={publish} onChange={(event) => { setPublish(event.target.checked); setPreview(null); setValidatedFile(''); setNotice(''); }} />
        <span><strong>Publicar páginas marcadas no modelo.</strong><span className="mt-1 block text-ink-500">Desmarcado, tudo entra como rascunho. Marcado, somente páginas com `publish: true` serão publicadas.</span></span>
      </label>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-ghost" onClick={() => void validatePackage()} disabled={!file || busy}>
          {busy ? <LoaderCircle size={16} className="animate-spin" /> : <FileUp size={16} />}
          {busy ? 'Validando…' : 'Validar modelo'}
        </button>
        <button type="button" className="btn-primary" onClick={() => void importPackage()} disabled={!previewIsCurrent || busy}>
          {busy ? 'Processando…' : 'Importar páginas'}
        </button>
      </div>

      {error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">{notice}</p>}

      {preview && <div className="space-y-3" aria-live="polite">
        <h3 className="text-sm font-semibold">Páginas no pacote</h3>
        <ul className="divide-y divide-ink-100 rounded-md border border-ink-100">
          {preview.map((page) => <li key={page.slug} className="flex flex-wrap items-center gap-2 p-3 text-sm">
            <span className="min-w-0 flex-1 font-medium">{page.title}<span className="ml-2 font-normal text-ink-500">/{page.slug}</span></span>
            <span className="text-xs text-ink-500">{page.action.toLowerCase()} · {page.sections} seções · {page.assets} imagens</span>
            <span className={`rounded-full px-2 py-1 text-xs ${page.published ? 'bg-green-50 text-green-800' : 'bg-amber-50 text-amber-800'}`}>{page.published ? 'Será publicada' : 'Rascunho'}</span>
          </li>)}
        </ul>
      </div>}
    </section>
  </div>;
}
