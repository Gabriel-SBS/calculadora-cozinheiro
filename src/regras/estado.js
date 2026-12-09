  var APP_ID = 'cozinheiro';
  var APP_LINK_V = 1;

  function compartimentoVazio() {
    return {
      nome: '',
      preco: '',
      precoMoeda: 'po',
      volumeUnidade: '',
      litros: 0,
      poAcumulado: 0,
      poDia: '',
      poDiaMoeda: 'po',
      barato: false,
      bebidaMagica: false,
      diasBebida: 0
    };
  }

  var DEFAULTS = {
    oficina: 'cozinha',
    // Perfil do Cozinheiro (Aba 1)
    nivel: 1,
    modCon: 2,
    arquetipo: '',
    arquetiposExtras: [],
    arquetipoVersatil: { '6': '', '10': '', '14': '' },
    arquetipoDuplo: '',
    cozInvocacao: false,
    modoProgressao: true,
    caminho7: 'buffet',
    iniciado: false,
    magiaAtrib: 'int',
    magiaMod: 0,
    // Prato (Aba 1)
    formato: 'refeicao',
    criaturaNome: '',
    criaturaTamanho: 'medio',
    criaturaTipos: ['Besta'],
    despensaOrigemId: '',
    despensaOrigemNotas: '',
    buffetInfusao: '',
    defumadorAtivo: false,
    caosAtivo: false,
    caosTemperoId: '',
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
    condensadoDias: 0,
    miniChefMutacoes: [],
    miniChefPrato: null,
    miniChefPvAtual: null,
    usosArquetipo: {
      esquentarMetal: 0,
      demonologia: false,
      defumador: false,
      mefistofeles: false
    }
  };

  function estadoPadrao() {
    return JSON.parse(JSON.stringify(DEFAULTS));
  }
