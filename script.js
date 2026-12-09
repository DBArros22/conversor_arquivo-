if (typeof pdfjsLib !== 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
}

let currentTool = null;
let selectedFiles = [];

const TOOLS_CONFIG = {
    'merge-pdf': {
        title: 'Juntar PDFs',
        desc: 'Selecione 2 ou mais arquivos PDF para unir em um único documento.',
        accept: '.pdf',
        multiple: true,
        optionsHTML: ''
    },
    'split-pdf': {
        title: 'Dividir PDF',
        desc: 'Separa cada página do PDF em arquivos individuais dentro de um .ZIP.',
        accept: '.pdf',
        multiple: false,
        optionsHTML: ''
    },
    'img-to-pdf': {
        title: 'Imagem para PDF',
        desc: 'Converte imagens JPG, PNG ou WEBP em um documento PDF.',
        accept: 'image/png, image/jpeg, image/webp',
        multiple: true,
        optionsHTML: ''
    },
    'pdf-to-img': {
        title: 'PDF para Imagens',
        desc: 'Extrai cada página do PDF como imagem PNG dentro de um .ZIP.',
        accept: '.pdf',
        multiple: false,
        optionsHTML: ''
    },
    'convert-img': {
        title: 'Converter Formato de Imagem',
        desc: 'Altera o formato entre PNG, JPG, WEBP e BMP.',
        accept: 'image/*',
        multiple: true,
        optionsHTML: `
            <div class="flex items-center space-x-4">
                <label for="target-format" class="text-sm font-semibold text-slate-700">Novo formato:</label>
                <select id="target-format" class="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium">
                    <option value="image/png">PNG</option>
                    <option value="image/jpeg">JPG</option>
                    <option value="image/webp">WEBP</option>
                    <option value="image/bmp">BMP</option>
                </select>
            </div>
        `
    },
    'resize-img': {
        title: 'Redimensionar / Comprimir Imagem',
        desc: 'Ajusta a escala percentual e a qualidade de compressão.',
        accept: 'image/*',
        multiple: true,
        optionsHTML: `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label for="resize-scale" class="block text-xs font-semibold text-slate-700 mb-1">Escala (%)</label>
                    <input id="resize-scale" type="number" min="10" max="200" value="70" class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
                <div>
                    <label for="resize-quality" class="block text-xs font-semibold text-slate-700 mb-1">Qualidade JPG/WEBP (0.1 a 1.0)</label>
                    <input id="resize-quality" type="number" step="0.1" min="0.1" max="1" value="0.8" class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
            </div>
        `
    },
    'excel-to-pdf': {
        title: 'Excel / LibreOffice / CSV para PDF',
        desc: 'Converte planilhas (.xlsx, .ods, .xls, .csv) em tabela PDF.',
        accept: '.xlsx, .ods, .xls, .csv',
        multiple: false,
        optionsHTML: ''
    },
    'pdf-to-excel': {
        title: 'PDF para Excel / LibreOffice',
        desc: 'Extrai texto estruturado por linhas e colunas do PDF para planilha.',
        accept: '.pdf',
        multiple: false,
        optionsHTML: `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label for="spreadsheet-format" class="block text-xs font-semibold text-slate-700 mb-1">Formato da Planilha:</label>
                    <select id="spreadsheet-format" class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium">
                        <option value="xlsx">Excel (.xlsx) - Compatível com Excel e LibreOffice</option>
                        <option value="ods">OpenDocument (.ods) - Nativo LibreOffice Calc</option>
                        <option value="csv">CSV (.csv) - Universal</option>
                    </select>
                </div>
                <div>
                    <label for="sheet-mode" class="block text-xs font-semibold text-slate-700 mb-1">Organização das Páginas:</label>
                    <select id="sheet-mode" class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium">
                        <option value="single">Tudo em uma única aba</option>
                        <option value="per-page">Uma aba por página do PDF</option>
                    </select>
                </div>
            </div>
        `
    },
    'pdf-to-txt': {
        title: 'PDF para TXT',
        desc: 'Extrai o texto de cada página de um PDF e gera um arquivo .txt.',
        accept: '.pdf',
        multiple: false,
        optionsHTML: ''
    },
    'txt-to-pdf': {
        title: 'TXT / Markdown para PDF',
        desc: 'Converte arquivos de texto (.txt, .md) em documento PDF.',
        accept: '.txt, .md',
        multiple: false,
        optionsHTML: ''
    },
    'csv-to-json': {
        title: 'Excel / LibreOffice / CSV para JSON',
        desc: 'Converte a primeira aba da planilha ou CSV em arquivo .json.',
        accept: '.xlsx, .ods, .xls, .csv',
        multiple: false,
        optionsHTML: ''
    },
    'json-to-csv': {
        title: 'JSON para CSV',
        desc: 'Converte um arquivo .json (array de objetos) em planilha .csv.',
        accept: '.json',
        multiple: false,
        optionsHTML: ''
    }
};

function switchTool(toolId) {
    currentTool = toolId;
    const viewDashboard = document.getElementById('view-dashboard');
    const viewWorkspace = document.getElementById('view-workspace');

    if (!toolId) {
        viewDashboard.classList.remove('hidden');
        viewWorkspace.classList.add('hidden');
        resetWorkspace();
        return;
    }

    const config = TOOLS_CONFIG[toolId];
    document.getElementById('tool-title').textContent = config.title;
    document.getElementById('tool-desc').textContent = config.desc;
    document.getElementById('accepted-formats').textContent = `Formatos aceitos: ${config.accept}`;

    const input = document.getElementById('file-input');
    input.accept = config.accept;
    input.multiple = config.multiple;

    const optionsBox = document.getElementById('tool-options');
    if (config.optionsHTML) {
        optionsBox.innerHTML = config.optionsHTML;
        optionsBox.classList.remove('hidden');
    } else {
        optionsBox.innerHTML = '';
        optionsBox.classList.add('hidden');
    }

    viewDashboard.classList.add('hidden');
    viewWorkspace.classList.remove('hidden');
    resetWorkspace();
}

document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');

    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-active');
    });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-active'));
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-active');
        if (e.dataTransfer.files.length > 0) handleFiles(e.dataTransfer.files);
    });
    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) handleFiles(e.target.files);
    });
});

function handleFiles(files) {
    if (!currentTool) return;
    const config = TOOLS_CONFIG[currentTool];
    selectedFiles = config.multiple ? [...selectedFiles, ...Array.from(files)] : [files[0]];
    updateFileList();
}

function updateFileList() {
    const container = document.getElementById('file-list-container');
    const list = document.getElementById('file-list');
    const actionBtn = document.getElementById('action-btn');
    const clearBtn = document.getElementById('clear-btn');

    list.innerHTML = '';
    if (selectedFiles.length === 0) {
        container.classList.add('hidden');
        clearBtn.classList.add('hidden');
        actionBtn.disabled = true;
        actionBtn.className = "px-6 py-2.5 rounded-xl font-semibold text-sm bg-slate-200 text-slate-400 cursor-not-allowed transition";
        return;
    }

    container.classList.remove('hidden');
    clearBtn.classList.remove('hidden');
    actionBtn.disabled = false;
    actionBtn.className = "px-6 py-2.5 rounded-xl font-semibold text-sm bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-md cursor-pointer";

    selectedFiles.forEach((file, index) => {
        const item = document.createElement('div');
        item.className = "flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm";
        item.innerHTML = `
            <div class="flex items-center space-x-3 overflow-hidden">
                <i class="fa-solid fa-file text-indigo-500"></i>
                <span class="truncate font-medium text-slate-700">${file.name}</span>
                <span class="text-xs text-slate-400">(${formatBytes(file.size)})</span>
            </div>
            <button type="button" onclick="removeFile(${index})" class="text-slate-400 hover:text-red-600 transition px-2">
                <i class="fa-solid fa-trash"></i>
            </button>
        `;
        list.appendChild(item);
    });
}

function removeFile(index) {
    selectedFiles.splice(index, 1);
    updateFileList();
}

function resetWorkspace() {
    selectedFiles = [];
    const input = document.getElementById('file-input');
    if (input) input.value = '';
    const progress = document.getElementById('progress-container');
    if (progress) progress.classList.add('hidden');
    updateFileList();
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function updateProgress(percent, text) {
    const progressBox = document.getElementById('progress-container');
    document.getElementById('progress-bar').style.width = percent + '%';
    document.getElementById('progress-percent').textContent = percent + '%';
    if (text) document.getElementById('progress-text').textContent = text;
    progressBox.classList.remove('hidden');
}

async function processFiles() {
    if (!selectedFiles.length) return;
    updateProgress(20, 'Processando...');

    try {
        switch (currentTool) {
            case 'merge-pdf': await processMergePDF(); break;
            case 'split-pdf': await processSplitPDF(); break;
            case 'img-to-pdf': await processImgToPDF(); break;
            case 'pdf-to-img': await processPDFToImg(); break;
            case 'convert-img': await processConvertImg(); break;
            case 'resize-img': await processResizeImg(); break;
            case 'excel-to-pdf': await processExcelToPDF(); break;
            case 'pdf-to-excel': await processPDFToExcel(); break;
            case 'pdf-to-txt': await processPDFToTXT(); break;
            case 'txt-to-pdf': await processTXTToPDF(); break;
            case 'csv-to-json': await processCSVToJSON(); break;
            case 'json-to-csv': await processJSONToCSV(); break;
        }
        updateProgress(100, 'Concluído!');
        setTimeout(() => document.getElementById('progress-container').classList.add('hidden'), 1800);
    } catch (err) {
        alert('Erro: ' + err.message);
        document.getElementById('progress-container').classList.add('hidden');
    }
}

async function processMergePDF() {
    if (selectedFiles.length < 2) throw new Error('Selecione pelo menos 2 arquivos PDF.');
    const mergedPdf = await PDFLib.PDFDocument.create();
    for (let i = 0; i < selectedFiles.length; i++) {
        updateProgress(Math.round(((i + 1) / selectedFiles.length) * 80), `Unindo PDF ${i + 1}...`);
        const pdf = await PDFLib.PDFDocument.load(await selectedFiles[i].arrayBuffer());
        const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        pages.forEach(p => mergedPdf.addPage(p));
    }
    saveAs(new Blob([await mergedPdf.save()], { type: 'application/pdf' }), 'documento_unido.pdf');
}

async function processSplitPDF() {
    const file = selectedFiles[0];
    const pdfDoc = await PDFLib.PDFDocument.load(await file.arrayBuffer());
    const zip = new JSZip();
    for (let i = 0; i < pdfDoc.getPageCount(); i++) {
        updateProgress(Math.round(((i + 1) / pdfDoc.getPageCount()) * 80), `Extraindo página ${i + 1}...`);
        const newPdf = await PDFLib.PDFDocument.create();
        const [page] = await newPdf.copyPages(pdfDoc, [i]);
        newPdf.addPage(page);
        zip.file(`pagina_${i + 1}.pdf`, await newPdf.save());
    }
    saveAs(await zip.generateAsync({ type: 'blob' }), `${baseName(file.name)}_paginas.zip`);
}

async function processImgToPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    for (let i = 0; i < selectedFiles.length; i++) {
        updateProgress(Math.round(((i + 1) / selectedFiles.length) * 80), `Adicionando imagem ${i + 1}...`);
        const dataUrl = await readAsDataURL(selectedFiles[i]);
        if (i > 0) doc.addPage();
        const props = doc.getImageProperties(dataUrl);
        const w = doc.internal.pageSize.getWidth();
        const h = (props.height * w) / props.width;
        doc.addImage(dataUrl, 'JPEG', 0, 0, w, h);
    }
    doc.save('imagens_convertidas.pdf');
}

async function processPDFToImg() {
    const file = selectedFiles[0];
    const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    const zip = new JSZip();
    for (let i = 1; i <= pdf.numPages; i++) {
        updateProgress(Math.round((i / pdf.numPages) * 80), `Renderizando página ${i}...`);
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
        zip.file(`pagina_${i}.png`, blob);
    }
    saveAs(await zip.generateAsync({ type: 'blob' }), `${baseName(file.name)}_imagens.zip`);
}

async function processConvertImg() {
    const format = document.getElementById('target-format').value;
    const ext = format.split('/')[1];
    if (selectedFiles.length === 1) {
        const blob = await transformImage(selectedFiles[0], format, 1, 0.92);
        saveAs(blob, `${baseName(selectedFiles[0].name)}.${ext}`);
    } else {
        const zip = new JSZip();
        for (let i = 0; i < selectedFiles.length; i++) {
            const blob = await transformImage(selectedFiles[i], format, 1, 0.92);
            zip.file(`${baseName(selectedFiles[i].name)}.${ext}`, blob);
        }
        saveAs(await zip.generateAsync({ type: 'blob' }), 'imagens_convertidas.zip');
    }
}

async function processResizeImg() {
    const scale = Math.max(0.1, Math.min(2, (Number(document.getElementById('resize-scale').value) || 70) / 100));
    const quality = Math.max(0.1, Math.min(1, Number(document.getElementById('resize-quality').value) || 0.8));
    if (selectedFiles.length === 1) {
        const blob = await transformImage(selectedFiles[0], 'image/jpeg', scale, quality);
        saveAs(blob, `${baseName(selectedFiles[0].name)}_ajustada.jpg`);
    } else {
        const zip = new JSZip();
        for (let i = 0; i < selectedFiles.length; i++) {
            const blob = await transformImage(selectedFiles[i], 'image/jpeg', scale, quality);
            zip.file(`${baseName(selectedFiles[i].name)}_ajustada.jpg`, blob);
        }
        saveAs(await zip.generateAsync({ type: 'blob' }), 'imagens_ajustadas.zip');
    }
}

function transformImage(file, format, scale, quality) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d');
            if (format === 'image/jpeg') {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            canvas.toBlob(b => b ? resolve(b) : reject(new Error('Falha ao processar imagem.')), format, quality);
        };
        img.onerror = () => reject(new Error('Imagem inválida.'));
        img.src = URL.createObjectURL(file);
    });
}

async function processExcelToPDF() {
    const file = selectedFiles[0];
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });
    if (!rows.length) throw new Error('Planilha vazia.');
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.autoTable({ head: [rows[0]], body: rows.slice(1), styles: { fontSize: 8 }, theme: 'grid' });
    doc.save(`${baseName(file.name)}.pdf`);
}

// NOVO: PDF para Excel (.xlsx), LibreOffice (.ods) e CSV (.csv)
async function processPDFToExcel() {
    const file = selectedFiles[0];
    const format = document.getElementById('spreadsheet-format').value; // 'xlsx', 'ods' ou 'csv'
    const sheetMode = document.getElementById('sheet-mode').value; // 'single' ou 'per-page'

    const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    const wb = XLSX.utils.book_new();
    let allRows = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        updateProgress(Math.round((pageNum / pdf.numPages) * 85), `Extraindo tabela da página ${pageNum}...`);
        const page = await pdf.getPage(pageNum);
        const content = await page.getTextContent();

        // Agrupa blocos de texto pela coordenada Y (tolerância de 4px para mesma linha)
        const rowsMap = [];
        const yTolerance = 4;

        content.items.forEach(item => {
            const text = item.str.trim();
            if (!text) return;
            const x = item.transform[4];
            const y = item.transform[5];

            let row = rowsMap.find(r => Math.abs(r.y - y) <= yTolerance);
            if (!row) {
                row = { y, items: [] };
                rowsMap.push(row);
            }
            row.items.push({ x, text });
        });

        // Ordena de cima para baixo (Y maior vem primeiro no PDF)
        rowsMap.sort((a, b) => b.y - a.y);

        // Ordena colunas da esquerda para a direita (X menor vem primeiro)
        const pageRows = rowsMap.map(row => {
            row.items.sort((a, b) => a.x - b.x);
            return row.items.map(cell => {
                // Converte números formatados para número real na planilha quando possível
                const num = Number(cell.text.replace(/\./g, '').replace(',', '.'));
                return (!isNaN(num) && cell.text !== '' && /^[\d.,-]+$/.test(cell.text)) ? num : cell.text;
            });
        });

        if (sheetMode === 'per-page' && format !== 'csv') {
            const ws = XLSX.utils.aoa_to_sheet(pageRows.length ? pageRows : [['(Página sem texto selecionável)']]);
            XLSX.utils.book_append_sheet(wb, ws, `Pagina_${pageNum}`);
        } else {
            if (pageNum > 1 && pageRows.length) allRows.push([]);
            allRows.push(...pageRows);
        }
    }

    if (sheetMode === 'single' || format === 'csv') {
        const ws = XLSX.utils.aoa_to_sheet(allRows.length ? allRows : [['(Nenhum texto selecionável encontrado no PDF)']]);
        XLSX.utils.book_append_sheet(wb, ws, 'Dados_PDF');
    }

    const outName = `${baseName(file.name)}.${format}`;
    if (format === 'csv') {
        const csvOutput = XLSX.utils.sheet_to_csv(wb.Sheets['Dados_PDF'], { FS: ';' });
        saveAs(new Blob(['\uFEFF' + csvOutput], { type: 'text/csv;charset=utf-8;' }), outName);
    } else {
        const wbOut = XLSX.write(wb, { bookType: format, type: 'array' });
        const mime = format === 'ods'
            ? 'application/vnd.oasis.opendocument.spreadsheet'
            : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        saveAs(new Blob([wbOut], { type: mime }), outName);
    }
}

async function processPDFToTXT() {
    const file = selectedFiles[0];
    const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
        updateProgress(Math.round((i / pdf.numPages) * 80), `Extraindo texto da página ${i}...`);
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        fullText += `--- Página ${i} ---\n` + content.items.map(item => item.str).join(' ') + '\n\n';
    }
    saveAs(new Blob([fullText], { type: 'text/plain;charset=utf-8' }), `${baseName(file.name)}.txt`);
}

async function processTXTToPDF() {
    const file = selectedFiles[0];
    const text = await file.text();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const lines = doc.splitTextToSize(text, 180);
    doc.text(lines, 15, 20);
    doc.save(`${baseName(file.name)}.pdf`);
}

async function processCSVToJSON() {
    const file = selectedFiles[0];
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    const json = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
    saveAs(new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' }), `${baseName(file.name)}.json`);
}

async function processJSONToCSV() {
    const file = selectedFiles[0];
    const parsed = JSON.parse(await file.text());
    const arrayData = Array.isArray(parsed) ? parsed : [parsed];
    const ws = XLSX.utils.json_to_sheet(arrayData);
    const csv = XLSX.utils.sheet_to_csv(ws);
    saveAs(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${baseName(file.name)}.csv`);
}

function baseName(name) {
    return name.replace(/\.[^/.]+$/, '');
}

function readAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}