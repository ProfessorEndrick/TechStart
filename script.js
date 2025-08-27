let tarefas = [];
let categorias = ['estudo', 'trabalho', 'saude', 'academia', 'outros'];
let filtroAtual = 'todas';
let tarefaEmEdicao = null;
let meuGraficoDiario;
let meuGraficoSemanal;
let pontos = 0;
let usuarioLogado = null;
let usuarios = [];

document.addEventListener('DOMContentLoaded', function() {
    console.log('Sistema de análise iniciado');
    carregarDadosUsuarios();
    verificarLogin();
    
    document.getElementById('login-btn').addEventListener('click', fazerLogin);
    document.getElementById('register-btn').addEventListener('click', fazerRegistro);
    document.getElementById('logout-btn').addEventListener('click', fazerLogout);
    
    document.getElementById('category').addEventListener('change', atualizarCamposCategoria);
    document.getElementById('adicionar-tarefa').addEventListener('click', adicionarOuSalvarTarefa);

    pedirPermissaoNotificacao();
});

function verificarLogin() {
    const usuarioSalvo = localStorage.getItem('usuario_logado');
    if (usuarioSalvo) {
        usuarioLogado = JSON.parse(usuarioSalvo);
        iniciarAplicacao();
    } else {
        mostrarTelaLogin();
    }
}

function mostrarTelaLogin() {
    document.getElementById('login-container').classList.remove('hidden');
    document.getElementById('main-app').classList.add('hidden');
}

function iniciarAplicacao() {
    document.getElementById('login-container').classList.add('hidden');
    document.getElementById('main-app').classList.remove('hidden');
    
    atualizarData();
    carregarDadosUsuarioEspecifico();
    
    const hoje = new Date();
    document.getElementById('date').value = hoje.toISOString().split('T')[0];
}

function fazerLogin() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    const usuarioEncontrado = usuarios.find(u => u.username === username && u.password === password);
    
    if (usuarioEncontrado) {
        usuarioLogado = usuarioEncontrado;
        localStorage.setItem('usuario_logado', JSON.stringify(usuarioLogado));
        alert(`Bem-vindo de volta, ${usuarioLogado.username}!`);
        iniciarAplicacao();
    } else {
        alert('Usuário ou senha inválidos.');
    }
}

function fazerRegistro() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    if (username.length < 3 || password.length < 3) {
        alert('Usuário e senha devem ter no mínimo 3 caracteres.');
        return;
    }
    
    const usuarioExistente = usuarios.find(u => u.username === username);
    if (usuarioExistente) {
        alert('Este usuário já existe. Por favor, escolha outro.');
        return;
    }
    
    const novoUsuario = { username, password };
    usuarios.push(novoUsuario);
    salvarDadosUsuarios();

    usuarioLogado = novoUsuario;
    localStorage.setItem('usuario_logado', JSON.stringify(usuarioLogado));

    alert('✅ Registro realizado com sucesso! Você será redirecionado para o app.');
    iniciarAplicacao();
}

function fazerLogout() {
    if (confirm('Tem certeza que deseja sair?')) {
        localStorage.removeItem('usuario_logado');
        usuarioLogado = null;
        tarefas = [];
        pontos = 0;
        mostrarTelaLogin();
    }
}

function carregarDadosUsuarios() {
    try {
        const dadosSalvos = localStorage.getItem('dados_usuarios');
        if (dadosSalvos) {
            usuarios = JSON.parse(dadosSalvos);
        }
    } catch (error) {
        console.error('Erro ao carregar dados de usuários:', error);
    }
}

function salvarDadosUsuarios() {
    try {
        localStorage.setItem('dados_usuarios', JSON.stringify(usuarios));
    } catch (error) {
        console.error('Erro ao salvar dados de usuários:', error);
    }
}

function carregarDadosUsuarioEspecifico() {
    try {
        const dadosSalvos = localStorage.getItem(`dados_${usuarioLogado.username}`);
        if (dadosSalvos) {
            const dados = JSON.parse(dadosSalvos);
            tarefas = dados.tarefas || [];
            pontos = dados.pontos || 0;
            categorias = dados.categorias || ['estudo', 'trabalho', 'saude', 'academia', 'outros'];
            console.log(`Dados carregados para ${usuarioLogado.username}:`, tarefas.length, 'tarefas e', pontos, 'pontos. Categorias:', categorias.length);
        } else {
            tarefas = [];
            pontos = 0;
            categorias = ['estudo', 'trabalho', 'saude', 'academia', 'outros'];
        }
    } catch (error) {
        console.error('Erro ao carregar dados do usuário:', error);
    } finally {
        popularCategorias();
        mostrarTarefas(tarefas);
        atualizarAnaliseGeral();
        atualizarGraficoDiario();
        atualizarGraficoSemanal();
        atualizarPontuacao();
    }
}

function salvarDados() {
    try {
        const dados = {
            tarefas,
            pontos,
            categorias
        };
        localStorage.setItem(`dados_${usuarioLogado.username}`, JSON.stringify(dados));
        return true;
    } catch (error) {
        console.error('Erro ao salvar dados:', error);
        return false;
    }
}

function popularCategorias() {
    const selectCategoria = document.getElementById('category');
    selectCategoria.innerHTML = '';
    const listaCategorias = document.getElementById('lista-categorias');
    listaCategorias.innerHTML = '';
    const filtroBotoes = document.getElementById('category-filter-buttons');
    filtroBotoes.innerHTML = '';

    categorias.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat.charAt(0).toUpperCase() + cat.slice(1);
        selectCategoria.appendChild(option);

        const li = document.createElement('li');
        li.className = 'flex justify-between items-center bg-gray-700 p-2 rounded';
        li.innerHTML = `
            <span class="text-sm">${cat.charAt(0).toUpperCase() + cat.slice(1)}</span>
            <button onclick="removerCategoria('${cat}')" class="text-xs bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded transition-colors">
                Remover
            </button>
        `;
        listaCategorias.appendChild(li);

        const button = document.createElement('button');
        button.id = `filter-${cat}`;
        button.onclick = () => filtrarTarefas(cat, 'categoria');
        button.className = 'px-4 py-2 bg-gray-800 text-white rounded text-base hover:bg-gray-700 transition-colors';
        button.textContent = cat.charAt(0).toUpperCase() + cat.slice(1);
        filtroBotoes.appendChild(button);
    });
}

function adicionarCategoria() {
    const nomeCategoria = document.getElementById('nova-categoria-nome').value.trim().toLowerCase();
    if (nomeCategoria && !categorias.includes(nomeCategoria)) {
        categorias.push(nomeCategoria);
        salvarDados();
        popularCategorias();
        document.getElementById('nova-categoria-nome').value = '';
        alert(`✅ Categoria "${nomeCategoria}" adicionada com sucesso!`);
    } else if (categorias.includes(nomeCategoria)) {
        alert('🚫 Esta categoria já existe!');
    }
}

function removerCategoria(nomeCategoria) {
    if (confirm(`Tem certeza que deseja remover a categoria "${nomeCategoria}"?`)) {
        categorias = categorias.filter(cat => cat !== nomeCategoria);
        tarefas.forEach(tarefa => {
            if (tarefa.categoria === nomeCategoria) {
                tarefa.categoria = 'outros';
            }
        });
        salvarDados();
        popularCategorias();
        mostrarTarefas(tarefas);
        alert(`🗑️ Categoria "${nomeCategoria}" removida.`);
    }
}

function toggleCategoryManagement() {
    const managementSection = document.getElementById('category-management');
    managementSection.classList.toggle('hidden');
}

function adicionarOuSalvarTarefa() {
    if (tarefaEmEdicao) {
        salvarEdicao();
    } else {
        adicionarNovaTarefa();
    }
}

function adicionarNovaTarefa() {
    const categoria = document.getElementById('category').value;
    const prioridade = document.getElementById('priority').value;
    const titulo = document.getElementById('title').value;
    const descricao = document.getElementById('description').value;
    const data = document.getElementById('date').value;
    const hora = document.getElementById('time').value;

    if (!titulo.trim()) {
        alert('Por favor, digite um título para a tarefa.');
        return;
    }

    const novaTarefa = {
        id: Date.now(),
        categoria,
        prioridade,
        titulo: titulo.trim(),
        descricao: descricao.trim(),
        data,
        hora,
        status: 'pendente',
        criadoEm: new Date().toISOString(),
        detalhes: {},
        analise: ''
    };

    const camposExtras = document.getElementById('category-fields');
    if (camposExtras) {
        const inputs = camposExtras.querySelectorAll('input, select, textarea');
        inputs.forEach(input => {
            novaTarefa.detalhes[input.id] = input.value;
        });
    }

    novaTarefa.analise = gerarAnaliseTarefa(novaTarefa);

    tarefas.push(novaTarefa);

    if (salvarDados()) {
        if (novaTarefa.data && novaTarefa.hora) {
            agendarNotificacao(novaTarefa.titulo, novaTarefa.data, novaTarefa.hora);
        }
        
        limparFormulario();
        mostrarTarefas(tarefas);
        atualizarAnaliseGeral();
        atualizarGraficoDiario();
        atualizarGraficoSemanal();
        alert('✅ Tarefa adicionada com sucesso!');
    }
}

function salvarEdicao() {
    const tarefa = tarefas.find(t => t.id === tarefaEmEdicao.id);
    if (!tarefa) return;

    tarefa.categoria = document.getElementById('category').value;
    tarefa.prioridade = document.getElementById('priority').value;
    tarefa.titulo = document.getElementById('title').value.trim();
    tarefa.descricao = document.getElementById('description').value.trim();
    tarefa.data = document.getElementById('date').value;
    tarefa.hora = document.getElementById('time').value;

    const camposExtras = document.getElementById('category-fields');
    if (camposExtras) {
        const inputs = camposExtras.querySelectorAll('input, select, textarea');
        inputs.forEach(input => {
            tarefa.detalhes[input.id] = input.value;
        });
    }

    tarefa.analise = gerarAnaliseTarefa(tarefa);

    if (salvarDados()) {
        limparFormulario();
        tarefaEmEdicao = null;
        document.getElementById('adicionar-tarefa').textContent = 'Salvar Edição';
        mostrarTarefas(tarefas);
        atualizarAnaliseGeral();
        atualizarGraficoDiario();
        atualizarGraficoSemanal();
        alert('✅ Tarefa atualizada com sucesso!');
    }
}

function limparFormulario() {
    document.getElementById('title').value = '';
    document.getElementById('description').value = '';
    document.getElementById('category').value = 'outros';
    document.getElementById('priority').value = 'baixa';
    document.getElementById('date').value = new Date().toISOString().split('T')[0];
    document.getElementById('time').value = '';
    document.getElementById('category-fields').classList.add('hidden');
    document.getElementById('category-fields').innerHTML = '';
}

function editarTarefa(id) {
    const tarefa = tarefas.find(t => t.id === id);
    if (!tarefa) return;

    tarefaEmEdicao = tarefa;

    document.getElementById('category').value = tarefa.categoria;
    document.getElementById('priority').value = tarefa.prioridade;
    document.getElementById('title').value = tarefa.titulo;
    document.getElementById('description').value = tarefa.descricao;
    document.getElementById('date').value = tarefa.data;
    document.getElementById('time').value = tarefa.hora;

    atualizarCamposCategoria();

    setTimeout(() => {
        for (const campo in tarefa.detalhes) {
            const input = document.getElementById(campo);
            if (input) {
                input.value = tarefa.detalhes[campo];
            }
        }
    }, 100);

    document.getElementById('adicionar-tarefa').textContent = 'Salvar Edição';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function atualizarData() {
    const data = new Date();
    const options = {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    };
    document.getElementById('current-date').textContent = data.toLocaleDateString('pt-BR', options);
}

function gerarAnaliseTarefa(tarefa) {
    let analise = '';
    const detalhes = tarefa.detalhes || {};

    switch(tarefa.categoria) {
        case 'academia':
            const { musculo, tipo_treino, series, repeticoes, peso } = detalhes;
            analise = `💪 **Análise do Treino:** `;
            if (musculo) analise += `Grupo muscular: ${musculo}. `;
            if (tipo_treino) analise += `Treino ${tipo_treino}. `;
            if (series && repeticoes) analise += `${series} séries de ${repeticoes} repetições. `;
            if (peso) analise += `Carga: ${peso}kg. `;
            if (series > 4 && repeticoes > 10) {
                analise += `🔴 **Alta intensidade** - Bom volume de treino!`;
            } else if (series > 3) {
                analise += `🟡 **Média intensidade** - Treino equilibrado.`;
            } else {
                analise += `🟢 **Baixa intensidade** - Foco na técnica.`;
            }
            break;
        case 'estudo':
            const { materia, professor, tempo, notas } = detalhes;
            analise = `📚 **Análise de Estudo:** `;
            if (materia) analise += `Matéria: ${materia}. `;
            if (professor) analise += `Professor: ${professor}. `;
            if (tempo) analise += `Duração: ${tempo}min. `;
            if (tempo > 60) {
                analise += `🔴 **Sessão longa** - Considere pausas.`;
            } else if (tempo > 30) {
                analise += `🟡 **Sessão média** - Bom tempo de foco.`;
            } else if (tempo > 0) {
                analise += `🟢 **Sessão rápida** - Revisão eficiente.`;
            }
            if (notas) analise += ` Anotações: ${notas.substring(0, 50)}...`;
            break;
        case 'trabalho':
            analise = `💼 **Análise de Trabalho:** `;
            if (detalhes.projeto) analise += `Projeto: ${detalhes.projeto}. `;
            if (detalhes.tempo_estimado) analise += `Tempo estimado: ${detalhes.tempo_estimado}min. `;
            analise += `Prioridade: ${tarefa.prioridade}.`;
            break;
        case 'saude':
            analise = `❤️ **Análise de Saúde:** Prioridade ${tarefa.prioridade}. `;
            if (tarefa.descricao) analise += `Sintomas: ${tarefa.descricao}.`;
            break;
        default:
            analise = `📊 **Análise Geral:** Categoria "${tarefa.categoria}". Prioridade: ${tarefa.prioridade}. ${tarefa.descricao ? 'Descrição detalhada.' : 'Sem detalhes adicionais.'}`;
    }
    return analise;
}

function atualizarCamposCategoria() {
    const categoria = document.getElementById('category').value;
    const camposDiv = document.getElementById('category-fields');
    let camposHTML = '';
    
    switch(categoria) {
        case 'estudo':
            camposHTML = `
                <div>
                    <label class="block text-sm text-gray-300 mb-2">📖 Matéria</label>
                    <input type="text" id="materia" placeholder="Ex: Matemática" class="w-full px-3 py-2 rounded border">
                </div>
                <div>
                    <label class="block text-sm text-gray-300 mb-2">👨‍🏫 Professor</label>
                    <input type="text" id="professor" placeholder="Nome do Professor" class="w-full px-3 py-2 rounded border">
                </div>
                <div>
                    <label class="block text-sm text-gray-300 mb-2">⏱️ Tempo (minutos)</label>
                    <input type="number" id="tempo" placeholder="60" class="w-full px-3 py-2 rounded border">
                </div>
                <div class="md:col-span-2">
                    <label class="block text-sm text-gray-300 mb-2">📝 Anotações</label>
                    <textarea id="notas" placeholder="Pontos importantes para estudar..." rows="2" class="w-full px-3 py-2 rounded border"></textarea>
                </div>
            `;
            camposDiv.classList.remove('hidden');
            camposDiv.classList.add('grid');
            break;
        case 'academia':
            camposHTML = `
                <div>
                    <label class="block text-sm text-gray-300 mb-2">💪 Grupo Muscular</label>
                    <select id="musculo" class="w-full px-3 py-2 rounded border">
                        <option value="">Selecione o músculo</option>
                        <option value="peito">Peito</option>
                        <option value="costas">Costas</option>
                        <option value="pernas">Pernas</option>
                        <option value="ombros">Ombros</option>
                        <option value="bíceps">Bíceps</option>
                        <option value="tríceps">Tríceps</option>
                        <option value="abdomen">Abdômen</option>
                        <option value="cardio">Cardio</option>
                    </select>
                </div>
                <div>
                    <label class="block text-sm text-gray-300 mb-2">🔢 Tipo de Treino</label>
                    <select id="tipo_treino" class="w-full px-3 py-2 rounded border">
                        <option value="">Selecione o tipo</option>
                        <option value="A">Treino A - Superior</option>
                        <option value="B">Treino B - Inferior</option>
                        <option value="C">Treino C - Full Body</option>
                        <option value="D">Treino D - Cardio</option>
                        <option value="E">Treino E - Funcional</option>
                    </select>
                </div>
                <div>
                    <label class="block text-sm text-gray-300 mb-2">🔢 Séries</label>
                    <input type="number" id="series" placeholder="4" class="w-full px-3 py-2 rounded border">
                </div>
                <div>
                    <label class="block text-sm text-gray-300 mb-2">🔄 Repetições</label>
                    <input type="number" id="repeticoes" placeholder="12" class="w-full px-3 py-2 rounded border">
                </div>
                <div>
                    <label class="block text-sm text-gray-300 mb-2">🏋️ Peso (kg)</label>
                    <input type="number" id="peso" placeholder="20" class="w-full px-3 py-2 rounded border">
                </div>
            `;
            camposDiv.classList.remove('hidden');
            camposDiv.classList.add('grid');
            break;
        case 'trabalho':
            camposHTML = `
                <div>
                    <label class="block text-sm text-gray-300 mb-2">💼 Projeto</label>
                    <input type="text" id="projeto" placeholder="Nome do projeto" class="w-full px-3 py-2 rounded border">
                </div>
                <div>
                    <label class="block text-sm text-gray-300 mb-2">⏱️ Tempo Estimado (min)</label>
                    <input type="number" id="tempo_estimado" placeholder="120" class="w-full px-3 py-2 rounded border">
                </div>
            `;
            camposDiv.classList.remove('hidden');
            camposDiv.classList.add('grid');
            break;
        case 'saude':
            camposHTML = `
                <div>
                    <label class="block text-sm text-gray-300 mb-2">💊 Remédio</label>
                    <input type="text" id="remedio" placeholder="Nome do remédio" class="w-full px-3 py-2 rounded border">
                </div>
                <div>
                    <label class="block text-sm text-gray-300 mb-2">🧪 Quantidade</label>
                    <input type="text" id="quantidade" placeholder="Ex: 1 comprimido" class="w-full px-3 py-2 rounded border">
                </div>
                <div>
                    <label class="block text-sm text-gray-300 mb-2">⏱️ Horário</label>
                    <input type="text" id="horario" placeholder="Ex: 8h em 8h" class="w-full px-3 py-2 rounded border">
                </div>
            `;
            camposDiv.classList.remove('hidden');
            camposDiv.classList.add('grid');
            break;
        default:
            camposDiv.classList.add('hidden');
            camposDiv.innerHTML = '';
    }
    camposDiv.innerHTML = camposHTML;
}

function mostrarTarefas(tarefasParaMostrar) {
    const container = document.getElementById('tasks-container');
    const tarefasFiltradas = tarefasParaMostrar.filter(tarefa => {
        if (filtroAtual === 'todas') {
            return true;
        } else {
            return tarefa.status === filtroAtual || tarefa.categoria === filtroAtual;
        }
    });

    if (tarefasFiltradas.length === 0) {
        container.innerHTML = `
            <div class="text-center text-gray-500 py-12">
                <div class="text-4xl mb-4">📋</div>
                <p class="text-lg">Nenhuma tarefa encontrada</p>
                <p class="text-sm text-gray-400">Adicione sua primeira tarefa para começar!</p>
            </div>
        `;
        return;
    }

    let html = '';
    tarefasFiltradas.forEach(tarefa => {
        const prioridadeClass = `priority-${tarefa.prioridade}`;
        const statusClass = `status-${tarefa.status}`;
        html += `
            <div class="task-card rounded-lg p-5 ${prioridadeClass} fade-in">
                <div class="flex justify-between items-start mb-3">
                    <span class="px-3 py-1 bg-gray-800 text-white text-xs rounded">
                        ${tarefa.categoria.charAt(0).toUpperCase() + tarefa.categoria.slice(1)}
                    </span>
                    <span class="px-3 py-1 ${statusClass} text-xs rounded">
                        ${tarefa.status.charAt(0).toUpperCase() + tarefa.status.slice(1)}
                    </span>
                </div>
                <h3 class="text-xl font-semibold text-white mb-2">${tarefa.titulo}</h3>
                ${tarefa.descricao ? `<p class="text-gray-300 text-sm mb-3">${tarefa.descricao}</p>` : ''}
                ${tarefa.data ? `<p class="text-gray-400 text-sm mb-3">📅 ${formatarData(tarefa.data)} ${tarefa.hora ? '⏰ ' + tarefa.hora : ''}</p>` : ''}
                <div class="analise-card rounded-lg p-3 mb-3">
                    <h4 class="text-sm font-semibold text-blue-400 mb-2">📈 Análise de Rendimento</h4>
                    <p class="text-xs text-gray-300">${tarefa.analise}</p>
                </div>
                <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                    <span class="text-sm text-gray-400">Prioridade: ${tarefa.prioridade.charAt(0).toUpperCase() + tarefa.prioridade.slice(1)}</span>
                    <div class="flex flex-wrap gap-2">
                        <button onclick="editarTarefa(${tarefa.id})" class="text-xs bg-yellow-600 hover:bg-yellow-700 text-white px-3 py-1 rounded transition-colors">
                            ✏️ Editar
                        </button>
                        <button onclick="mudarStatus(${tarefa.id}, 'andamento')" class="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded transition-colors">
                            Andamento
                        </button>
                        <button onclick="mudarStatus(${tarefa.id}, 'concluida')" class="text-xs bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded transition-colors">
                            Concluir
                        </button>
                        <button onclick="excluirTarefa(${tarefa.id})" class="text-xs bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded transition-colors">
                            Excluir
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
    container.innerHTML = html;
}

function atualizarAnaliseGeral() {
    const total = tarefas.length;
    const concluidas = tarefas.filter(t => t.status === 'concluida').length;
    const taxaProdutividade = total > 0 ? Math.round((concluidas / total) * 100) : 0;
    document.getElementById('total-tasks').textContent = total;
    document.getElementById('completed-tasks').textContent = concluidas;
    document.getElementById('productivity-score').textContent = taxaProdutividade + '%';
}

function mudarStatus(id, novoStatus) {
    const tarefa = tarefas.find(t => t.id === id);
    if (tarefa) {
        if (tarefa.status !== 'concluida' && novoStatus === 'concluida') {
            let pontosGanhos = 0;
            switch(tarefa.prioridade) {
                case 'alta':
                    pontosGanhos = 5;
                    break;
                case 'media':
                    pontosGanhos = 3;
                    break;
                case 'baixa':
                    pontosGanhos = 1;
                    break;
            }
            pontos += pontosGanhos;
            alert(`🎉 Você ganhou ${pontosGanhos} pontos por concluir esta tarefa!`);
        }
        
        tarefa.status = novoStatus;
        tarefa.analise = gerarAnaliseTarefa(tarefa);
        salvarDados();
        mostrarTarefas(tarefas);
        atualizarAnaliseGeral();
        atualizarGraficoDiario();
        atualizarGraficoSemanal();
        atualizarPontuacao();
    }
}

function excluirTarefa(id) {
    if (confirm('Tem certeza que deseja excluir esta tarefa?')) {
        const tarefa = tarefas.find(t => t.id === id);
        if (tarefa.status === 'concluida') {
            let pontosPerdidos = 0;
            switch(tarefa.prioridade) {
                case 'alta':
                    pontosPerdidos = 5;
                    break;
                case 'media':
                    pontosPerdidos = 3;
                    break;
                case 'baixa':
                    pontosPerdidos = 1;
                    break;
            }
            pontos = Math.max(0, pontos - pontosPerdidos);
            alert(`😢 Você perdeu ${pontosPerdidos} pontos por excluir uma tarefa concluída.`);
        }

        tarefas = tarefas.filter(t => t.id !== id);
        salvarDados();
        mostrarTarefas(tarefas);
        atualizarAnaliseGeral();
        atualizarGraficoDiario();
        atualizarGraficoSemanal();
        atualizarPontuacao();
    }
}

function filtrarTarefas(filtro, tipo = 'status') {
    filtroAtual = filtro;
    document.querySelectorAll('[onclick^="filtrarTarefas"]').forEach(btn => {
        btn.classList.remove('active-filter', 'bg-blue-600');
        btn.classList.add('bg-gray-800');
    });
    const activeBtn = document.getElementById(`filter-${filtro}`);
    if (activeBtn) {
        activeBtn.classList.remove('bg-gray-800');
        activeBtn.classList.add('active-filter');
    }
    const tarefasFiltradas = tarefas.filter(tarefa => {
        if (filtro === 'todas') {
            return true;
        } else if (tipo === 'status') {
            return tarefa.status === filtro;
        } else if (tipo === 'categoria') {
            return tarefa.categoria === filtro;
        }
    });
    mostrarTarefas(tarefasFiltradas);
}

function formatarData(dataString) {
    const data = new Date(dataString);
    return data.toLocaleDateString('pt-BR');
}

function atualizarGraficoDiario() {
    const tarefasConcluidas = tarefas.filter(t => t.status === 'concluida');
    const tarefasPorDia = {};
    tarefasConcluidas.forEach(tarefa => {
        const data = formatarData(tarefa.data);
        if (tarefasPorDia[data]) {
            tarefasPorDia[data]++;
        } else {
            tarefasPorDia[data] = 1;
        }
    });
    
    const labels = Object.keys(tarefasPorDia).sort();
    const data = Object.values(tarefasPorDia);
    
    const ctx = document.getElementById('productivityChart').getContext('2d');
    
    if (meuGraficoDiario) {
        meuGraficoDiario.destroy();
    }

    meuGraficoDiario = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Tarefas Concluídas por Dia',
                data: data,
                backgroundColor: 'rgba(59, 130, 246, 0.7)',
                borderColor: 'rgba(59, 130, 246, 1)',
                borderWidth: 1
            }]
        },
        options: {
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#a0a0a0',
                        stepSize: 1
                    },
                    grid: {
                        color: '#404040'
                    }
                },
                x: {
                    ticks: {
                        color: '#a0a0a0'
                    },
                    grid: {
                        color: '#404040'
                    }
                }
            },
            plugins: {
                legend: {
                    labels: {
                        color: '#e0e0e0'
                    }
                }
            },
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

function getWeekNumber(d) {
    d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    var weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return weekNo;
}

function atualizarGraficoSemanal() {
    const tarefasConcluidas = tarefas.filter(t => t.status === 'concluida');
    const tarefasPorSemana = {};

    tarefasConcluidas.forEach(tarefa => {
        const data = new Date(tarefa.data + 'T00:00:00');
        const semana = getWeekNumber(data);
        const ano = data.getFullYear();
        const chave = `${ano}-Semana ${semana}`;
        
        tarefasPorSemana[chave] = (tarefasPorSemana[chave] || 0) + 1;
    });

    const chavesSemanas = Object.keys(tarefasPorSemana).sort();
    const ultimas4Semanas = chavesSemanas.slice(-4);
    
    const labels = ultimas4Semanas.length > 0 ? ultimas4Semanas : ['Semana Atual'];
    const data = ultimas4Semanas.map(semana => tarefasPorSemana[semana] || 0);

    const ctx = document.getElementById('weeklyProgressChart').getContext('2d');
    
    if (meuGraficoSemanal) {
        meuGraficoSemanal.destroy();
    }

    meuGraficoSemanal = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Tarefas Concluídas por Semana',
                data: data,
                fill: true,
                backgroundColor: 'rgba(34, 197, 94, 0.2)',
                borderColor: 'rgba(34, 197, 94, 1)',
                tension: 0.3
            }]
        },
        options: {
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#a0a0a0',
                        stepSize: 1
                    },
                    grid: {
                        color: '#404040'
                    }
                },
                x: {
                    ticks: {
                        color: '#a0a0a0'
                    },
                    grid: {
                        color: '#404040'
                    }
                }
            },
            plugins: {
                legend: {
                    labels: {
                        color: '#e0e0e0'
                    }
                }
            },
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

function checarLembretes() {
    const agora = new Date();
    const umMinutoEmMs = 60000;

    tarefas.forEach(tarefa => {
        if (tarefa.status === 'pendente' && tarefa.data && tarefa.hora) {
            const [ano, mes, dia] = tarefa.data.split('-');
            const [hora, minuto] = tarefa.hora.split(':');
            const dataHoraTarefa = new Date(ano, mes - 1, dia, hora, minuto);

            const diferencaEmMs = dataHoraTarefa - agora;

            if (diferencaEmMs > 0 && diferencaEmMs <= umMinutoEmMs) {
                console.log(`Lembrete: A tarefa "${tarefa.titulo}" está agendada para daqui a menos de 1 minuto!`);
            }
        }
    });
}

function atualizarPontuacao() {
    document.getElementById('user-score').textContent = pontos;
}

function exportarDados() {
    const dadosParaExportar = {
        tarefas,
        pontos,
        categorias
    };
    const jsonString = JSON.stringify(dadosParaExportar, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `dados-produtividade-${usuarioLogado.username}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    alert('✅ Dados exportados com sucesso!');
}

function importarDados(event) {
    const file = event.target.files[0];
    if (!file) {
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const dadosImportados = JSON.parse(e.target.result);
            if (dadosImportados.tarefas && dadosImportados.pontos !== undefined) {
                if (confirm('Atenção: A importação irá substituir todos os dados atuais. Deseja continuar?')) {
                    tarefas = dadosImportados.tarefas;
                    pontos = dadosImportados.pontos;
                    categorias = dadosImportados.categorias || ['estudo', 'trabalho', 'saude', 'academia', 'outros'];
                    salvarDados();
                    carregarDadosUsuarioEspecifico();
                    alert('✅ Dados importados com sucesso!');
                }
            } else {
                alert('🚫 Erro: O arquivo não tem o formato de dados correto.');
            }
        } catch (error) {
            alert('🚫 Erro ao processar o arquivo. Certifique-se de que é um JSON válido.');
            console.error(error);
        }
    };
    reader.readAsText(file);
    event.target.value = '';
}

function pedirPermissaoNotificacao() {
    if (!("Notification" in window)) {
        console.log("Este navegador não suporta notificações.");
        return;
    }

    if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                console.log("Permissão para notificações concedida!");
            }
        });
    }
}

function agendarNotificacao(titulo, data, hora) {
    if (Notification.permission !== 'granted') {
        console.log("Permissão para notificações não foi concedida.");
        return;
    }
    
    const [ano, mes, dia] = data.split('-');
    const [h, min] = hora.split(':');
    const dataHoraTarefa = new Date(ano, mes - 1, dia, h, min, 0);
    const agora = new Date();
    
    const tempoRestante = dataHoraTarefa.getTime() - agora.getTime();

    if (tempoRestante > 0) {
        setTimeout(() => {
            new Notification('Lembrete de Tarefa!', {
                body: `Sua tarefa "${titulo}" está agendada para agora.`,
                icon: 'https://cdn-icons-png.flaticon.com/512/3239/3239999.png'
            });
        }, tempoRestante);
        console.log(`Notificação para a tarefa "${titulo}" agendada para daqui a ${Math.round(tempoRestante / 60000)} minutos.`);
    } else {
        console.log(`A data e hora da tarefa "${titulo}" já passou. Notificação não agendada.`);
    }
}

function criarLembreteProgramaticamente() {
    adicionarNovaTarefa();
}
