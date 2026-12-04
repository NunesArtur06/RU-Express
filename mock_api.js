(function () {
  const STORAGE_KEY = 'ru_express_demo_v1';

  const DEFAULT_STATE = {
    usuarios: {
      1: {
        id_usuario: 1,
        nome: 'Artur Nunes',
        email: 'artur.nunes@aluno.unb.br',
        saldo_atual: 24.50,
        prioridade_legal: false,
        categoria: 'Estudante Graduação',
        valor_refeicao: 2.50,
        valor_desjejum: 1.00,
        matricula: '221008450',
        dias_sem_fastpass: 9,
        tem_foto_perfil: false,
        foto_perfil_base64: null
      }
    },
    refeitorios: [
      { id_refeitorio: 1, nome_refeitorio: 'Refeitório Central (Térreo)', tipo_servico: 'Tradicional', nome_ru: 'RU Darcy Ribeiro' },
      { id_refeitorio: 2, nome_refeitorio: 'Refeitório Superior', tipo_servico: 'Tradicional', nome_ru: 'RU Darcy Ribeiro' },
      { id_refeitorio: 3, nome_refeitorio: 'Refeitório FGA', tipo_servico: 'Tradicional', nome_ru: 'RU Gama' },
      { id_refeitorio: 4, nome_refeitorio: 'Espaço Executivo', tipo_servico: 'Executivo', nome_ru: 'RU Darcy Ribeiro' }
    ],
    acessos: [
      { id_acesso: 104, data_hora_entrada: new Date(Date.now() - 86400000).toISOString(), tipo_refeicao: 'Refeicao', valor_cobrado: 2.50, peso_prato_kg: null, id_catraca: 1, nome_refeitorio: 'Refeitório Central (Térreo)', tipo_servico: 'Tradicional', restaurante: 'RU Darcy Ribeiro' },
      { id_acesso: 103, data_hora_entrada: new Date(Date.now() - 172800000).toISOString(), tipo_refeicao: 'Desjejum', valor_cobrado: 1.00, peso_prato_kg: null, id_catraca: 2, nome_refeitorio: 'Refeitório Central (Térreo)', tipo_servico: 'Tradicional', restaurante: 'RU Darcy Ribeiro' },
      { id_acesso: 102, data_hora_entrada: new Date(Date.now() - 259200000).toISOString(), tipo_refeicao: 'Refeicao', valor_cobrado: 14.80, peso_prato_kg: 0.425, id_catraca: 5, nome_refeitorio: 'Espaço Executivo', tipo_servico: 'Executivo', restaurante: 'RU Darcy Ribeiro' }
    ],
    recargas: [
      { data_hora_recarga: new Date(Date.now() - 345600000).toISOString(), metodo_pagamento: 'PIX', valor_adicionado: 30.00 }
    ],
    bilhetes: [
      { id_bilhete: 12, horario_inicio: new Date(Date.now() - 86400000).toISOString(), horario_fim: new Date(Date.now() - 82800000).toISOString(), status_uso: 'Utilizado', nome_refeitorio: 'Refeitório Central (Térreo)', restaurante: 'RU Darcy Ribeiro', id_sorteio: 4 }
    ],
    relatorio_fluxo: [
      { nome_refeitorio: 'Refeitório Central (Térreo)', tipo_servico: 'Tradicional', total_pessoas_atendidas: 1420, faturamento_diario: 4890.50 },
      { nome_refeitorio: 'Refeitório FGA', tipo_servico: 'Tradicional', total_pessoas_atendidas: 680, faturamento_diario: 2110.00 },
      { nome_refeitorio: 'Espaço Executivo', tipo_servico: 'Executivo', total_pessoas_atendidas: 195, faturamento_diario: 3412.75 }
    ]
  };

  function getState() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_STATE));
      return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }
    return JSON.parse(saved);
  }

  function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function jsonResponse(data, status = 200) {
    return Promise.resolve(
      new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json' }
      })
    );
  }

  const originalFetch = window.fetch.bind(window);

  window.fetch = async function (input, init = {}) {
    const urlStr = typeof input === 'string' ? input : input.url;
    if (!urlStr.startsWith('/api')) {
      return originalFetch(input, init);
    }

    const url = new URL(urlStr, window.location.origin);
    const path = url.pathname;
    const method = (init.method || 'GET').toUpperCase();
    const state = getState();
    const uid = Number(url.searchParams.get('usuario_id') || 1);
    const user = state.usuarios[uid] || state.usuarios[1];

    // GET /api/profile
    if (path === '/api/profile' && method === 'GET') {
      return jsonResponse({ usuario: user });
    }

    // POST /api/usuarios/{id}/foto
    if (path.match(/^\/api\/usuarios\/\d+\/foto$/) && method === 'POST') {
      const file = init.body.get('foto');
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64 = reader.result.split(',')[1];
          user.tem_foto_perfil = true;
          user.foto_perfil_base64 = base64;
          saveState(state);
          resolve(jsonResponse({ status: 'foto atualizada' }));
        };
        reader.readAsDataURL(file);
      });
    }

    // GET /api/balance
    if (path === '/api/balance' && method === 'GET') {
      return jsonResponse({
        saldo: {
          id_usuario: user.id_usuario,
          nome: user.nome,
          saldo_atual: user.saldo_atual,
          categoria: user.categoria
        }
      });
    }

    // POST /api/balance/recharge
    if (path === '/api/balance/recharge' && method === 'POST') {
      const body = JSON.parse(init.body);
      user.saldo_atual = Number((user.saldo_atual + Number(body.valor)).toFixed(2));
      state.recargas.unshift({
        data_hora_recarga: new Date().toISOString(),
        metodo_pagamento: body.metodo_pagamento,
        valor_adicionado: Number(body.valor)
      });
      saveState(state);
      return jsonResponse({ saldo_atual: user.saldo_atual }, 201);
    }

    // GET /api/refeitorios
    if (path === '/api/refeitorios' && method === 'GET') {
      return jsonResponse({ refeitorios: state.refeitorios });
    }

    // GET /api/accesses
    if (path === '/api/accesses' && method === 'GET') {
      const limit = Number(url.searchParams.get('limit') || 20);
      return jsonResponse({ accesses: state.acessos.slice(0, limit) });
    }

    // GET /api/extrato
    if (path === '/api/extrato' && method === 'GET') {
      const entradas = state.recargas.map(r => ({
        data_hora: r.data_hora_recarga,
        tipo: 'entrada',
        descricao: `Recarga via ${r.metodo_pagamento}`,
        valor: r.valor_adicionado
      }));
      const saidas = state.acessos.map(a => ({
        data_hora: a.data_hora_entrada,
        tipo: 'saida',
        descricao: `${a.tipo_refeicao} - ${a.nome_refeitorio}`,
        valor: a.valor_cobrado
      }));
      const extrato = [...entradas, ...saidas].sort((a, b) => new Date(b.data_hora) - new Date(a.data_hora));
      return jsonResponse({ extrato });
    }

    // GET /api/fastpass/meus-bilhetes
    if (path === '/api/fastpass/meus-bilhetes' && method === 'GET') {
      return jsonResponse({ bilhetes: state.bilhetes });
    }

    // POST /api/fastpass/solicitar
    if (path === '/api/fastpass/solicitar' && method === 'POST') {
      const body = JSON.parse(init.body);
      const ref = state.refeitorios.find(r => r.id_refeitorio === body.refeitorio_id) || state.refeitorios[0];
      const chance = Math.min(0.95, 0.35 + (user.dias_sem_fastpass * 0.06));
      const ganhou = Math.random() < chance;

      if (ganhou) {
        const novoBilhete = {
          id_bilhete: Math.floor(100 + Math.random() * 900),
          horario_inicio: body.horario_inicio,
          horario_fim: body.horario_fim,
          status_uso: 'Pendente',
          nome_refeitorio: ref.nome_refeitorio,
          restaurante: ref.nome_ru,
          id_sorteio: state.bilhetes.length + 5
        };
        state.bilhetes.unshift(novoBilhete);
        user.dias_sem_fastpass = 0;
        saveState(state);
        return jsonResponse({ contemplado: true, bilhete: novoBilhete });
      } else {
        user.dias_sem_fastpass += 1;
        saveState(state);
        return jsonResponse({
          contemplado: false,
          mensagem: 'Não foi dessa vez. Suas chances aumentam no próximo sorteio.'
        });
      }
    }

    // GET /api/admin/relatorio-fluxo
    if (path === '/api/admin/relatorio-fluxo' && method === 'GET') {
      return jsonResponse({ relatorio: state.relatorio_fluxo });
    }

    return jsonResponse({ detail: 'Rota não mockada' }, 404);
  };
})();
