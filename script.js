// Inicialização segura do Worker do PDF.js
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
        desc: 'Extrai todas as páginas do PDF em arquivos separados (baixados em ZIP).',
        accept: '.pdf',
        multiple: false,
        optionsHTML: ''
    },
    'img-to-pdf': {
        title: 'Imagem para PDF',
        desc: 'Transforme uma ou várias imagens (JPG, PNG, WEBP) em um único PDF.',
        accept: 'image/png, image/jpeg, image/webp',
        multiple: true,
        optionsHTML: ''
    },
    'pdf-to-img': {
        title: 'PDF para Imagens',
        desc: 'Converte cada página do seu PDF em imagens PNG de alta qualidade.',
        accept: '.pdf',
        multiple: false,
        optionsHTML: ''
    },
    'convert-img': {
        title: 'Conversor de Imagens',
        desc: 'Converta suas imagens para outro formato rapidamente.',
        accept: 'image/*',
        multiple: true,
        optionsHTML: `
            <div class="flex items-center space-x-4">
                <label for="target-format" class="text-sm font-semibold text-slate-700">Converter para o formato:</label>
                <select id="target-format" class="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="image/png">PNG</option>
                    <option value="image/jpeg">JPG</option>
                    <option value="image/webp">WEBP</option>
                    <option value="image/bmp">BMP</option>
                </select>
            </div>
        `
    },
    'excel-to-pdf': {
        title: 'Excel / CSV para PDF',
        desc: 'Converta planilhas (.xlsx, .xls, .csv) em um arquivo PDF formatado.',
        accept: '.xlsx, .xls, .csv',
        multiple: false,
        optionsHTML: ''
    }
};

// Alternar entre a tela inicial e a ferramenta escolhida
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

// Eventos de Arrastar e Soltar (Drag & Drop)
document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');

    dropZone.addEventListener('click', () => fileInput.click());

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-active');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drag-active');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-active');
        if (e.dataTransfer.files.length > 0) {
            handleFiles(e.dataTransfer.files);
        }
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFiles(e.target.files);
        }
    });
});

function handleFiles(files) {
    if (!currentTool) return;
    const config = TOOLS_CONFIG[currentTool];
    
    if (!config.multiple) {
        selectedFiles = [files[0]];
    } else {
        selectedFiles = [...selectedFiles, ...Array.from(files)];
    }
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
    const progressBar = document.getElementById('progress-bar');
    const progressPercent = document.getElementById('progress-percent');
    const progressText = document.getElementById('progress-text');

    progressBox.classList.remove('hidden');
    progressBar.style.width = percent + '%';
    progressPercent.textContent = percent + '%';
    if (text) progressText.textContent = text;
}

// Função Central de Processamento
async function processFiles() {
    if (selectedFiles.length === 0) return;

    updateProgress(20, 'Iniciando conversão...');

    try {
        switch (currentTool) {
            case 'merge-pdf':
                await processMergePDF();
                break;
            case 'split-pdf':
                await processSplitPDF();
                break;
            case 'img-to-pdf':
                await processImgToPDF();
                break;
            case 'pdf-to-img':
                await processPDFToImg();
                break;
            case 'convert-img':
                await processConvertImg();
                break;
            case 'excel-to-pdf':
                await processExcelToPDF();
                break;
        }

        updateProgress(100, 'Concluído!');
        setTimeout(() => {
            document.getElementById('progress-container').classList.add('hidden');
        }, 2000);

    } catch (error) {
        console.error(error);
        alert('Erro ao processar o arquivo: ' + error.message);
        document.getElementById('progress-container').classList.add('hidden');
    }
}

// 1. Juntar PDFs
async function processMergePDF() {
    if (selectedFiles.length < 2) {
        throw new Error('Selecione pelo menos 2 arquivos PDF para juntar.');
    }
    const mergedPdf = await PDFLib.PDFDocument.create();
    
    for (let i = 0; i < selectedFiles.length; i++) {
        updateProgress(Math.round(((i + 1) / selectedFiles.length) * 80), `Processando arquivo ${i + 1}...`);
        const arrayBuffer = await selectedFiles[i].arrayBuffer();
        const pdf = await PDFLib.PDFDocument.load(arrayBuffer);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach(page => mergedPdf.addPage(page));
    }
    
    const pdfBytes = await mergedPdf.save();
    saveAs(new Blob([pdfBytes], { type: 'application/pdf' }), 'documento_unido.pdf');
}

// 2. Dividir PDF
async function processSplitPDF() {
    const file = selectedFiles[0];
    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
    const totalPages = pdfDoc.getPageCount();
    const zip = new JSZip();

    for (let i = 0; i < totalPages; i++) {
        updateProgress(Math.round(((i + 1) / totalPages) * 80), `Extraindo página ${i + 1}...`);
        const newPdf = await PDFLib.PDFDocument.create();
        const [page] = await newPdf.copyPages(pdfDoc, [i]);
        newPdf.addPage(page);
        const bytes = await newPdf.save();
        zip.file(`pagina_${i + 1}.pdf`, bytes);
    }

    const zipContent = await zip.generateAsync({ type: 'blob' });
    saveAs(zipContent, `${file.name.replace(/\.pdf$/i, '')}_dividido.zip`);
}

// 3. Imagem para PDF
async function processImgToPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    for (let i = 0; i < selectedFiles.length; i++) {
        updateProgress(Math.round(((i + 1) / selectedFiles.length) * 80), `Adicionando imagem ${i + 1}...`);
        const file = selectedFiles[i];
        const dataUrl = await readFileAsDataURL(file);
        
        if (i > 0) doc.addPage();
        
        const imgProps = doc.getImageProperties(dataUrl);
        const pdfWidth = doc.internal.pageSize.getWidth();
        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

        doc.addImage(dataUrl, 'JPEG', 0, 0, pdfWidth, pdfHeight);
    }

    doc.save('imagens_convertidas.pdf');
}

// 4. PDF para Imagens
async function processPDFToImg() {
    const file = selectedFiles[0];
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const zip = new JSZip();

    for (let i = 1; i <= pdf.numPages; i++) {
        updateProgress(Math.round((i / pdf.numPages) * 80), `Renderizando página ${i}...`);
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({ canvasContext: ctx, viewport: viewport }).promise;
        
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        zip.file(`pagina_${i}.png`, blob);
    }

    const zipContent = await zip.generateAsync({ type: 'blob' });
    saveAs(zipContent, `${file.name.replace(/\.pdf$/i, '')}_imagens.zip`);
}

// 5. Converter Imagens
async function processConvertImg() {
    const format = document.getElementById('target-format').value;
    const ext = format.split('/')[1];

    if (selectedFiles.length === 1) {
        updateProgress(60, 'Convertendo imagem...');
        const blob = await convertImageFile(selectedFiles[0], format);
        const baseName = selectedFiles[0].name.replace(/\.[^/.]+$/, "");
        saveAs(blob, `${baseName}.${ext}`);
    } else {
        const zip = new JSZip();
        for (let i = 0; i < selectedFiles.length; i++) {
            updateProgress(Math.round(((i + 1) / selectedFiles.length) * 80), `Convertendo imagem ${i + 1}...`);
            const blob = await convertImageFile(selectedFiles[i], format);
            const baseName = selectedFiles[i].name.replace(/\.[^/.]+$/, "");
            zip.file(`${baseName}.${ext}`, blob);
        }
        const zipContent = await zip.generateAsync({ type: 'blob' });
        saveAs(zipContent, 'imagens_convertidas.zip');
    }
}

function convertImageFile(file, targetFormat) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            
            // Fundo branco caso converta PNG transparente para JPG
            if (targetFormat === 'image/jpeg') {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            
            ctx.drawImage(img, 0, 0);
            canvas.toBlob((blob) => {
                if (blob) resolve(blob);
                else reject(new Error('Falha ao converter imagem.'));
            }, targetFormat, 0.92);
        };
        img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
        img.src = URL.createObjectURL(file);
    });
}

// 6. Excel / CSV para PDF
async function processExcelToPDF() {
    const file = selectedFiles[0];
    updateProgress(50, 'Lendo planilha...');
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data, { type: 'array' });

    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

    if (jsonData.length === 0) {
        throw new Error('A planilha está vazia.');
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape' });

    doc.autoTable({
        head: [jsonData[0]],
        body: jsonData.slice(1),
        styles: { fontSize: 8 },
        theme: 'grid'
    });

    const baseName = file.name.replace(/\.[^/.]+$/, "");
    doc.save(`${baseName}.pdf`);
}

function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}