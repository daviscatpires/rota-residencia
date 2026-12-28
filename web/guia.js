/* Roteiro de cada tema: o que ela precisa sair sabendo. Escrito por IA para este app; não substitui a fonte de estudo. */
(function (root) {
  'use strict';
  const RAW = `cm.has|Diagnóstico e medida correta da pressão;Metas por risco e comorbidade;Escolha da primeira linha e das associações;Pistas de hipertensão secundária;Urgência e emergência hipertensiva
cm.ic|Classificação por fração de ejeção e classe funcional;Medicamentos que reduzem mortalidade;Perfis quente, frio, seco e úmido;Conduta na descompensação aguda;Indicação de dispositivos
cm.sca|Localizar a parede pelo ECG;Reperfusão: angioplastia ou trombólise e seus prazos;Tratamento inicial e contraindicações;Estratificação sem supra de ST;Complicações mecânicas e elétricas
cm.arr|Reconhecer as arritmias no ECG;Quando fazer cardioversão elétrica;Controle de ritmo ou de frequência na FA;Quem anticoagular;Bradiarritmias e indicação de marca-passo
cm.valv|Sopro típico de cada valvopatia;Manobras que mudam o sopro;Etiologias mais comuns;Quando indicar intervenção
cm.pcr|Sequência do atendimento e qualidade da compressão;Ritmos chocáveis e não chocáveis;Doses e momento das drogas;Causas reversíveis;Cuidados após o retorno da circulação
cm.asma|Critérios de diagnóstico e espirometria;Avaliar o controle;Etapas do tratamento de manutenção;Classificar e tratar a crise
cm.dpoc|Diagnóstico pela espirometria;Grupos e escolha do broncodilatador;O que reduz mortalidade;Tratar exacerbação e indicar ventilação não invasiva
cm.pac|Agentes por perfil do paciente;CURB-65 e local de tratamento;Antibiótico por cenário;Derrame parapneumônico e outras complicações
cm.tb|Quando suspeitar e como confirmar;Esquema básico e tempo de tratamento;Efeitos adversos e o que suspender;Infecção latente e avaliação de contatos;Coinfecção com HIV
cm.tep|Probabilidade clínica e uso do D-dímero;Exame de escolha em cada situação;Estratificar gravidade;Anticoagulação e trombólise;Profilaxia
cm.ira|Classificar em pré-renal, renal e pós-renal;Índices urinários e sedimento;Causas de necrose tubular e nefrite intersticial;Indicações de diálise de urgência
cm.drc|Estadiar por filtração e albuminúria;Retardar a progressão;Anemia e distúrbio mineral ósseo;Quando iniciar terapia renal substitutiva
cm.dhe|Investigar hiponatremia por volume e osmolaridade;Velocidade segura de correção do sódio;ECG e tratamento da hipercalemia;Hipocalemia, cálcio e magnésio
cm.gaso|Identificar o distúrbio primário;Calcular ânion gap;Resposta compensatória e distúrbio misto;Causas de cada distúrbio
cm.glom|Diferenciar síndrome nefrítica e nefrótica;Padrão do complemento;Glomerulopatia típica de cada idade e doença;Quando biopsiar
cm.dm|Critérios de diagnóstico;Metas de controle;Escolha do medicamento pela comorbidade;Esquemas de insulina;Rastrear complicações crônicas
cm.cad|Diferenciar cetoacidose e estado hiperosmolar;Ordem do tratamento: volume, potássio, insulina;Quando adicionar glicose;Critérios de resolução
cm.tir|Interpretar TSH e T4 livre;Causas de hipertireoidismo e cintilografia;Tratar hipotireoidismo e casos subclínicos;Crise tireotóxica e coma mixedematoso
cm.adr|Investigar Cushing;Insuficiência adrenal e crise aguda;Hiperaldosteronismo e feocromocitoma;Adenomas hipofisários
cm.met|Estratificar risco cardiovascular;Metas de LDL e intensidade da estatina;Tratamento da obesidade;Hipertrigliceridemia
cm.cir|Interpretar o gradiente soro-ascite;Diagnosticar e tratar peritonite bacteriana espontânea;Varizes: profilaxia e sangramento;Encefalopatia e síndrome hepatorrenal;Child-Pugh e MELD
cm.hep|Interpretar sorologias da hepatite B;Quando tratar hepatites B e C;Hepatites agudas e sinais de gravidade;Hepatite autoimune, medicamentosa e doença por cobre
cm.dii|Diferenciar Crohn e retocolite;Manifestações extraintestinais;Tratamento por gravidade;Classificar diarreias e doença celíaca
cm.drge|Sinais de alarme e indicação de endoscopia;Tratamento da DRGE e esôfago de Barrett;Diagnóstico e erradicação do H. pylori;Úlcera péptica e suas complicações
cm.ane|Classificar por VCM e reticulócitos;Interpretar o perfil do ferro;Diferenciar deficiência de B12 e de folato;Investigar hemólise;Doença falciforme e suas crises
cm.onco|Quadro e idade típica de cada leucemia;Diferenciar linfoma de Hodgkin e não Hodgkin;Mieloma múltiplo;Neutropenia febril e lise tumoral
cm.hemo|Diferenciar distúrbio de plaquetas e de coagulação;Púrpuras trombocitopênicas;Hemofilia e von Willebrand;Indicações e reações da transfusão
cm.ar|Interpretar o líquido sinovial;Artrite reumatoide: critérios e tratamento;Gota: crise e prevenção;Artrite séptica;Espondiloartrites
cm.les|Critérios e autoanticorpos do lúpus;Nefrite lúpica;Síndrome antifosfolípide;Esclerose sistêmica, Sjögren e miopatias;Vasculites
cm.avc|Janela e critérios da trombólise e trombectomia;Controle da pressão em cada cenário;Localizar a lesão pela síndrome;AVC hemorrágico e hemorragia subaracnoide;Prevenção secundária
cm.neu|Diferenciar cefaleias primárias;Sinais de alarme na cefaleia;Classificar crises epilépticas;Tratar o estado de mal epiléptico
cm.men|Interpretar o liquor;Antibiótico empírico por idade;Quando pedir tomografia antes da punção;Quimioprofilaxia de contatos;Encefalite herpética
cm.dem|Avaliação geriátrica ampla;Diferenciar demência, delirium e depressão;Tipos de demência e causas reversíveis;Quedas, polifarmácia e fragilidade
cm.hiv|Diagnóstico e início da terapia;Profilaxias por contagem de CD4;Oportunistas do pulmão e do sistema nervoso;Profilaxia pré e pós-exposição
cm.sep|Reconhecer sepse e choque séptico;Medidas da primeira hora;Volume, vasopressor e metas;Diferenciar os tipos de choque pela hemodinâmica
cm.arb|Classificar dengue nos grupos A, B, C e D;Hidratação de cada grupo;Sinais de alarme e fase crítica;Diferenciar dengue, zika e chikungunya;Febre amarela
cm.trop|Malária: diagnóstico e tratamento por espécie;Leishmaniose visceral e tegumentar;Leptospirose e forma grave;Doença de Chagas aguda e crônica;Esquistossomose e parasitoses
cm.inf|Cistite, pielonefrite e bacteriúria assintomática;Critérios e agentes da endocardite;Erisipela, celulite e infecção necrosante;Escolha e duração do antibiótico
cm.han|Formas clínicas e classificação operacional;Tratamento e reações hansênicas;Lesões elementares;Câncer de pele e sinais de melanoma;Psoríase, eczemas e farmacodermias
cm.tox|Reconhecer as toxíndromes;Antídotos mais cobrados;Diferenciar acidentes por serpentes;Escorpião e aranhas;Quando indicar soro
cm.psi|Depressão e transtorno bipolar;Esquizofrenia e efeitos dos antipsicóticos;Ansiedade e pânico;Risco de suicídio;Abstinência de álcool e delirium tremens
cir.atls|Sequência ABCDE e prioridades;Indicações de via aérea definitiva;Lesões com risco imediato de morte;Reposição inicial;Exames complementares e reavaliação
cir.ttor|Pneumotórax hipertensivo e aberto;Hemotórax maciço e indicação de toracotomia;Tamponamento cardíaco;Tórax instável e contusão pulmonar;Lesão de aorta
cir.tabd|Conduta pela estabilidade hemodinâmica;Papel do FAST e da tomografia;Trauma contuso e penetrante;Tratamento não operatório de baço e fígado;Fratura de pelve e controle do sangramento
cir.tce|Escala de Glasgow e classificação;Diferenciar hematoma epidural e subdural;Evitar lesão secundária;Indicação de tomografia;Choque neurogênico e medular
cir.quei|Calcular a superfície queimada;Classificar a profundidade;Reposição volêmica nas primeiras 24 horas;Lesão por inalação;Quando transferir para centro de queimados
cir.choq|Classes de hemorragia;Transfusão maciça e ácido tranexâmico;Controle de danos;Tríade letal
cir.apen|Quadro clínico e sinais do exame físico;Escore de Alvarado;Exame de imagem por perfil;Tratamento da forma simples e complicada
cir.bil|Diferenciar cólica, colecistite, coledocolitíase e colangite;Critérios de gravidade;Quando operar e quando drenar;Exame de escolha para cada hipótese;Lesões da via biliar
cir.panc|Critérios de diagnóstico e gravidade;Reposição, analgesia e nutrição;Quando pedir tomografia;Coleções e necrose infectada;Pancreatite crônica
cir.obst|Diferenciar obstrução alta e baixa;Causas mais comuns;Sinais de sofrimento de alça;Volvo e pseudo-obstrução;Quando operar
cir.perf|Úlcera perfurada e pneumoperitônio;Isquemia mesentérica aguda;Colite isquêmica;Exame de imagem e momento da cirurgia
cir.divt|Classificação de Hinchey;Tratamento por estágio;Quando indicar cirurgia eletiva;Fístulas e outras complicações;Colonoscopia após o episódio
cir.hern|Anatomia do canal inguinal;Diferenciar direta, indireta e femoral;Classificação de Nyhus;Encarcerada ou estrangulada;Técnicas de correção
cir.hda|Estabilização inicial;Úlcera: classificação de Forrest;Varizes: droga, antibiótico e endoscopia;Investigar hemorragia digestiva baixa;Quando operar
cir.ccr|Rastreamento por risco;Diferença clínica entre cólon direito e esquerdo;Estadiamento e papel do CEA;Tratamento do tumor de reto;Síndromes hereditárias e pólipos
cir.cag|Fatores de risco e tipos de Lauren;Estadiamento do câncer gástrico;Tipo de gastrectomia;Diferenciar adenocarcinoma e carcinoma escamoso do esôfago;Acalásia
cir.hpb|Lesões hepáticas benignas;Carcinoma hepatocelular: rastreio e diagnóstico;Câncer de pâncreas e icterícia indolor;Cistos do pâncreas
cir.proc|Hemorroidas por grau;Fissura anal;Abscesso e fístula;Diagnóstico diferencial da dor e do sangramento anal
cir.preo|Risco cirúrgico e exames realmente necessários;Manejo das medicações de uso contínuo;Antibioticoprofilaxia e tromboprofilaxia;Causas de febre no pós-operatório;Complicações da ferida e da anastomose
cir.nutr|Fases da resposta metabólica ao trauma;Avaliação nutricional;Indicar via enteral ou parenteral;Síndrome de realimentação
cir.bar|Critérios de indicação;Diferenças entre as técnicas;Complicações precoces;Deficiências nutricionais e hérnia interna
cir.nod|Investigar nódulo de tireoide;Tipos de câncer de tireoide;Diagnóstico diferencial das massas cervicais;Complicações da tireoidectomia
cir.vas|Isquemia aguda e crônica de membro;Aneurisma de aorta: rastreio e indicação;Dissecção de aorta;Insuficiência venosa e úlceras;Pé diabético
cir.uro|Litíase: imagem e tratamento por tamanho;Hiperplasia e câncer de próstata;Escroto agudo;Tumores de rim e bexiga;Trauma urológico
cir.cped|Estenose hipertrófica do piloro;Invaginação intestinal;Hérnias e fimose na infância;Atresia de esôfago e malformações;Megacólon congênito
cir.orto|Fraturas mais cobradas e lesões associadas;Fratura exposta;Síndrome compartimental;Quadril na infância;Lombalgia e sinais de alarme
cir.ctx|Derrame pleural e drenagem;Nódulo pulmonar;Câncer de pulmão;Massas do mediastino
cir.anes|Doses e intoxicação por anestésico local;Avaliação da via aérea;Bloqueios e suas complicações;Hipertermia maligna;Fios, suturas e acessos
ped.rean|Perguntas iniciais ao nascimento;Passos iniciais e minuto de ouro;Ventilação: quando e como;Compressão e adrenalina;Líquido meconial e prematuro
ped.ictn|Diferenciar fisiológica e patológica;Zonas de Kramer e dosagem de bilirrubina;Incompatibilidade ABO e Rh;Indicações de fototerapia;Icterícia tardia e colestase
ped.resn|Diferenciar taquipneia transitória, membrana hialina e aspiração;Padrões da radiografia;Tratamento de cada quadro;Hipertensão pulmonar persistente
ped.sepn|Fatores de risco e agentes da sepse neonatal;Sífilis congênita: avaliação e tratamento;Toxoplasmose, rubéola e citomegalovírus;Exposição vertical ao HIV e à hepatite B
ped.tria|Teste do pezinho: momento e doenças;Teste do coraçãozinho;Teste do olhinho e da orelhinha;Conduta no resultado alterado
ped.alei|Técnica e problemas da mama;Contraindicações reais;Composição e armazenamento do leite;Introdução alimentar;Suplementação de ferro e vitamina D
ped.cres|Ganho de peso, estatura e perímetro cefálico esperados;Interpretar curvas e escore z;Causas de baixa estatura;Estágios de Tanner;Puberdade precoce e atrasada
ped.dese|Marcos por idade;Sinais de alerta;Reflexos primitivos;Autismo e TDAH
ped.imun|Calendário vacinal por idade;Vacinas vivas e contraindicações;Atraso vacinal;Eventos adversos e conduta;Situações especiais
ped.ivas|Otite média: critérios e antibiótico;Faringite estreptocócica;Rinossinusite e complicações;Crupe, epiglotite e corpo estranho
ped.bva|Quadro típico e agente;Critérios de internação;Tratamento de suporte e o que não fazer;Profilaxia do vírus sincicial
ped.pnep|Frequência respiratória por idade;Sinais de gravidade e internação;Agentes por faixa etária;Antibiótico de escolha;Derrame pleural
ped.asmp|Diagnóstico no lactente e na criança;Etapas do controle por idade;Classificar e tratar a crise;Técnica inalatória
ped.diar|Avaliar o grau de desidratação;Planos A, B e C;Soro oral, zinco e alimentação;Quando usar antibiótico;Síndrome hemolítico-urêmica
ped.exan|Sinal típico de cada doença;Período de transmissão;Profilaxia de contatos;Complicações
ped.kaw|Critérios de Kawasaki;Tratamento e risco coronariano;Critérios de Jones;Profilaxia secundária da febre reumática
ped.card|Diferenciar cianóticas e acianóticas;Achado típico de cada cardiopatia;Quando usar prostaglandina;Crise hipoxêmica
ped.nut|Formas de desnutrição grave;Fases do tratamento e realimentação;Anemia ferropriva: prevenção e tratamento;Raquitismo e outras carências
ped.nefp|Diferenciar nefrite e nefrose;Glomerulonefrite pós-estreptocócica;Infecção urinária: coleta e tratamento;Refluxo e investigação por imagem
ped.conv|Diferenciar convulsão febril simples e complexa;Quando fazer punção lombar;Estado de mal na criança;Síndromes epilépticas da infância
ped.pals|Reconhecer insuficiência respiratória e choque;Parada na criança: compressão e doses;Taquicardia e bradicardia;Anafilaxia;Engasgo
ped.mtra|Sinais de violência física e sexual;Notificação e proteção;Trauma craniano não acidental;Prevenção de acidentes por idade;Ingestão acidental
ped.endp|Diabetes tipo 1 e cetoacidose na criança;Hipotireoidismo congênito;Hiperplasia adrenal congênita;Síndromes de Down e Turner
ped.oncp|Leucemia na criança;Tumores abdominais: Wilms e neuroblastoma;Púrpura trombocitopênica imune;Doença falciforme na infância
go.pren|Rotina de exames por trimestre;Idade gestacional e data provável do parto;Suplementação e vacinas;Isoimunização Rh;Sinais de alerta
go.dheg|Classificar as síndromes hipertensivas;Critérios de gravidade;Sulfato de magnésio e intoxicação;Anti-hipertensivo na crise;Momento do parto e prevenção
go.dmg|Critérios de diagnóstico por época;Metas de glicemia;Dieta, exercício e insulina;Repercussões no feto;Reavaliação no pós-parto
go.sg1|Classificar o abortamento;Conduta em cada tipo;Gravidez ectópica: diagnóstico e opções;Doença trofoblástica e seguimento
go.sg2|Diferenciar placenta prévia e descolamento;Conduta conforme mãe e feto;Rotura uterina;Vasa prévia;Acretismo placentário
go.hpp|Prevenção na terceira fase;Os quatro T;Sequência de drogas;Balão, suturas e histerectomia;Índice de choque
go.part|Fases do parto e partograma;Distocias e conduta;Mecanismo do parto e variedades de posição;Indução e escore de Bishop;Fórcipe, cesárea e distocia de ombro
go.prem|Diagnosticar trabalho de parto prematuro;Corticoide, tocólise e neuroproteção;Prevenção com progesterona e cerclagem;Rotura de membranas por idade gestacional;Corioamnionite
go.infg|Sífilis na gestação: tratamento adequado;Toxoplasmose;HIV e via de parto;Estreptococo do grupo B;Infecção urinária na gestação
go.vit|Interpretar a cardiotocografia;Perfil biofísico fetal;Restrição de crescimento e Doppler;Alterações do líquido amniótico
go.gem|Corionicidade e amnionicidade;Transfusão feto-fetal;Via de parto na gemelaridade;Apresentações anômalas
go.puer|Evolução normal do puerpério;Infecção puerperal;Mastite e abscesso;Transtornos psíquicos do puerpério
go.sua|Classificação PALM-COEIN;Investigação por idade;Miomas: tipo e tratamento;Tratar o sangramento agudo;Pólipos e adenomiose
go.amen|Roteiro da amenorreia primária;Roteiro da amenorreia secundária;Critérios e tratamento da SOP;Hiperprolactinemia e falência ovariana
go.endo|Quadro clínico e exame físico;Exame de imagem de escolha;Tratamento clínico e cirúrgico;Diagnóstico diferencial da dor pélvica
go.cont|Critérios de elegibilidade;Métodos de longa duração;Contracepção de emergência;Escolha no puerpério e nas comorbidades;Requisitos legais da esterilização
go.clim|Diagnóstico clínico;Terapia hormonal: indicações e contraindicações;Alternativas não hormonais;Osteoporose: rastreio e tratamento
go.vulv|Diferenciar vaginose, candidíase e tricomoníase;Cervicites;Úlceras genitais;Tratar parceria e notificar;Abordagem sindrômica
go.dip|Critérios de diagnóstico;Tratamento ambulatorial e hospitalar;Indicações de internação;Abscesso tubo-ovariano
go.colo|Diretriz de rastreamento vigente;Conduta por resultado do exame;Colposcopia e lesões precursoras;Estadiamento e tratamento;Vacina contra HPV
go.mama|Rastreamento por risco;Conduta por BI-RADS;Nódulos benignos;Fluxo papilar;Tipos, estadiamento e tratamento do câncer
go.endom|Sangramento pós-menopausa;Fatores de risco do câncer de endométrio;Massa anexial: sinais de malignidade;Tumores de ovário e marcadores
go.uro-g|Diferenciar incontinência de esforço e de urgência;Quando pedir estudo urodinâmico;Tratamento de cada tipo;Prolapsos e POP-Q
go.infe|Quando iniciar a investigação;Exames básicos do casal;Fatores ovariano, tubário e masculino;Opções de tratamento
go.viol|Atendimento inicial e acolhimento;Profilaxias e prazos;Contracepção de emergência;Notificação;Interrupção legal da gestação
prev.sus|Princípios doutrinários e organizativos;Leis 8.080 e 8.142;Controle social: conselhos e conferências;Marcos históricos;Regionalização e Decreto 7.508
prev.gest|Blocos e fontes de financiamento;Responsabilidade de cada esfera;Pactos e instrumentos de gestão;Saúde suplementar
prev.aps|Atributos essenciais e derivados;Política Nacional de Atenção Básica;Composição e atribuições da equipe;Territorialização;Equipe multiprofissional
prev.mfc|Método clínico centrado na pessoa;Genograma e ecomapa;Projeto terapêutico singular;Registro orientado por problemas;Visita domiciliar
prev.estu|Diferenciar os desenhos;Vantagens e limites de cada um;Vieses e fatores de confusão;Ensaio clínico: randomização e cegamento;Revisão sistemática
prev.asso|Risco relativo e odds ratio;Redução absoluta, relativa e NNT;Risco atribuível;Interpretar intervalo de confiança
prev.diag|Sensibilidade e especificidade;Valores preditivos e prevalência;Razão de verossimilhança;Curva ROC;Testes em série e em paralelo
prev.indi|Mortalidade infantil e seus componentes;Mortalidade materna;Incidência, prevalência e letalidade;Swaroop-Uemura e curvas de Nelson Moraes;Sistemas de informação
prev.vigi|Lista de notificação compulsória;Notificação imediata e semanal;Investigação de surto;Diferenciar endemia, epidemia e pandemia;Tipos de vigilância
prev.bioe|Medidas de tendência e dispersão;Erro tipo I e tipo II;Valor de p e intervalo de confiança;Escolha do teste estatístico;Amostragem
prev.mbe|Níveis de evidência e grau de recomendação;Formular pergunta PICO;Ler metanálise e gráfico de floresta;Aplicar o resultado ao paciente
prev.nivp|Prevenção primária, secundária, terciária e quaternária;Critérios para rastrear uma doença;Rastreamentos recomendados por idade;Vieses do rastreamento
prev.trans|Fases da transição demográfica;Pirâmide etária;Transição epidemiológica no Brasil;Carga de doença
prev.etic|Sigilo e quando pode ser quebrado;Autonomia, recusa e consentimento;Atendimento ao adolescente;Terminalidade e cuidados paliativos;Relação com colegas e publicidade
prev.obit|Quem preenche em cada situação;Ordem das causas de morte;Morte por causa externa;Óbito fetal;Morte sem assistência
prev.trab|Nexo e comunicação de acidente de trabalho;Classificação de Schilling;Pneumoconioses;LER/DORT e perda auditiva;Intoxicações ocupacionais
prev.raps|Componentes da rede e tipos de CAPS;Reforma psiquiátrica;Internação voluntária, involuntária e compulsória;Redução de danos
prev.poli|Determinantes sociais e equidade;População negra e indígena;População LGBT e em situação de rua;Saúde do homem, da mulher e do idoso`;
  const GUIA = Object.fromEntries(RAW.split('\n').map(l => { const i = l.indexOf('|'); return [l.slice(0, i), l.slice(i + 1).split(';')]; }));
  if (typeof module !== 'undefined' && module.exports) module.exports = GUIA; else root.GUIA = GUIA;
})(typeof window !== 'undefined' ? window : globalThis);
