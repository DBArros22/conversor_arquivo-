import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, collection, addDoc, query, where, getDocs, orderBy } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";

// ==========================================
// 0. GERENCIADOR DE TEMA (CLARO / ESCURO)
// ==========================================
function initTheme() {
    const savedTheme = localStorage.getItem('tinydesk_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

window.toggleTheme = function() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('tinydesk_theme', next);
    updateThemeIcon(next);
};

function updateThemeIcon(theme) {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    btn.innerHTML = theme === 'dark' 
        ? '<i class="fa-solid fa-sun"></i>' 
        : '<i class="fa-solid fa-moon"></i>';
}

initTheme();

// ==========================================
// 1. CONFIGURAÇÃO DO FIREBASE
// ==========================================
const firebaseConfig = {
    apiKey: "SUA_API_KEY",
    authDomain: "SEU_PROJETO.firebaseapp.com",
    projectId: "SEU_PROJETO",
    storageBucket: "SEU_PROJETO.appspot.com",
    messagingSenderId: "SEU_SENDER_ID",
    appId: "SEU_APP_ID"
};

let auth, db, storage;
try {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);
} catch (e) {
    console.warn("Firebase aguardando credenciais reais no app.js");
}

pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

// ==========================================
// 2. ESTADO GLOBAL DA SPA
// ==========================================
let currentTool = 'home';
let selectedFiles = [];
let currentUser = null;
let generatedBlob = null;
let generatedFileName = '';

const toolsConfig = {
    'merge': {
        title: 'Juntar arquivos PDF',
        desc: 'Selecione vários arquivos PDF para unificá-los em um único documento.',
        accept: '.pdf',
        multiple: true
    },
    'split': {
        title: 'Dividir arquivo PDF',
        desc: 'Extraia páginas específicas do seu documento PDF.',
        accept: '.pdf',
        multiple: false
    },
    'img-to-pdf': {
        title: 'Converter JPG/PNG para PDF',
        desc: 'Transforme suas imagens em um arquivo PDF organizado.',
        accept: 'image/jpeg, image/png',
        multiple: true
    },
    'pdf-to-img': {
        title: 'Converter PDF para JPG',
        desc: 'Converta cada página do seu PDF em imagens JPG compactadas em ZIP.',
        accept: '.pdf',
        multiple: false
    },
    'compress': {
        title: 'Comprimir PDF',
        desc: 'Reduza o tamanho do arquivo otimizando a estrutura interna do PDF.',
        accept: '.pdf',
        multiple: false
    },
    'rotate': {
        title: 'Rodar PDF',
        desc: 'Gire todas as páginas do documento PDF.',
        accept: '.pdf',
        multiple: false
    }
};

// ==========================================
// 3. NAVEGAÇÃO SPA
// ==========================================
window.navigate = function(route) {
    currentTool = route;
    document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));

    if (route === 'home') {
        document.getElementById('view-home').classList.remove('hidden');
    } else if (route === 'history') {
        document.getElementById('view-history').classList.remove('hidden');
        loadUserHistory();
    } else {
        setupWorkspace(route);
        document.getElementById('view-workspace').classList.remove('hidden');
    }
};

function setupWorkspace(toolKey) {
    const config = toolsConfig[toolKey];
    document.getElementById('tool-title').innerText = config.title;
    document.getElementById('tool-desc').innerText = config.desc;

    const fileInput = document.getElementById('file-input');
    fileInput.accept = config.accept;
    fileInput.multiple = config.multiple;

    resetWorkspace();
}

window.resetWorkspace = function() {
    selectedFiles = [];
    generatedBlob = null;
    document.getElementById('file-input').value = '';
    document.getElementById('drop-zone').classList.remove('hidden');
    document.getElementById('file-stage').classList.add('hidden');
    document.getElementById('result-stage').classList.add('hidden');
    renderToolOptions();
};

// ==========================================
// 4. UPLOAD E DRAG & DROP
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
        const iconClass = isImage ? 'fa-file-image' : 'fa-file-pdf';

        const div = document.createElement('div');
        div.className = 'file-item';
        div.innerHTML = `
            <button class="remove-file" onclick="removeFile(${index})">&times;</button>
            <i class="fa-solid ${iconClass}"></i>
            <div class="file-name">${file.name}</div>
        `;
        list.appendChild(div);
    });
}

window.removeFile = function(index) {
    selectedFiles.splice(index, 1);
    if (selectedFiles.length === 0) {
        resetWorkspace();
    } else {
        renderFileList();
    }
};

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
    } else {
        optionsDiv.classList.add('hidden');
    }
}

// ==========================================
// 5. MOTOR DE CONVERSÃO (CLIENT-SIDE)
// ==========================================
window.processFiles = async function() {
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
            generatedFileName = 'tinydesk_docflow_unido.pdf';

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
            generatedFileName = 'tinydesk_docflow_dividido.pdf';

        } else if (currentTool === 'img-to-pdf') {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();

            for (let i = 0; i < selectedFiles.length; i++) {
                const imgData = await readFileAsDataURL(selectedFiles[i]);
                if (i > 0) doc.addPage();
                const imgProps = doc.getImageProperties(imgData);
                const pdfWidth = doc.internal.pageSize.getWidth();
                const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
                doc.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
            }
            generatedBlob = doc.output('blob');
            generatedFileName = 'tinydesk_docflow_imagens.pdf';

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
            generatedFileName = 'tinydesk_docflow_paginas.zip';

        } else if (currentTool === 'compress') {
            const bytes = await selectedFiles[0].arrayBuffer();
            const pdfDoc = await PDFDocument.load(bytes);
            pdfDoc.setTitle('');
            pdfDoc.setAuthor('Tiny Desk Solutions');
            const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
            generatedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
            generatedFileName = 'tinydesk_docflow_comprimido.pdf';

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
            generatedFileName = 'tinydesk_docflow_rotacionado.pdf';
        }

        if (currentUser && storage && db) {
            showLoader(true, 'Sincronizando com sua conta na nuvem...');
            await saveToCloud(generatedBlob, generatedFileName);
        }

        document.getElementById('file-stage').classList.add('hidden');
        document.getElementById('result-stage').classList.remove('hidden');

    } catch (error) {
        alert('Erro ao processar arquivo: ' + error.message);
        console.error(error);
    } finally {
        showLoader(false);
    }
};

document.getElementById('btn-download').addEventListener('click', () => {
    if (!generatedBlob) return;
    const url = URL.createObjectURL(generatedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = generatedFileName;
    a.click();
    URL.revokeObjectURL(url);
});

// ==========================================
// 6. INTEGRAÇÃO FIREBASE (AUTH & CLOUD)
// ==========================================
window.loginWithGoogle = async function() {
    if (!auth) return alert('Configure as chaves do Firebase no arquivo app.js');
    const provider = new GoogleAuthProvider();
    try {
        await signInWithPopup(auth, provider);
    } catch (error) {
        console.error('Erro no login:', error);
    }
};

window.logout = async function() {
    if (auth) await signOut(auth);
};

if (auth) {
    onAuthStateChanged(auth, (user) => {
        currentUser = user;
        const btnLogin = document.getElementById('btn-login');
        const profile = document.getElementById('user-profile');
        const navHistory = document.getElementById('nav-history');

        if (user) {
            btnLogin.classList.add('hidden');
            profile.classList.remove('hidden');
            navHistory.classList.remove('hidden');
            document.getElementById('user-avatar').src = user.photoURL;
            document.getElementById('user-name').innerText = user.displayName.split(' ')[0];
        } else {
            btnLogin.classList.remove('hidden');
            profile.classList.add('hidden');
            navHistory.classList.add('hidden');
        }
    });
}

async function saveToCloud(blob, fileName) {
    try {
        const storageRef = ref(storage, `users/${currentUser.uid}/${Date.now()}_${fileName}`);
        const snapshot = await uploadBytes(storageRef, blob);
        const downloadURL = await getDownloadURL(snapshot.ref);

        await addDoc(collection(db, 'conversions'), {
            uid: currentUser.uid,
            fileName: fileName,
            tool: currentTool,
            downloadURL: downloadURL,
            createdAt: new Date().toISOString()
        });
    } catch (e) {
        console.error("Erro ao salvar na nuvem:", e);
    }
}

async function loadUserHistory() {
    const list = document.getElementById('history-list');
    if (!currentUser || !db) {
        list.innerHTML = '<p>Faça login para visualizar seus arquivos salvos.</p>';
        return;
    }

    list.innerHTML = '<p>Buscando arquivos na nuvem...</p>';
    try {
        const q = query(
            collection(db, 'conversions'),
            where('uid', '==', currentUser.uid),
            orderBy('createdAt', 'desc')
        );
        const querySnapshot = await getDocs(q);
        list.innerHTML = '';

        if (querySnapshot.empty) {
            list.innerHTML = '<p>Nenhum arquivo convertido encontrado na nuvem.</p>';
            return;
        }

        querySnapshot.forEach((doc) => {
            const data = doc.data();
            const date = new Date(data.createdAt).toLocaleDateString('pt-BR');
            const card = document.createElement('div');
            card.className = 'history-card';
            card.innerHTML = `
                <div>
                    <strong>${data.fileName}</strong>
                    <div style="font-size: 0.85rem; color: var(--text-muted);">Ferramenta: ${data.tool} • ${date}</div>
                </div>
                <a href="${data.downloadURL}" target="_blank" class="btn-outline">
                    <i class="fa-solid fa-download"></i> Baixar
                </a>
            `;
            list.appendChild(card);
        });
    } catch (e) {
        list.innerHTML = '<p>Erro ao carregar histórico. Verifique os índices do Firestore.</p>';
    }
}

// ==========================================
// 7. FUNÇÕES AUXILIARES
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
}