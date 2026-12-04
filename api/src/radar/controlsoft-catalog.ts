import type { AgroSegment } from './radar.types.js';

export interface ControlsoftModuleCatalog {
  key: AgroSegment | 'plataforma_fiscal';
  moduleName: string;
  tagline: string;
  sourceUrl: string;
  capabilities: string[];
}

export interface ControlsoftCatalog {
  company: string;
  updatedAt: string;
  sources: Array<{ label: string; url: string }>;
  modules: ControlsoftModuleCatalog[];
  knownGaps: string[];
}

export const CONTROLSOFT_CATALOG: ControlsoftCatalog = {
  company: 'ControlSoft ERP Agro',
  updatedAt: '2026-10-29',
  sources: [
    {
      label: 'Apresentação CS Armazém 2026',
      url: 'https://prezi.com/p/dk8stkfm9k3u/comercial-cs-armazem-2026/?present=1',
    },
    {
      label: 'Apresentação CS Fazenda 2026',
      url: 'https://prezi.com/p/orw7yplgjcl0/comercial-cs-fazenda-2026/?present=1',
    },
    {
      label: 'Apresentação CS Revenda',
      url: 'https://prezi.com/p/lzv5al0hfc5h/comercial-cs-revenda/?present=1',
    },
    {
      label: 'Apresentação CS Comercialização',
      url: 'https://prezi.com/p/d2vr2pdbz-do/comercial-cs-comercializacao/?present=1',
    },
    {
      label: 'Site Oficial & Releases (Safra 26/27)',
      url: 'https://www.controlsoft.com.br/releases/',
    },
    {
      label: 'Base de Conhecimento & FAQ',
      url: 'https://baseconhecimento.controlsoft.com.br/faq',
    },
  ],
  modules: [
    {
      key: 'armazem',
      moduleName: 'CS Armazéns Gerais',
      tagline: 'Recepção, automação de balança/pátio, classificação, armazenagem e faturamento de serviços.',
      sourceUrl: 'https://prezi.com/p/dk8stkfm9k3u/comercial-cs-armazem-2026/?present=1',
      capabilities: [
        'Contratos de prestação de serviço/depósito (quantidade travada ou livre) com histórico de alterações',
        'Cobranças automatizadas em produto ou dinheiro: recebimento, padronização, secagem, limpeza, expedição, Royalties de variedades e Fundo de Reserva "coringa"',
        'Armazenagem diária, quinzenal ou data fixa com tolerância/carência e quebra técnica automática individual',
        'Multi-tabelas de classificação personalizadas por produtor, laudos próprios e separação de subvariedades',
        'Automação de balança eletrônica (Toledo, Saturno etc.) e medidor de umidade via serial/IP + automação de pátio (TAGs, Cancelas, Foto Pesagem e Semáforos)',
        'Desdobre de cargas (1 pesagem gerando múltiplos romaneios por propriedade/talhão), arrendamento e transferência simbólica (2 NF-es em 1 operação)',
        'Geração e reporte automático do ROL, lote de devolução, autorização de retirada, bloqueio de lote e ordem de carregamento',
        'Comparativo de estoque Físico × Fiscal e Boletim de Armazenamento no CS Web',
        'App SySGrão para o produtor acompanhar romaneios em tempo real e Ficha Física (SySGrão e Agro.Web)',
      ],
    },
    {
      key: 'fazenda',
      moduleName: 'CS Fazenda',
      tagline: 'Gestão completa da porteira para dentro: talhões, custeio, maquinário, armazém e fiscal rural.',
      sourceUrl: 'https://prezi.com/p/orw7yplgjcl0/comercial-cs-fazenda-2026/?present=1',
      capabilities: [
        'Gestão de pedidos de insumos (indexadores diversos), cotações e requisições de compra (Safra 26/27)',
        'Estoque de insumos e peças, rastreabilidade de lotes de sementes, estoque em terceiros e Físico × Fiscal',
        'Apropriação de uso e consumo por talhão e patrimônio; controle de frota, manutenções, combustíveis e depreciação',
        'Aplicações nos talhões do plantio à colheita (sementes, adubos, defensivos) e produtividade por talhão',
        'Agro.Web: aplicações web de lavoura/patrimônio, mapa de talhões online e pluviometria georreferenciada (Safra 26/26 e 26/27)',
        'Armazém próprio com automação de balança/TAGs/cancelas + Armazém de terceiros com romaneios automáticos e aprovação/recusa de cargas',
        'Resultado e evolução de safra, Fluxo de Caixa, DRE e Dashboards de Safra no CS Web + antecipações de compra/venda',
        'LCDPR (Livro Caixa Digital do Produtor Rural), Escrita Fiscal (SPED Fiscal / EFD ICMS-IPI) e EFD-Reinf',
      ],
    },
    {
      key: 'revenda',
      moduleName: 'CS Revenda',
      tagline: 'Distribuição de insumos, receituário, compliance ambiental, crédito por safra e conectores.',
      sourceUrl: 'https://prezi.com/p/lzv5al0hfc5h/comercial-cs-revenda/?present=1',
      capabilities: [
        'Cadastro de entidades, propriedades e arrendamento (área agricultável e potencial de mercado)',
        'Limite de crédito individualizado por safra, gestão de títulos de crédito e emissão de CPR (Cédula de Produto Rural) no ERP',
        'Previsões de compra/venda, antecipações, formação de preço, tabelas de venda e lotes de comissões',
        'Importação XML, eDoc (NF-e, inutilização, download automático, manifestação de terceiros, Pré-DANFE), CT-e, MDF-e e Triangulação de NF-e (conta e ordem)',
        'Ordem de carregamento e conferência de entrega/recebimento + estoque físico, fiscal e em terceiros',
        'Receituário Agronômico e Ficha de Emergência (emissão conjugada ou independente no ato da venda)',
        'Controle de embalagens e envio automático para Indea / Sisdev / Adapar + rastreabilidade de lotes de insumos e sementes',
        'Conectores nativos com as principais multinacionais fornecedoras de defensivos agrícolas',
        'Integração bancária nativa (PIX, transferências, boletos, conciliação automática e dupla liberação)',
      ],
    },
    {
      key: 'comercializacao',
      moduleName: 'CS Comercialização',
      tagline: 'Contratos de compra/venda de grãos, logística origem × destino, estoques e apuração de spread.',
      sourceUrl: 'https://prezi.com/p/d2vr2pdbz-do/comercial-cs-comercializacao/?present=1',
      capabilities: [
        'Contratos de compra e venda parametrizáveis por modalidade, entidades participantes, histórico e comissões',
        'Indexadores com conversão de moeda para Real, tabelas de classificação por contrato e parametrização fiscal automática',
        'Logística de pontos de embarque e descarga com controle de saldo origem × destino e diferença de classificação',
        'Estoque físico e fiscal da empresa e armazenado em terceiros (remessa, aquisição de produto armazenado, romaneio/nota de retorno)',
        'Vínculo Contrato Spread (apuração de lucro/prejuízo entre contratos de compra e venda)',
        'Fixação de preços, retiradas, pagamentos e recebimentos antecipados vinculados a contratos',
      ],
    },
    {
      key: 'plataforma_fiscal',
      moduleName: 'Plataforma Web, Fiscal & Infra (Transversal)',
      tagline: 'Reforma Tributária IBS/CBS, CS Web, Agro.Web, SySGrão, Integração Bancária e SySBackup.',
      sourceUrl: 'https://www.controlsoft.com.br/releases/',
      capabilities: [
        'Reforma Tributária (IBS e CBS): preparação na Safra 25/26 e importação contábil de IBS/CBS na Safra 26/27 + CST por classe',
        'CS Web com dashboards de Fluxo de Caixa, DRE, Acompanhamento de Safra e Boletim de Armazenamento',
        'Agro.Web (mobilidade web para lavoura, patrimônio, mapa de talhões, pluviometria georreferenciada e ficha física)',
        'App SySGrão para o produtor consultar romaneios e ficha física em tempo real',
        'Integração Bancária nativa (PIX, boletos, conciliação e dupla liberação) + SySBackup incremental em nuvem',
      ],
    },
  ],
  knownGaps: [
    'Agentes de IA generativa / copilotos embarcados no ERP e lançamento operacional via WhatsApp com IA',
    'Comparador automático de preços de insumos baseado em benchmark coletivo de NF-e',
    'Motor externo/automatizado de scoring de risco de crédito rural e garantias (além do limite por safra e CPR)',
    'App mobile 100% offline completo para apontamento operacional de campo (maquinário/lavoura sem internet; hoje há Agro.Web online e SySGrão)',
    'Gestão de algodão por fardinho/bloco com importação de laudos HVI, Marcação a Mercado (MtM) integrada a bolsas futuras e ERP multi-idioma (PT/EN/ES)',
    'Telemetria direta de máquinas/IoT embarcada e RPA nativo',
  ],
};

export function buildControlsoftPromptContext(): string {
  const lines: string[] = [
    'CATÁLOGO OFICIAL CONTROLSOFT (verificado nos decks comerciais 2026, Releases até Safra 26/27 e FAQ):',
  ];

  for (const mod of CONTROLSOFT_CATALOG.modules) {
    lines.push(`\n[${mod.moduleName}] ${mod.tagline}`);
    for (const cap of mod.capabilities) {
      lines.push(`- TEMOS: ${cap}`);
    }
  }

  lines.push('\n[LACUNAS / GAPS CONHECIDOS DA CONTROLSOFT]:');
  for (const gap of CONTROLSOFT_CATALOG.knownGaps) {
    lines.push(`- GAP: ${gap}`);
  }

  lines.push(
    '\nRegras estritas para suggestedParity:',
    '- "temos": o recurso do concorrente já existe de forma equivalente no catálogo oficial acima (cite o módulo/recurso exato da ControlSoft em controlsoftInsight).',
    '- "parcial": a ControlSoft cobre parte do fluxo, mas o concorrente traz evolução importante (ex.: versão 100% cloud/offline, automação adicional ou recurso mais avançado).',
    '- "gap": recurso relevante que está nas LACUNAS acima ou claramente ausente do catálogo ControlSoft (ex.: agentes de IA, WhatsApp com IA, comparador coletivo NF-e, HVI/MtM bolsa, scoring externo Agrometrika, app offline completo de lavoura).',
    '- "nao_avaliado": apenas se for tema puramente corporativo/M&A ou sem funcionalidade comparável de software.',
  );

  return lines.join('\n');
}
