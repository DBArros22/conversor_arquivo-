// ==========================================
// 0. GERENCIADOR DE TEMA (CLARO / ESCURO)
// ==========================================
function initTheme() {
    const savedTheme = localStorage.getItem('tinydesk_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('tinydesk_theme', next);
    updateThemeIcon(next);
}

function updateThemeIcon(theme) {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    btn.innerHTML = theme === 'dark'
        ? '<i class="fa-solid fa-sun"></i>'
        : '<i class="fa-solid fa-moon"></i>';
}

initTheme();

if (window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

// ==========================================
// 1. CATÁLOGO DAS 30 FERRAMENTAS
// ==========================================
let currentTool = 'home';
let selectedFiles = [];
let generatedBlob = null;
let generatedFileName = '';

const toolsConfig = {
    'merge': { title: 'Juntar PDF', desc: 'Mescle vários PDFs em um único documento.', accept: '.pdf,application/pdf', multiple: true, clientSupported: true },
    'split': { title: 'Dividir PDF', desc: 'Extraia páginas específicas do seu PDF.', accept: '.pdf,application/pdf', multiple: false, clientSupported: true },
    'compress': { title: 'Comprimir PDF', desc: 'Otimize a estrutura interna e metadados do PDF.', accept: '.pdf,application/pdf', multiple: false, clientSupported: true },
    'pdf-to-word': { title: 'PDF para Word', desc: 'Extrai texto do PDF em formato de documento simples (.txt/.rtf) no navegador.', accept: '.pdf,application/pdf', multiple: false, clientSupported: 'text-extract' },
    'pdf-to-ppt': { title: 'PDF para PowerPoint', desc: 'Requer motor/serviço de conversão de layout para PPTX editável.', accept: '.pdf,application/pdf', multiple: false, clientSupported: false },
    'pdf-to-excel': { title: 'PDF para Excel', desc: 'Extrai linhas de texto do PDF em CSV compatível com planilhas.', accept: '.pdf,application/pdf', multiple: false, clientSupported: 'csv-extract' },
    'word-to-pdf': { title: 'Word para PDF', desc: 'Converte arquivos de texto/HTML simples para PDF no navegador.', accept: '.txt,.html,.htm,.md', multiple: false, clientSupported: 'text-to-pdf' },
    'ppt-to-pdf': { title: 'PowerPoint para PDF', desc: 'Requer motor de renderização de apresentações para conversão fiel.', accept: '.ppt,.pptx', multiple: false, clientSupported: false },
    'excel-to-pdf': { title: 'Excel para PDF', desc: 'Converte arquivos CSV para PDF no navegador.', accept: '.csv,.txt', multiple: false, clientSupported: 'text-to-pdf' },
    'edit-pdf': { title: 'Editar PDF', desc: 'Adicione texto na primeira página do PDF.', accept: '.pdf,application/pdf', multiple: false, clientSupported: 'add-text' },
    'pdf-to-jpg': { title: 'PDF para JPG', desc: 'Converta páginas do PDF em imagens JPG dentro de um ZIP.', accept: '.pdf,application/pdf', multiple: false, clientSupported: true },
    'jpg-to-pdf': { title: 'JPG para PDF', desc: 'Converta imagens JPG/PNG/WEBP em PDF.', accept: 'image/jpeg,image/png,image/webp', multiple: true, clientSupported: true },
    'sign-pdf': { title: 'Assinar PDF', desc: 'Adicione assinatura em texto na última página do PDF.', accept: '.pdf,application/pdf', multiple: false, clientSupported: 'sign-text' },
    'watermark': { title: 'Marca d\'água', desc: 'Insira texto de marca d\'água nas páginas do PDF.', accept: '.pdf,application/pdf', multiple: false, clientSupported: true },
    'rotate': { title: 'Rodar PDF', desc: 'Gire todas as páginas do PDF.', accept: '.pdf,application/pdf', multiple: false, clientSupported: true },
    'html-to-pdf': { title: 'HTML para PDF', desc: 'Cole código HTML/texto ou envie arquivo .html/.txt para gerar PDF.', accept: '.html,.htm,.txt', multiple: false, clientSupported: 'text-to-pdf' },
    'unlock-pdf': { title: 'Desbloquear PDF', desc: 'PDFs protegidos por senha forte exigem senha ou ferramenta nativa.', accept: '.pdf,application/pdf', multiple: false, clientSupported: false },
    'protect-pdf': { title: 'Proteger PDF', desc: 'Criptografia PDF padrão requer biblioteca/serviço com suporte a permissões/senha.', accept: '.pdf,application/pdf', multiple: false, clientSupported: false },
    'organize-pdf': { title: 'Organizar PDF', desc: 'Selecione a ordem das páginas (ex: 2,1,3).', accept: '.pdf,application/pdf', multiple: false, clientSupported: 'reorder' },
    'pdf-to-pdfa': { title: 'PDF para PDF/A', desc: 'Conformidade ISO PDF/A completa requer motor/validador específico.', accept: '.pdf,application/pdf', multiple: false, clientSupported: false },
    'repair-pdf': { title: 'Reparar PDF', desc: 'Tenta regravar/recuperar estrutura de um PDF com pdf-lib.', accept: '.pdf,application/pdf', multiple: false, clientSupported: 'compress' },
    'page-numbers': { title: 'Números de página', desc: 'Adicione numeração de páginas no rodapé do PDF.', accept: '.pdf,application/pdf', multiple: false, clientSupported: true },
    'scan-to-pdf': { title: 'Digitalize e transforme em PDF', desc: 'Selecione fotos/imagens capturadas para gerar um PDF.', accept: 'image/*', multiple: true, clientSupported: 'jpg-to-pdf' },
    'ocr-pdf': { title: 'OCR PDF', desc: 'Reconhecimento óptico de caracteres (OCR) requer biblioteca OCR (ex: Tesseract.js) ou serviço.', accept: '.pdf,image/*', multiple: false, clientSupported: false },
    'compare-pdf': { title: 'Comparar PDF', desc: 'Comparação visual lado a lado requer visualização avançada de documentos.', accept: '.pdf,application/pdf', multiple: true, clientSupported: false },
    'redact-pdf': { title: 'Ocultar PDF', desc: 'Desenhe um retângulo de ocultação na primeira página do PDF.', accept: '.pdf,application/pdf', multiple: false, clientSupported: 'redact' },
    'crop-pdf': { title: 'Recortar PDF', desc: 'Ajuste as margens (CropBox) das páginas do PDF.', accept: '.pdf,application/pdf', multiple: false, clientSupported: 'crop' },
    'pdf-forms': { title: 'Formulários PDF', desc: 'Criação/detecção interativa de campos AcroForm requer suporte específico.', accept: '.pdf,application/pdf', multiple: false, clientSupported: false },
    'ai-summarize': { title: 'Resumir com IA', desc: 'Requer integração com API de IA para gerar resumos.', accept: '.pdf,.txt,.md', multiple: false, clientSupported: false },
    'ai-translate': { title: 'Traduzir PDF', desc: 'Requer integração com API de tradução/IA preservando layout.', accept: '.pdf,.txt,.md', multiple: false, clientSupported: false }
};

// ==========================================
// 2. NAVEGAÇÃO SPA
// ==========================================
function navigate(route) {
    currentTool = route;
    document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));

    if (route === 'home') {
        document.getElementById('view-home')?.classList.remove('hidden');
    } else if (toolsConfig[route]) {
        setupWorkspace(route);
        document.getElementById('view-workspace')?.classList.remove('hidden');
    }
}

function setupWorkspace(toolKey) {
    const config = toolsConfig[toolKey];
    document.getElementById('tool-title').innerText = config.title;
    document.getElementById('tool-desc').innerText = config.desc;

    const fileInput = document.getElementById('file-input');
    fileInput.accept = config.accept;
    fileInput.multiple = config.multiple;

    resetWorkspace();
}

function resetWorkspace() {
    selectedFiles = [];
    generatedBlob = null;
    document.getElementById('file-input').value = '';
    document.getElementById('drop-zone')?.classList.remove('hidden');
    document.getElementById('file-stage')?.classList.add('hidden');
    document.getElementById('result-stage')?.classList.add('hidden');
    renderToolOptions();
}

// ==========================================
// 3. DELEGAÇÃO DE EVENTOS
// ==========================================
document.addEventListener('click', (e) => {
    const routeEl = e.target.closest('[data-route]');
    if (routeEl) {
        if (routeEl.tagName === 'A') e.preventDefault();
        navigate(routeEl.dataset.route);
        return;
    }

    if (e.target.closest('#theme-toggle')) {
        toggleTheme();
        return;
    }

    if (e.target.closest('#btn-select-files') || e.target.closest('#btn-add-more')) {
        document.getElementById('file-input')?.click();
        return;
    }

    if (e.target.closest('#btn-process')) {
        processFiles();
        return;
    }

    if (e.target.closest('#btn-reset')) {
        resetWorkspace();
        return;
    }

    if (e.target.closest('#btn-download')) {
        if (!generatedBlob) return;
        const url = URL.createObjectURL(generatedBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = generatedFileName;
        a.click();
        URL.revokeObjectURL(url);
        return;
    }

    if (e.target.closest('#link-privacy')) {
        e.preventDefault();
        alert('Processamento local no navegador. Nenhum login é exigido.');
        return;
    }

    if (e.target.closest('#link-terms')) {
        e.preventDefault();
        alert('Ferramenta disponibilizada por Tiny Desk Solutions.');
    }
});

// ==========================================
// 4. UPLOAD E DRAG & DROP
// ==========================================
document.addEventListener('dragover', (e) => {
    const dropZone = e.target.closest('#drop-zone');
    if (dropZone) {
        e.preventDefault();
        dropZone.classList.add('dragover');
    }
});

document.addEventListener('dragleave', (e) => {
    const dropZone = e.target.closest('#drop-zone');
    if (dropZone) dropZone.classList.remove('dragover');
});

document.addEventListener('drop', (e) => {
    const dropZone = e.target.closest('#drop-zone');
    if (dropZone) {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        handleFiles(e.dataTransfer.files);
    }
});

document.addEventListener('change', (e) => {
    if (e.target.id === 'file-input') handleFiles(e.target.files);
    if (e.target.id === 'opt-angle') updateRotatePreviewVisual();
});

function handleFiles(files) {
    if (!files || !files.length) return;
    const config = toolsConfig[currentTool];
    if (!config) return;

    selectedFiles = config.multiple ? [...selectedFiles, ...Array.from(files)] : [files[0]];
    renderFileList();
    document.getElementById('drop-zone')?.classList.add('hidden');
    document.getElementById('file-stage')?.classList.remove('hidden');

    if (currentTool === 'rotate' && selectedFiles[0]) {
        renderPdfRotatePreview(selectedFiles[0]);
    }
}

function renderFileList() {
    const list = document.getElementById('file-list');
    list.innerHTML = '';

    selectedFiles.forEach((file, index) => {
        const isImage = file.type.startsWith('image/');
        const iconClass = isImage ? 'fa-file-image' : 'fa-file-lines';

        const div = document.createElement('div');
        div.className = 'file-item';

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'remove-file';
        removeBtn.innerHTML = '&times;';
        removeBtn.addEventListener('click', () => {
            selectedFiles.splice(index, 1);
            if (!selectedFiles.length) resetWorkspace();
            else {
                renderFileList();
                if (currentTool === 'rotate' && selectedFiles[0]) {
                    renderPdfRotatePreview(selectedFiles[0]);
                }
            }
        });

        div.innerHTML = `
            <i class="fa-solid ${iconClass}"></i>
            <div class="file-name">${file.name}</div>
        `;
        div.prepend(removeBtn);
        list.appendChild(div);
    });
}

function updateRotatePreviewVisual() {
    const canvas = document.getElementById('rotate-preview-canvas');
    const caption = document.getElementById('rotate-preview-caption');
    const angleSelect = document.getElementById('opt-angle');
    const angle = angleSelect ? parseInt(angleSelect.value, 10) : 0;

    if (canvas) {
        canvas.style.transform = `rotate(${angle}deg)`;
    }
    if (caption) {
        caption.innerText = `Prévia em tempo real: ${angle}° de rotação (página 1)`;
    }
}

async function renderPdfRotatePreview(file) {
    const stage = document.getElementById('rotate-preview-stage');
    const caption = document.getElementById('rotate-preview-caption');
    if (!stage || !file || !window.pdfjsLib) return;

    try {
        if (caption) caption.innerText = 'Renderizando prévia da página 1...';
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: 0.55 });

        const canvas = document.createElement('canvas');
        canvas.id = 'rotate-preview-canvas';
        canvas.className = 'rotate-preview-canvas';
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;

        stage.innerHTML = '';
        stage.appendChild(canvas);
        updateRotatePreviewVisual();
    } catch (err) {
        stage.innerHTML = '<p style="color: var(--text-muted); font-size: 0.85rem;">Não foi possível renderizar a prévia deste PDF.</p>';
        console.error(err);
    }
}

function renderToolOptions() {
    const optionsDiv = document.getElementById('tool-options');
    optionsDiv.innerHTML = '';
    optionsDiv.classList.remove('hidden');

    if (currentTool === 'split') {
        optionsDiv.innerHTML = `<label>Páginas (ex: 1, 3 ou 1-3):</label><input type="text" id="opt-pages" value="1">`;
    } else if (currentTool === 'rotate') {
        optionsDiv.innerHTML = `
            <label>Ângulo de rotação (acompanhe na prévia antes de confirmar):</label>
            <select id="opt-angle">
                <option value="0">0° (Sem rotação)</option>
                <option value="90" selected>90° Horário</option>
                <option value="180">180°</option>
                <option value="270">270° (90° Anti-horário)</option>
            </select>
            <div class="rotate-preview-box">
                <div id="rotate-preview-stage" class="rotate-preview-stage">
                    <span style="color: var(--text-muted); font-size: 0.85rem;">Selecione um PDF para visualizar</span>
                </div>
                <div id="rotate-preview-caption" class="rotate-preview-caption">Prévia em tempo real: 90° de rotação (página 1)</div>
            </div>
        `;
        if (selectedFiles[0]) {
            renderPdfRotatePreview(selectedFiles[0]);
        }
    } else if (currentTool === 'watermark') {
        optionsDiv.innerHTML = `<label>Texto da marca d'água:</label><input type="text" id="opt-text" value="Tiny Desk Solutions">`;
    } else if (currentTool === 'edit-pdf' || currentTool === 'sign-pdf') {
        optionsDiv.innerHTML = `<label>Texto / Assinatura:</label><input type="text" id="opt-text" value="Assinado por Tiny Desk Solutions">`;
    } else if (currentTool === 'organize-pdf') {
        optionsDiv.innerHTML = `<label>Ordem das páginas (ex: 2,1,3):</label><input type="text" id="opt-pages" value="1">`;
    } else if (currentTool === 'crop-pdf') {
        optionsDiv.innerHTML = `<label>Margem de corte em pontos (ex: 20):</label><input type="number" id="opt-margin" value="20" min="0" max="200">`;
    } else if (currentTool === 'html-to-pdf' || currentTool === 'word-to-pdf' || currentTool === 'excel-to-pdf') {
        optionsDiv.innerHTML = `<label>Ou cole o texto/HTML aqui (opcional se já enviou arquivo):</label><textarea id="opt-raw-text" placeholder="Cole seu conteúdo aqui..."></textarea>`;
    } else {
        optionsDiv.classList.add('hidden');
    }
}

// ==========================================
// 5. PROCESSAMENTO
// ==========================================
async function processFiles() {
    const config = toolsConfig[currentTool];
    if (!config) return;

    if (!config.clientSupported) {
        alert(`${config.title}: este recurso requer biblioteca específica, API/IA ou processamento no servidor para resultado completo. No navegador puro sem backend, ele não é executado nativamente.`);
        return;
    }

    const rawText = document.getElementById('opt-raw-text')?.value?.trim();
    if (!selectedFiles.length && !rawText) return;

    showLoader(true, 'Processando...');

    try {
        const { PDFDocument, degrees, rgb, StandardFonts } = PDFLib;
        const mode = config.clientSupported === true ? currentTool : config.clientSupported;

        if (mode === 'merge') {
            const merged = await PDFDocument.create();
            for (const f of selectedFiles) {
                const pdf = await PDFDocument.load(await f.arrayBuffer());
                const pages = await merged.copyPages(pdf, pdf.getPageIndices());
                pages.forEach(p => merged.addPage(p));
            }
            generatedBlob = new Blob([await merged.save()], { type: 'application/pdf' });
            generatedFileName = 'tinydesk_unido.pdf';

        } else if (mode === 'split') {
            const src = await PDFDocument.load(await selectedFiles[0].arrayBuffer());
            const out = await PDFDocument.create();
            const indices = parsePageRange(document.getElementById('opt-pages')?.value || '1', src.getPageCount());
            (await out.copyPages(src, indices)).forEach(p => out.addPage(p));
            generatedBlob = new Blob([await out.save()], { type: 'application/pdf' });
            generatedFileName = 'tinydesk_dividido.pdf';

        } else if (mode === 'compress') {
            const pdf = await PDFDocument.load(await selectedFiles[0].arrayBuffer());
            pdf.setTitle('');
            pdf.setAuthor('Tiny Desk Solutions');
            generatedBlob = new Blob([await pdf.save({ useObjectStreams: true })], { type: 'application/pdf' });
            generatedFileName = 'tinydesk_comprimido.pdf';

        } else if (mode === 'rotate') {
             const angle = parseInt(document.getElementById('opt-angle')?.value || '0', 10);
               const pdf = await PDFDocument.load(await selectedFiles[0].arrayBuffer());
             pdf.getPages().forEach(p => p.setRotation(degrees(p.getRotation().angle + angle)));
              generatedBlob = new Blob([await pdf.save()], { type: 'application/pdf' });
             generatedFileName = 'tinydesk_rotacionado.pdf';

        } else if (mode === 'jpg-to-pdf') {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            for (let i = 0; i < selectedFiles.length; i++) {
                const imgData = await readFileAsDataURL(selectedFiles[i]);
                if (i > 0) doc.addPage();
                const props = doc.getImageProperties(imgData);
                const w = doc.internal.pageSize.getWidth();
                const h = (props.height * w) / props.width;
                const fmt = selectedFiles[i].type.includes('png') ? 'PNG' : 'JPEG';
                doc.addImage(imgData, fmt, 0, 0, w, h);
            }
            generatedBlob = doc.output('blob');
            generatedFileName = 'tinydesk_imagens.pdf';

        } else if (mode === 'pdf-to-jpg') {
            const pdf = await pdfjsLib.getDocument({ data: await selectedFiles[0].arrayBuffer() }).promise;
            const zip = new JSZip();
            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const vp = page.getViewport({ scale: 1.5 });
                const canvas = document.createElement('canvas');
                canvas.width = vp.width;
                canvas.height = vp.height;
                await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
                zip.file(`pagina_${i}.jpg`, canvas.toDataURL('image/jpeg', 0.9).split(',')[1], { base64: true });
            }
            generatedBlob = await zip.generateAsync({ type: 'blob' });
            generatedFileName = 'tinydesk_paginas.zip';

        } else if (mode === 'watermark' || mode === 'page-numbers' || mode === 'add-text' || mode === 'sign-text') {
            const pdf = await PDFDocument.load(await selectedFiles[0].arrayBuffer());
            const font = await pdf.embedFont(StandardFonts.HelveticaBold);
            const pages = pdf.getPages();
            const customText = document.getElementById('opt-text')?.value || 'Tiny Desk Solutions';

            pages.forEach((p, idx) => {
                const { width, height } = p.getSize();
                if (mode === 'watermark') {
                    p.drawText(customText, { x: width / 5, y: height / 2, size: 28, font, color: rgb(0.06, 0.72, 0.5), opacity: 0.25, rotate: degrees(30) });
                } else if (mode === 'page-numbers') {
                    p.drawText(`${idx + 1} / ${pages.length}`, { x: width / 2 - 15, y: 20, size: 11, font, color: rgb(0.2, 0.2, 0.2) });
                } else if (mode === 'add-text' && idx === 0) {
                    p.drawText(customText, { x: 40, y: height - 50, size: 16, font, color: rgb(0.05, 0.58, 0.41) });
                } else if (mode === 'sign-text' && idx === pages.length - 1) {
                    p.drawText(customText, { x: 40, y: 50, size: 14, font, color: rgb(0.05, 0.58, 0.41) });
                }
            });

            generatedBlob = new Blob([await pdf.save()], { type: 'application/pdf' });
            generatedFileName = `tinydesk_${mode}.pdf`;

        } else if (mode === 'redact') {
            const pdf = await PDFDocument.load(await selectedFiles[0].arrayBuffer());
            const first = pdf.getPages()[0];
            const { height } = first.getSize();
            first.drawRectangle({ x: 30, y: height - 90, width: 220, height: 26, color: rgb(0, 0, 0) });
            generatedBlob = new Blob([await pdf.save()], { type: 'application/pdf' });
            generatedFileName = 'tinydesk_ocultado.pdf';

        } else if (mode === 'crop') {
            const margin = Math.max(0, parseFloat(document.getElementById('opt-margin')?.value || '20'));
            const pdf = await PDFDocument.load(await selectedFiles[0].arrayBuffer());
            pdf.getPages().forEach(p => {
                const { width, height } = p.getSize();
                p.setCropBox(margin, margin, Math.max(50, width - margin * 2), Math.max(50, height - margin * 2));
            });
            generatedBlob = new Blob([await pdf.save()], { type: 'application/pdf' });
            generatedFileName = 'tinydesk_recortado.pdf';

        } else if (mode === 'reorder') {
            const src = await PDFDocument.load(await selectedFiles[0].arrayBuffer());
            const out = await PDFDocument.create();
            const order = parsePageRange(document.getElementById('opt-pages')?.value || '1', src.getPageCount());
            (await out.copyPages(src, order)).forEach(p => out.addPage(p));
            generatedBlob = new Blob([await out.save()], { type: 'application/pdf' });
            generatedFileName = 'tinydesk_organizado.pdf';

        } else if (mode === 'text-to-pdf') {
            let content = rawText;
            if (!content && selectedFiles[0]) {
                content = (await selectedFiles[0].text()).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
            }
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            const lines = doc.splitTextToSize(content || 'Documento gerado por Tiny Desk Solutions', 180);
            let y = 15;
            lines.forEach(line => {
                if (y > 280) { doc.addPage(); y = 15; }
                doc.text(line, 15, y);
                y += 7;
            });
            generatedBlob = doc.output('blob');
            generatedFileName = 'tinydesk_convertido.pdf';

        } else if (mode === 'text-extract' || mode === 'csv-extract') {
            const pdf = await pdfjsLib.getDocument({ data: await selectedFiles[0].arrayBuffer() }).promise;
            let fullText = '';
            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const tc = await page.getTextContent();
                const pageText = tc.items.map(item => item.str).join(mode === 'csv-extract' ? ';' : ' ');
                fullText += `--- Página ${i} ---\n${pageText}\n\n`;
            }
            const ext = mode === 'csv-extract' ? 'csv' : 'txt';
            generatedBlob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
            generatedFileName = `tinydesk_extraido.${ext}`;
        }

        document.getElementById('file-stage').classList.add('hidden');
        document.getElementById('result-stage').classList.remove('hidden');

    } catch (err) {
        alert('Erro ao processar: ' + err.message);
        console.error(err);
    } finally {
        showLoader(false);
    }
}

// ==========================================
// 6. AUXILIARES
// ==========================================
function showLoader(show, text = '') {
    const loader = document.getElementById('loader');
    document.getElementById('loader-text').innerText = text;
    loader.classList.toggle('hidden', !show);
}

function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

function parsePageRange(input, maxPages) {
    const indices = [];
    input.split(',').forEach(part => {
        const trimmed = part.trim();
        if (trimmed.includes('-')) {
            const [a, b] = trimmed.split('-').map(n => parseInt(n, 10));
            for (let i = a; i <= b; i++) {
                if (i >= 1 && i <= maxPages) indices.push(i - 1);
            }
        } else {
            const n = parseInt(trimmed, 10);
            if (n >= 1 && n <= maxPages) indices.push(n - 1);
        }
    });
    return indices.length ? indices : [0];
}