<!DOCTYPE html>
<html lang="pt-BR" class="h-full bg-slate-50">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>OmniConvert - Conversor Bidirecional no Navegador</title>

    <!-- Tailwind CSS -->
    <script src="https://cdn.tailwindcss.com"></script>

    <!-- Fontes e Ícones -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">

    <!-- CSS Separado -->
    <link rel="stylesheet" href="styles.css">

    <!-- Bibliotecas Client-Side -->
    <script src="https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.28/jspdf.plugin.autotable.min.js"></script>
    <script src="https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/FileSaver.js/2.0.5/FileSaver.min.js"></script>
</head>
<body class="h-full font-['Inter'] flex flex-col text-slate-800 antialiased">

    <!-- Cabeçalho -->
    <header class="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div class="flex items-center space-x-3 cursor-pointer" onclick="switchTool(null)">
                <div class="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md">
                    <i class="fa-solid fa-arrows-rotate text-lg"></i>
                </div>
                <span class="text-xl font-bold text-slate-900">OmniConvert</span>
            </div>

            <nav class="hidden xl:flex items-center space-x-4 text-xs font-semibold text-slate-600">
                <button type="button" onclick="switchTool('merge-pdf')" class="hover:text-indigo-600 transition">Juntar PDF</button>
                <button type="button" onclick="switchTool('split-pdf')" class="hover:text-indigo-600 transition">Dividir PDF</button>
                <button type="button" onclick="switchTool('img-to-pdf')" class="hover:text-indigo-600 transition">Img → PDF</button>
                <button type="button" onclick="switchTool('pdf-to-img')" class="hover:text-indigo-600 transition">PDF → Img</button>
                <button type="button" onclick="switchTool('convert-img')" class="hover:text-indigo-600 transition">Conv. Img</button>
                <button type="button" onclick="switchTool('resize-img')" class="hover:text-indigo-600 transition">Redim. Img</button>
                <button type="button" onclick="switchTool('excel-to-pdf')" class="hover:text-indigo-600 transition">Excel → PDF</button>
                <button type="button" onclick="switchTool('pdf-to-txt')" class="hover:text-indigo-600 transition">PDF → TXT</button>
            </nav>

            <button type="button" onclick="switchTool(null)" class="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition">
                Início
            </button>
        </div>
    </header>

    <!-- Banner de Anúncio -->
    <div class="max-w-7xl mx-auto px-4 mt-4 w-full">
        <div class="w-full h-16 bg-slate-100 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-slate-400 text-xs">
            <span>Espaço para Anúncio (Google AdSense)</span>
        </div>
    </div>

    <!-- Conteúdo Principal -->
    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">

        <!-- DASHBOARD -->
        <div id="view-dashboard" class="space-y-10">
            <div class="text-center max-w-2xl mx-auto space-y-3">
                <h1 class="text-3xl sm:text-4xl font-extrabold text-slate-900">Conversões Diretas e Invertidas na Web</h1>
                <p class="text-slate-600 text-sm sm:text-base">Sem servidor pago e sem instalar nada. Tudo roda direto no navegador via GitHub Pages.</p>
            </div>

            <!-- Pares Diretos e Invertidos -->
            <div class="space-y-4">
                <h2 class="text-lg font-bold text-slate-900">PDF e Imagens (Ida e Volta)</h2>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    <div onclick="switchTool('merge-pdf')" class="tool-card bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 transition cursor-pointer">
                        <span class="badge bg-red-50 text-red-600">PDF</span>
                        <h3 class="text-base font-bold text-slate-900 mt-3">Juntar PDFs</h3>
                        <p class="text-slate-500 text-xs mt-1">Une vários PDFs em um só arquivo.</p>
                    </div>

                    <div onclick="switchTool('split-pdf')" class="tool-card bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 transition cursor-pointer">
                        <span class="badge bg-rose-50 text-rose-600">Inverso de Juntar</span>
                        <h3 class="text-base font-bold text-slate-900 mt-3">Dividir PDF</h3>
                        <p class="text-slate-500 text-xs mt-1">Separa todas as páginas em PDFs avulsos (.zip).</p>
                    </div>

                    <div onclick="switchTool('img-to-pdf')" class="tool-card bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 transition cursor-pointer">
                        <span class="badge bg-amber-50 text-amber-600">Img → PDF</span>
                        <h3 class="text-base font-bold text-slate-900 mt-3">Imagem para PDF</h3>
                        <p class="text-slate-500 text-xs mt-1">Converte JPG, PNG e WEBP em documento PDF.</p>
                    </div>

                    <div onclick="switchTool('pdf-to-img')" class="tool-card bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 transition cursor-pointer">
                        <span class="badge bg-emerald-50 text-emerald-600">PDF → Img</span>
                        <h3 class="text-base font-bold text-slate-900 mt-3">PDF para Imagens</h3>
                        <p class="text-slate-500 text-xs mt-1">Converte cada página do PDF em imagem PNG.</p>
                    </div>
                </div>
            </div>

            <!-- Imagens, Planilhas e Textos (Ida e Volta) -->
            <div class="space-y-4">
                <h2 class="text-lg font-bold text-slate-900">Formatos de Imagem, Planilhas e Texto</h2>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    <div onclick="switchTool('convert-img')" class="tool-card bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 transition cursor-pointer">
                        <span class="badge bg-blue-50 text-blue-600">Imagem</span>
                        <h3 class="text-base font-bold text-slate-900 mt-3">Converter Formato Imagem</h3>
                        <p class="text-slate-500 text-xs mt-1">Altera entre PNG, JPG, WEBP e BMP.</p>
                    </div>

                    <div onclick="switchTool('resize-img')" class="tool-card bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 transition cursor-pointer">
                        <span class="badge bg-cyan-50 text-cyan-600">Ajuste Imagem</span>
                        <h3 class="text-base font-bold text-slate-900 mt-3">Redimensionar / Comprimir</h3>
                        <p class="text-slate-500 text-xs mt-1">Ajusta largura/escala e qualidade de saída.</p>
                    </div>

                    <div onclick="switchTool('excel-to-pdf')" class="tool-card bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 transition cursor-pointer">
                        <span class="badge bg-teal-50 text-teal-600">Planilha → PDF</span>
                        <h3 class="text-base font-bold text-slate-900 mt-3">Excel / CSV para PDF</h3>
                        <p class="text-slate-500 text-xs mt-1">Gera tabela em PDF a partir de planilhas.</p>
                    </div>

                    <div onclick="switchTool('pdf-to-txt')" class="tool-card bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 transition cursor-pointer">
                        <span class="badge bg-purple-50 text-purple-600">PDF → Texto</span>
                        <h3 class="text-base font-bold text-slate-900 mt-3">PDF para TXT</h3>
                        <p class="text-slate-500 text-xs mt-1">Extrai o texto de PDFs para arquivo .txt.</p>
                    </div>

                    <div onclick="switchTool('txt-to-pdf')" class="tool-card bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 transition cursor-pointer">
                        <span class="badge bg-indigo-50 text-indigo-600">Texto → PDF</span>
                        <h3 class="text-base font-bold text-slate-900 mt-3">TXT / Markdown para PDF</h3>
                        <p class="text-slate-500 text-xs mt-1">Transforma arquivos de texto em PDF.</p>
                    </div>

                    <div onclick="switchTool('csv-to-json')" class="tool-card bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 transition cursor-pointer">
                        <span class="badge bg-lime-50 text-lime-700">Planilha → JSON</span>
                        <h3 class="text-base font-bold text-slate-900 mt-3">Excel / CSV para JSON</h3>
                        <p class="text-slate-500 text-xs mt-1">Converte linhas da planilha em estrutura JSON.</p>
                    </div>

                    <div onclick="switchTool('json-to-csv')" class="tool-card bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 transition cursor-pointer">
                        <span class="badge bg-orange-50 text-orange-700">JSON → CSV</span>
                        <h3 class="text-base font-bold text-slate-900 mt-3">JSON para CSV</h3>
                        <p class="text-slate-500 text-xs mt-1">Converte array/objeto JSON em planilha CSV.</p>
                    </div>
                </div>
            </div>
        </div>

        <!-- WORKSPACE -->
        <div id="view-workspace" class="hidden space-y-6 max-w-4xl mx-auto">
            <button type="button" onclick="switchTool(null)" class="inline-flex items-center space-x-2 text-sm font-medium text-slate-500 hover:text-indigo-600 transition">
                <i class="fa-solid fa-arrow-left"></i>
                <span>Voltar para todas as ferramentas</span>
            </button>

            <div class="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
                <div>
                    <h2 id="tool-title" class="text-2xl font-bold text-slate-900">Ferramenta</h2>
                    <p id="tool-desc" class="text-slate-500 text-sm">Descrição</p>
                </div>

                <!-- Dropzone -->
                <div id="drop-zone" class="dropzone border-2 border-dashed border-slate-300 rounded-xl p-10 text-center space-y-4 hover:border-indigo-500 transition cursor-pointer bg-slate-50">
                    <input type="file" id="file-input" class="hidden">
                    <div class="w-16 h-16 rounded-full bg-indigo-100 text-indigo-600 mx-auto flex items-center justify-center text-2xl">
                        <i class="fa-solid fa-cloud-arrow-up"></i>
                    </div>
                    <div>
                        <p class="font-semibold text-slate-800">Clique para selecionar ou arraste os arquivos aqui</p>
                        <p id="accepted-formats" class="text-xs text-slate-400 mt-1">Formatos aceitos</p>
                    </div>
                </div>

                <!-- Opções Dinâmicas -->
                <div id="tool-options" class="hidden bg-slate-50 p-4 rounded-xl border border-slate-200"></div>

                <!-- Lista de Arquivos -->
                <div id="file-list-container" class="hidden space-y-3">
                    <h4 class="text-sm font-semibold text-slate-700">Arquivos selecionados:</h4>
                    <div id="file-list" class="space-y-2 max-h-60 overflow-y-auto pr-2"></div>
                </div>

                <!-- Barra de Progresso -->
                <div id="progress-container" class="hidden space-y-2">
                    <div class="flex justify-between text-xs font-semibold text-slate-600">
                        <span id="progress-text">Processando...</span>
                        <span id="progress-percent">0%</span>
                    </div>
                    <div class="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                        <div id="progress-bar" class="bg-indigo-600 h-2 rounded-full w-0 transition-all duration-300"></div>
                    </div>
                </div>

                <!-- Botões -->
                <div class="flex flex-wrap gap-4 justify-end pt-4 border-t border-slate-100">
                    <button type="button" id="clear-btn" onclick="resetWorkspace()" class="hidden px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition">
                        Limpar Tudo
                    </button>
                    <button type="button" id="action-btn" onclick="processFiles()" disabled class="px-6 py-2.5 rounded-xl font-semibold text-sm bg-slate-200 text-slate-400 cursor-not-allowed transition">
                        Converter Agora
                    </button>
                </div>
            </div>
        </div>

    </main>

    <!-- Rodapé -->
    <footer class="bg-white border-t border-slate-200 mt-12 py-6 text-center text-xs text-slate-500">
        <p>&copy; 2026 OmniConvert. Processamento 100% no navegador via GitHub Pages.</p>
    </footer>

    <!-- JS Separado -->
    <script src="script.js"></script>
</body>
</html>