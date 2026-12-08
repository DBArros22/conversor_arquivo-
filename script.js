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
// 1. ESTADO GLOBAL DA SPA
// ==========================================
let currentTool = 'home';
let selectedFiles = [];
let generatedBlob = null;
let generatedFileName = '';

const toolsConfig = {
    'merge': {
        title: 'Juntar arquivos PDF',
        desc: 'Selecione vários arquivos PDF para unificá-los em um único documento.',
        accept: '.pdf,application/pdf',
        multiple: true
    },
    'split': {
        title: 'Dividir arquivo PDF',
        desc: 'Extraia páginas específicas do seu documento PDF.',
        accept: '.pdf,application/pdf',
        multiple: false
    },
    'img-to-pdf': {
        title: 'Converter Imagem para PDF',
        desc: 'Transforme imagens JPG, PNG ou WEBP em um arquivo PDF.',
        accept: 'image/jpeg,image/png,image/webp',
        multiple: true
    },
    'pdf-to-img': {
        title: 'Converter PDF para JPG',
        desc: 'Converta cada página do seu PDF em imagens JPG compactadas em ZIP.',
        accept: '.pdf,application/pdf',
        multiple: false
    },
    'img-convert': {
        title: 'Converter Formato de Imagem',
        desc: 'Converta imagens entre JPG, PNG e WEBP direto no navegador.',
        accept: 'image/jpeg,image/png,image/webp',
        multiple: false
    },
    'compress': {
        title: 'Otimizar PDF',
        desc: 'Reescreva a estrutura interna e limpe metadados básicos do PDF.',
        accept: '.pdf,application/pdf',
        multiple: false
    },
    'rotate': {
        title: 'Rodar PDF',
        desc: 'Gire todas as páginas do documento PDF.',
        accept: '.pdf,application/pdf',
        multiple: false
    },
    'text-convert': {
        title: 'Converter Texto / Dados',
        desc: 'Converta arquivos .txt, .md, .csv ou .json para PDF ou TXT.',
        accept: '.txt,.md,.csv,.json,text/plain,text/csv,application/json',
        multiple: false
    }
};

// ==========================================
// 2. NAVEGAÇÃO SPA
// ==========================================
function navigate(route) {
    currentTool = route;
    document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));

    if (route === 'home') {
        document.getElementById('view-home').classList.remove('hidden');
    } else if (toolsConfig[route]) {
        setupWorkspace(route);
        document.getElementById('view-workspace').classList.remove('hidden');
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
    document.getElementById('drop-zone').classList.remove('hidden');
    document.getElementById('file-stage').classList.add('hidden');
    document.getElementById('result-stage').classList.add('hidden');
    renderToolOptions();
}

// ==========================================
// 3. UPLOAD E DRAG & DROP
// ==========================================
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    handleFiles(e.dataTransfer.files);
});

fileInput.addEventListener('change', (e) => handleFiles(e.target.files));

function handleFiles(files) {
    if (!files.length) return;
    const config = toolsConfig[currentTool];

    if (!config.multiple) {
        selectedFiles = [files[0]];
    } else {
        selectedFiles = [...selectedFiles, ...Array.from(files)];
    }

    renderFileList();
    document.getElementById('drop-zone').classList.add('hidden');
    document.getElementById('file-stage').classList.remove('hidden');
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
        removeBtn.addEventListener('click', () => removeFile(index));

        div.innerHTML = `
            <i class="fa-solid ${iconClass}"></i>
            <div class="file-name">${file.name}</div>
        `;
        div.prepend(removeBtn);
        list.appendChild(div);
    });
}

function removeFile(index) {
    selectedFiles.splice(index, 1);
    if (selectedFiles.length === 0) {
        resetWorkspace();
    } else {
        renderFileList();
    }
}

function renderToolOptions() {
    const optionsDiv = document.getElementById('tool-options');
    optionsDiv.innerHTML = '';
    optionsDiv.classList.remove('hidden');

    if (currentTool === 'split') {
        optionsDiv.innerHTML = `
            <label>Páginas para extrair (ex: 1, 3 ou 1-3):</label>
            <input type="text" id="split-pages" placeholder="Ex: 1-2" value="1">
        `;
    } else if (currentTool === 'rotate') {
        optionsDiv.innerHTML = `
            <label>Ângulo de rotação:</label>
            <select id="rotate-angle">
                <option value="90">90° Horário</option>
                <option value="180">180°</option>
                <option value="270">90° Anti-horário</option>
            </select>
        `;
    } else if (currentTool === 'img-convert') {
        optionsDiv.innerHTML = `
            <label>Formato de destino:</label>
            <select id="img-target-format">
                <option value="image/jpeg">JPG (.jpg)</option>
                <option value="image/png">PNG (.png)</option>
                <option value="image/webp">WEBP (.webp)</option>
            </select>
            <label>Qualidade (0.1 a 1.0 - para JPG e WEBP):</label>
            <input type="number" id="img-quality" min="0.1" max="1.0" step="0.1" value="0.9">
        `;
    } else if (currentTool === 'text-convert') {
        optionsDiv.innerHTML = `
            <label>Formato de saída:</label>
            <select id="text-target-format">
                <option value="pdf">Documento PDF (.pdf)</option>
                <option value="txt">Texto Puro (.txt)</option>
            </select>
        `;
    } else {
        optionsDiv.classList.add('hidden');
    }
}

// ==========================================
// 4. MOTOR DE CONVERSÃO (CLIENT-SIDE)
// ==========================================
async function processFiles() {
    if (!selectedFiles.length) return;
    showLoader(true, 'Processando seus arquivos...');

    try {
        const { PDFDocument, degrees } = PDFLib;

        if (currentTool === 'merge') {
            const mergedPdf = await PDFDocument.create();
            for (const file of selectedFiles) {
                const bytes = await file.arrayBuffer();
                const pdf = await PDFDocument.load(bytes);
                const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
                copiedPages.forEach((page) => mergedPdf.addPage(page));
            }
            const pdfBytes = await mergedPdf.save();
            generatedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
            generatedFileName = 'tinydesk_unido.pdf';

        } else if (currentTool === 'split') {
            const bytes = await selectedFiles[0].arrayBuffer();
            const srcPdf = await PDFDocument.load(bytes);
            const newPdf = await PDFDocument.create();
            const totalPages = srcPdf.getPageCount();

            const rangeInput = document.getElementById('split-pages').value;
            const pageIndices = parsePageRange(rangeInput, totalPages);

            const copiedPages = await newPdf.copyPages(srcPdf, pageIndices);
            copiedPages.forEach(page => newPdf.addPage(page));

            const pdfBytes = await newPdf.save();
            generatedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
            generatedFileName = 'tinydesk_dividido.pdf';

        } else if (currentTool === 'img-to-pdf') {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();

            for (let i = 0; i < selectedFiles.length; i++) {
                const imgData = await readFileAsDataURL(selectedFiles[i]);
                if (i > 0) doc.addPage();
                const imgProps = doc.getImageProperties(imgData);
                const pdfWidth = doc.internal.pageSize.getWidth();
                const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
                const format = selectedFiles[i].type.includes('png') ? 'PNG' : 'JPEG';
                doc.addImage(imgData, format, 0, 0, pdfWidth, pdfHeight);
            }
            generatedBlob = doc.output('blob');
            generatedFileName = 'tinydesk_imagens.pdf';

        } else if (currentTool === 'pdf-to-img') {
            const bytes = await selectedFiles[0].arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
            const zip = new JSZip();

            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const viewport = page.getViewport({ scale: 1.5 });
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                canvas.height = viewport.height;
                canvas.width = viewport.width;

                await page.render({ canvasContext: ctx, viewport: viewport }).promise;
                const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
                const base64Data = dataUrl.split(',')[1];
                zip.file(`pagina_${i}.jpg`, base64Data, { base64: true });
            }

            generatedBlob = await zip.generateAsync({ type: 'blob' });
            generatedFileName = 'tinydesk_paginas.zip';

        } else if (currentTool === 'img-convert') {
            const mimeType = document.getElementById('img-target-format').value;
            const quality = Math.min(1, Math.max(0.1, parseFloat(document.getElementById('img-quality').value) || 0.9));
            const ext = mimeType.split('/')[1].replace('jpeg', 'jpg');

            const dataUrl = await readFileAsDataURL(selectedFiles[0]);
            const img = await loadImage(dataUrl);

            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext('2d');
            if (mimeType === 'image/jpeg') {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            ctx.drawImage(img, 0, 0);

            generatedBlob = await new Promise((resolve) => canvas.toBlob(resolve, mimeType, quality));
            const baseName = selectedFiles[0].name.replace(/\.[^.]+$/, '');
            generatedFileName = `${baseName}_tinydesk.${ext}`;

        } else if (currentTool === 'compress') {
            const bytes = await selectedFiles[0].arrayBuffer();
            const pdfDoc = await PDFDocument.load(bytes);
            pdfDoc.setTitle('');
            pdfDoc.setAuthor('Tiny Desk Solutions');
            const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
            generatedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
            generatedFileName = 'tinydesk_otimizado.pdf';

        } else if (currentTool === 'rotate') {
            const angle = parseInt(document.getElementById('rotate-angle').value);
            const bytes = await selectedFiles[0].arrayBuffer();
            const pdfDoc = await PDFDocument.load(bytes);
            const pages = pdfDoc.getPages();
            pages.forEach(page => {
                const currentRotation = page.getRotation().angle;
                page.setRotation(degrees(currentRotation + angle));
            });
            const pdfBytes = await pdfDoc.save();
            generatedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
            generatedFileName = 'tinydesk_rotacionado.pdf';

        } else if (currentTool === 'text-convert') {
            const targetFormat = document.getElementById('text-target-format').value;
            const textContent = await selectedFiles[0].text();
            const baseName = selectedFiles[0].name.replace(/\.[^.]+$/, '');

            if (targetFormat === 'txt') {
                generatedBlob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
                generatedFileName = `${baseName}_tinydesk.txt`;
            } else {
                const { jsPDF } = window.jspdf;
                const doc = new jsPDF();
                const lines = doc.splitTextToSize(textContent, 180);
                let y = 15;
                lines.forEach((line) => {
                    if (y > 280) {
                        doc.addPage();
                        y = 15;
                    }
                    doc.text(line, 15, y);
                    y += 7;
                });
                generatedBlob = doc.output('blob');
                generatedFileName = `${baseName}_tinydesk.pdf`;
            }
        }

        document.getElementById('file-stage').classList.add('hidden');
        document.getElementById('result-stage').classList.remove('hidden');

    } catch (error) {
        alert('Erro ao processar arquivo: ' + error.message);
        console.error(error);
    } finally {
        showLoader(false);
    }
}

// ==========================================
// 5. EVENTOS DOS BOTÕES DA INTERFACE
// ==========================================
document.querySelectorAll('[data-route]').forEach((el) => {
    el.addEventListener('click', (e) => {
        if (el.tagName === 'A') e.preventDefault();
        navigate(el.dataset.route);
    });
});

document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);
document.getElementById('btn-select-files')?.addEventListener('click', () => fileInput.click());
document.getElementById('btn-add-more')?.addEventListener('click', () => fileInput.click());
document.getElementById('btn-process')?.addEventListener('click', processFiles);
document.getElementById('btn-reset')?.addEventListener('click', resetWorkspace);

document.getElementById('btn-download')?.addEventListener('click', () => {
    if (!generatedBlob) return;
    const url = URL.createObjectURL(generatedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = generatedFileName;
    a.click();
    URL.revokeObjectURL(url);
});

document.getElementById('link-privacy')?.addEventListener('click', (e) => {
    e.preventDefault();
    alert('Processamento 100% local no navegador. Nenhum arquivo exige conta ou login.');
});

document.getElementById('link-terms')?.addEventListener('click', (e) => {
    e.preventDefault();
    alert('Ferramenta gratuita disponibilizada por Tiny Desk Solutions.');
});

// ==========================================
// 6. FUNÇÕES AUXILIARES
// ==========================================
function showLoader(show, text = '') {
    const loader = document.getElementById('loader');
    document.getElementById('loader-text').innerText = text;
    if (show) loader.classList.remove('hidden');
    else loader.classList.add('hidden');
}

function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

function parsePageRange(input, maxPages) {
    const indices = new Set();
    const parts = input.split(',');
    parts.forEach(part => {
        if (part.includes('-')) {
            const [start, end] = part.split('-').map(n => parseInt(n.trim()));
            for (let i = start; i <= end; i++) {
                if (i >= 1 && i <= maxPages) indices.add(i - 1);
            }
        } else {
            const num = parseInt(part.trim());
            if (num >= 1 && num <= maxPages) indices.add(num - 1);
        }
    });
    return indices.size > 0 ? Array.from(indices) : [0];
} add add