  var APP_ID = 'cozinheiro';
  var APP_LINK_V = 1;

  function compartimentoVazio() {
    return {
      nome: '',
      preco: '',
      precoMoeda: 'po',
      volumeUnidade: '',
      litros: 0,
      poDia: '',
      poDiaMoeda: 'po',
      barato: false
    };
  }

  var DEFAULTS = {
    oficina: 'cozinha',
    // Perfil do Cozinheiro (Aba 1)
    nivel: 1,
    modCon: 2,
    arquetipo: '',
    caminho7: 'buffet',
    iniciado: false,
    // Prato (Aba 1)
    formato: 'refeicao',
    criaturaNome: '',
    criaturaTamanho: 'medio',
    criaturaTipos: ['Besta'],
    mutacoes: [],
    temperos: [],
    nectarRamos: ['amarelo', 'verde', 'laranja'],
    origemRamos: 'comprar-ramos',
    artesao: true,
    // Aba 2: Temperos e Despensa
    tempId: '',
    tempQtd: 1,
    tempOrigem: 'comprar-ramos',
    tempArtesao: true,
    tempNectarRamos: ['amarelo', 'verde', 'laranja'],
    // Aba 3: Especialidades
    barril: [
      compartimentoVazio(), compartimentoVazio(), compartimentoVazio(), compartimentoVazio(),
      compartimentoVazio(), compartimentoVazio(), compartimentoVazio(), compartimentoVazio()
    ],
    condensadoRaridade: 'comum',
    miniChefMutacoes: []
  };

  function estadoPadrao() {
    return JSON.parse(JSON.stringify(DEFAULTS));
  }
