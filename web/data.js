/* Conteúdo base: áreas, temas, bancas e material inicial. */
(function (root) {
  'use strict';

  const AREAS = [
    { id: 'CM', name: 'Clínica Médica' },
    { id: 'CIR', name: 'Cirurgia' },
    { id: 'PED', name: 'Pediatria' },
    { id: 'GO', name: 'Ginecologia e Obstetrícia' },
    { id: 'PREV', name: 'Medicina Preventiva' }
  ];

  const BOARDS = [
    ['enare', 'ENARE', 'Nacional'], ['enamed', 'ENAMED', 'Nacional'],
    ['usp-sp', 'USP-SP', 'SP'], ['usp-rp', 'USP Ribeirão Preto', 'SP'], ['unicamp', 'UNICAMP', 'SP'], ['unifesp', 'UNIFESP', 'SP'],
    ['sus-sp', 'SUS-SP', 'SP'], ['scmsp', 'Santa Casa de São Paulo', 'SP'], ['hiae', 'Albert Einstein', 'SP'], ['hsl', 'Sírio-Libanês', 'SP'],
    ['famerp', 'FAMERP', 'SP'], ['famema', 'FAMEMA', 'SP'], ['iamspe', 'IAMSPE', 'SP'], ['unitau', 'UNITAU', 'SP'], ['unesp', 'UNESP Botucatu', 'SP'],
    ['psu-mg', 'PSU-MG', 'MG'], ['ipsemg', 'IPSEMG', 'MG'], ['scmbh', 'Santa Casa de BH', 'MG'],
    ['ufrj', 'UFRJ', 'RJ'], ['uerj', 'UERJ', 'RJ'], ['uff', 'UFF', 'RJ'], ['ses-rj', 'SES-RJ', 'RJ'],
    ['es', 'Espírito Santo', 'ES'],
    ['amrigs', 'AMRIGS', 'RS'], ['hcpa', 'HCPA', 'RS'], ['amp', 'AMP', 'PR'], ['ufpr', 'UFPR', 'PR'], ['ses-sc', 'Santa Catarina', 'SC'],
    ['sus-ba', 'SUS-BA', 'BA'], ['ses-pe', 'SES-PE', 'PE'], ['surce', 'SURCE', 'CE'], ['huol', 'UFRN (HUOL)', 'RN'], ['ses-ma', 'Maranhão', 'MA'],
    ['ses-df', 'SES-DF', 'DF'], ['ses-go', 'SES-GO', 'GO'], ['ufg', 'UFG', 'GO'], ['ufms', 'UFMS', 'MS'], ['ufmt', 'UFMT', 'MT'],
    ['psu-pa', 'Pará', 'PA'], ['uepa', 'UEPA', 'PA'], ['ufpa', 'UFPA', 'PA'], ['am', 'Amazonas', 'AM']
  ].map(([id, name, uf]) => ({ id, name, uf }));

  /* Quanto cada área ocupa nas provas de acesso direto de 2022 a 2026, em %, na ordem de AREAS (CM, CIR, PED, GO, PREV).
     Fonte: levantamento do MedAlvo com 10.018 questões de 20 instituições, calculado em 23/12/2026. */
  const REF = {
    url: 'https://medalvo.com.br/blog/o-que-mais-cai-nas-provas-de-residencia/', total: 10018, avg: [31.2, 17.7, 17.1, 19.5, 14.5],
    boards: {
      amrigs: [35.1, 16.9, 16.7, 18.5, 12.8], amp: [33.8, 18.7, 13.2, 19.8, 14.5], enare: [36.2, 15.8, 14.0, 19.2, 14.8], famema: [38.1, 15.9, 15.3, 17.1, 13.5],
      famerp: [28.8, 15.9, 19.1, 21.2, 15.1], hcpa: [34.1, 15.4, 17.5, 21.6, 11.4], iamspe: [28.3, 16.0, 19.3, 22.5, 13.9], ipsemg: [23.8, 17.8, 18.1, 20.6, 19.6],
      'ses-df': [28.0, 19.7, 18.3, 20.7, 13.3], 'ses-go': [35.4, 20.0, 13.1, 15.9, 15.7], 'ses-pe': [27.1, 17.8, 19.4, 19.6, 16.1], 'ses-rj': [29.8, 20.5, 12.6, 21.5, 15.6],
      'sus-sp': [30.6, 15.5, 18.0, 20.2, 15.7], uepa: [29.2, 16.9, 19.7, 21.1, 13.1], uerj: [33.3, 24.1, 16.4, 17.8, 8.3], ufpa: [30.8, 19.0, 17.7, 18.8, 13.7],
      unicamp: [27.9, 19.6, 16.2, 17.6, 18.6], unifesp: [32.4, 17.8, 16.4, 18.3, 15.1], unitau: [27.8, 16.2, 18.8, 19.3, 18.0], 'usp-sp': [29.8, 18.0, 17.8, 19.3, 15.0]
    }
  };

  /* id | nome | relevância inicial 1-3 | palavras-chave para reconhecer o tema em provas importadas */
  const RAW = {
    CM: `has|Hipertensão arterial|3|hipertensao arterial sistemica,crise hipertensiva,emergencia hipertensiva,anti hipertensivo,hipertensao resistente
ic|Insuficiência cardíaca|3|insuficiencia cardiaca,fracao de ejecao,sacubitril,edema agudo de pulmao,bnp
sca|Síndromes coronarianas|3|infarto agudo do miocardio,supradesnivelamento,supra de st,sindrome coronariana,angina,troponina,angioplastia
arr|Arritmias e fibrilação atrial|3|fibrilacao atrial,taquicardia ventricular,taquicardia supraventricular,flutter,bloqueio atrioventricular,cardioversao,cha2ds2
valv|Valvopatias|1|estenose aortica,estenose mitral,insuficiencia mitral,insuficiencia aortica,valvopatia
pcr|Parada cardiorrespiratória|2|parada cardiorrespiratoria,ressuscitacao cardiopulmonar,assistolia,atividade eletrica sem pulso,desfibrilacao
asma|Asma|2|asma,broncoespasmo,crise asmatica,formoterol
dpoc|DPOC|2|dpoc,doenca pulmonar obstrutiva cronica,enfisema,gold
pac|Pneumonia no adulto|3|pneumonia adquirida na comunidade,curb 65,pneumonia,derrame parapneumonico
tb|Tuberculose|3|tuberculose,bacilo de koch,rifampicina,isoniazida,baar,teste rapido molecular
tep|Tromboembolismo venoso|2|tromboembolismo pulmonar,embolia pulmonar,trombose venosa profunda,d dimero,wells
ira|Lesão renal aguda|2|lesao renal aguda,insuficiencia renal aguda,necrose tubular,nefrite intersticial
drc|Doença renal crônica|2|doenca renal cronica,hemodialise,taxa de filtracao glomerular,albuminuria
dhe|Distúrbios hidroeletrolíticos|3|hiponatremia,hipernatremia,hipercalemia,hipocalemia,hipercalcemia,hiperpotassemia
gaso|Distúrbios ácido-base|2|gasometria,acidose metabolica,alcalose metabolica,acidose respiratoria,anion gap
glom|Glomerulopatias|2|glomerulonefrite,sindrome nefrotica,sindrome nefritica,nefropatia por iga,nefropatia membranosa,glomeruloesclerose
dm|Diabetes mellitus|3|diabetes mellitus,metformina,hemoglobina glicada,insulina nph,insulinoterapia,isglt2
cad|Emergências hiperglicêmicas|2|cetoacidose diabetica,estado hiperosmolar,cetonemia,hipoglicemia
tir|Doenças da tireoide|2|hipotireoidismo,hipertireoidismo,graves,tireotoxicose,levotiroxina,hashimoto
adr|Adrenal e hipófise|1|insuficiencia adrenal,cushing,feocromocitoma,hiperaldosteronismo,prolactinoma,acromegalia
met|Obesidade e dislipidemia|1|dislipidemia,estatina,hipertrigliceridemia,obesidade,ldl
cir|Cirrose e complicações|3|cirrose,ascite,peritonite bacteriana espontanea,encefalopatia hepatica,sindrome hepatorrenal,child pugh
hep|Hepatites|2|hepatite b,hepatite c,hbsag,anti hbs,hepatite a,hepatite autoimune
dii|Doença inflamatória intestinal e diarreias|1|doenca de crohn,retocolite ulcerativa,doenca celiaca,diarreia cronica
drge|DRGE, dispepsia e úlcera|2|refluxo gastroesofagico,helicobacter pylori,ulcera peptica,dispepsia,barrett
ane|Anemias|3|anemia ferropriva,anemia megaloblastica,anemia falciforme,talassemia,ferritina,anemia hemolitica,reticulocitos
onco|Leucemias e linfomas|1|leucemia,linfoma,mieloma multiplo,neutropenia febril,reed sternberg
hemo|Hemostasia e transfusão|1|plaquetopenia,purpura trombocitopenica,hemofilia,transfusao,von willebrand
ar|Artrites|2|artrite reumatoide,gota,artrite septica,espondilite anquilosante,osteoartrite
les|Lúpus e colagenoses|2|lupus eritematoso,fan,esclerose sistemica,sjogren,vasculite,arterite de celulas gigantes
avc|AVC|3|acidente vascular cerebral,avc isquemico,trombolise,hemorragia subaracnoidea,nihss,alteplase
neu|Cefaleia e epilepsia|2|enxaqueca,migranea,cefaleia,epilepsia,estado de mal epileptico,parkinson
men|Meningites e encefalites|2|meningite,liquor,puncao lombar,meningococica,encefalite herpetica
dem|Geriatria e demências|2|demencia,alzheimer,delirium,idoso fragil,polifarmacia
hiv|HIV e oportunistas|3|hiv,antirretroviral,cd4,pneumocistose,neurotoxoplasmose,profilaxia pre exposicao,dolutegravir
sep|Sepse e choque|3|sepse,choque septico,noradrenalina,qsofa,lactato
arb|Dengue e arboviroses|3|dengue,chikungunya,zika,febre amarela,sinais de alarme,prova do laco
trop|Doenças tropicais|2|malaria,leptospirose,leishmaniose,doenca de chagas,esquistossomose,febre maculosa
inf|ITU, endocardite e pele|2|infeccao do trato urinario,pielonefrite,endocardite,celulite,erisipela,cistite
han|Hanseníase e dermatologia|2|hanseniase,melanoma,carcinoma basocelular,psoriase,farmacodermia,stevens johnson
tox|Intoxicações e animais peçonhentos|2|intoxicacao,ofidico,botropico,escorpi,organofosforado,carvao ativado,soro antiofidico
psi|Psiquiatria|3|depressao,esquizofrenia,transtorno bipolar,transtorno de ansiedade,abstinencia alcoolica,suicid,haloperidol,litio`,
    CIR: `atls|Atendimento inicial ao trauma|3|atls,politraumatizado,atendimento inicial,colar cervical,via aerea definitiva,colisao
ttor|Trauma torácico|3|pneumotorax,hemotorax,tamponamento cardiaco,torax instavel,drenagem de torax,contusao pulmonar
tabd|Trauma abdominal e pélvico|3|trauma abdominal,fast,laparotomia exploradora,lesao esplenica,trauma pelvico,ferimento por arma branca,ferimento por arma de fogo
tce|Trauma cranioencefálico e raquimedular|2|traumatismo cranioencefalico,glasgow,hematoma extradural,hematoma subdural,trauma raquimedular,hipertensao intracraniana
quei|Queimaduras|2|queimadura,superficie corporal queimada,parkland,escarotomia,lesao inalatoria
choq|Choque hemorrágico|2|choque hemorragico,choque hipovolemico,transfusao macica,acido tranexamico no trauma
apen|Apendicite|3|apendicite,alvarado,blumberg,fossa iliaca direita,apendicectomia
bil|Vias biliares|3|colecistite,coledocolitiase,colangite,colelitiase,murphy,colecistectomia,cpre
panc|Pancreatites|2|pancreatite,amilase,lipase,pseudocisto,necrose pancreatica
obst|Obstrução intestinal|2|obstrucao intestinal,volvo,brida,ileo biliar,distensao abdominal,niveis hidroaereos
perf|Abdome agudo perfurativo e vascular|2|pneumoperitonio,ulcera perfurada,isquemia mesenterica,abdome agudo
divt|Diverticulite e doença diverticular|2|diverticulite,doenca diverticular,hinchey
hern|Hérnias|3|hernia inguinal,hernia femoral,hernia umbilical,lichtenstein,vasos epigastricos,hernia incisional
hda|Hemorragia digestiva|3|hemorragia digestiva,hematemese,melena,varizes esofagicas,forrest,enterorragia,terlipressina
ccr|Câncer colorretal|2|cancer colorretal,adenocarcinoma de colon,colonoscopia,polipo,neoplasia de reto,retossigmoide
cag|Câncer gástrico e de esôfago|2|cancer gastrico,adenocarcinoma gastrico,cancer de esofago,acalasia,gastrectomia,disfagia
hpb|Tumores de fígado e pâncreas|1|carcinoma hepatocelular,cancer de pancreas,hemangioma hepatico,colangiocarcinoma,courvoisier
proc|Doenças orificiais|2|hemorroida,fissura anal,abscesso perianal,fistula perianal,anorretal
preo|Pré e pós-operatório|3|pre operatorio,risco cirurgico,jejum,pos operatorio,deiscencia,antibioticoprofilaxia,fistula anastomotica
nutr|Resposta ao trauma e nutrição|1|resposta metabolica,nutricao parenteral,nutricao enteral,realimentacao,cicatrizacao
bar|Cirurgia bariátrica|1|bariatrica,bypass gastrico,gastrectomia vertical
nod|Cirurgia de cabeça e pescoço|2|nodulo tireoidiano,nodulo de tireoide,bethesda,tireoidectomia,hipoparatireoidismo,massa cervical
vas|Cirurgia vascular|2|aneurisma de aorta,obstrucao arterial aguda,claudicacao,indice tornozelo braquial,disseccao de aorta,insuficiencia venosa
uro|Urologia|2|litiase urinaria,nefrolitiase,colica renal,hiperplasia prostatica,cancer de prostata,torcao testicular,psa
cped|Cirurgia pediátrica|2|estenose hipertrofica de piloro,invaginacao intestinal,atresia de esofago,hirschsprung,criptorquidia,gastrosquise
orto|Ortopedia|1|fratura,luxacao,sindrome compartimental,osteomielite,fratura exposta
ctx|Cirurgia torácica|1|nodulo pulmonar,cancer de pulmao,empiema,mediastino
anes|Anestesia e pequenos procedimentos|2|lidocaina,anestesico local,intubacao orotraqueal,hipertermia maligna,sequencia rapida,sutura,cricotireoidostomia`,
    PED: `rean|Reanimação neonatal|3|reanimacao neonatal,sala de parto,ventilacao com pressao positiva,liquido amniotico meconial,apgar
ictn|Icterícia neonatal|3|ictericia neonatal,bilirrubina indireta,fototerapia,incompatibilidade abo,atresia de vias biliares,kramer
resn|Desconforto respiratório neonatal|2|taquipneia transitoria,membrana hialina,sindrome do desconforto respiratorio,surfactante,aspiracao meconial
sepn|Infecções neonatais e congênitas|3|sepse neonatal,sifilis congenita,toxoplasmose congenita,rubeola congenita,citomegalovirus congenito,estreptococo do grupo b
tria|Triagem neonatal|2|teste do pezinho,triagem neonatal,teste do coracaozinho,teste do olhinho,fenilcetonuria,teste da orelhinha
alei|Aleitamento e alimentação|3|aleitamento materno,leite materno,alimentacao complementar,introducao alimentar,amamentacao,ordenha
cres|Crescimento e puberdade|3|baixa estatura,puberdade precoce,telarca,idade ossea,velocidade de crescimento,tanner,escore z
dese|Desenvolvimento infantil|3|marcos do desenvolvimento,desenvolvimento neuropsicomotor,autismo,sorriso social,transtorno do espectro autista
imun|Imunizações|3|vacina,calendario vacinal,imunizacao,triplice viral,pentavalente,bcg,vacinacao
ivas|Infecções de vias aéreas superiores|2|otite media aguda,faringoamigdalite,sinusite,rinossinusite,laringite,crupe,epiglotite
bva|Bronquiolite|3|bronquiolite,virus sincicial respiratorio,sibilancia,lactente chiador
pnep|Pneumonia na infância|2|pneumonia na infancia,tiragem subcostal,coqueluche,derrame pleural na crianca
asmp|Asma na infância|2|asma na infancia,crise de asma,escolar com sibilos
diar|Diarreia e desidratação|3|desidratacao,diarreia aguda,terapia de reidratacao oral,plano b,plano c,gastroenterite
exan|Doenças exantemáticas|3|exantema,sarampo,rubeola,escarlatina,eritema infeccioso,varicela,exantema subito,koplik
kaw|Kawasaki e febre reumática|2|kawasaki,febre reumatica,aneurisma coronariano,imunoglobulina,jones
card|Cardiopatias congênitas|2|tetralogia de fallot,comunicacao interventricular,cardiopatia congenita,coarctacao da aorta,canal arterial,transposicao das grandes
nut|Desnutrição, anemia e vitaminas|2|desnutricao,kwashiorkor,marasmo,sulfato ferroso profilatico,raquitismo,vitamina d
nefp|Nefrologia pediátrica|2|gnpe,glomerulonefrite pos estreptococica,refluxo vesicoureteral,infeccao urinaria na crianca,sindrome nefrotica na crianca
conv|Convulsão febril e neurologia|2|convulsao febril,crise febril,sindrome de west,meningite em lactente
pals|Emergências pediátricas|2|pals,bradicardia,anafilaxia,corpo estranho,engasgo,choque na crianca,intraossea
mtra|Maus-tratos e acidentes|2|maus tratos,violencia contra crianca,conselho tutelar,abuso,acidente domestico
endp|Endocrinologia e genética pediátrica|1|sindrome de down,turner,hiperplasia adrenal congenita,diabetes tipo 1,fibrose cistica
oncp|Hematologia e oncologia pediátrica|1|leucemia linfoblastica,wilms,neuroblastoma,retinoblastoma,crise falcemica`,
    GO: `pren|Pré-natal|3|pre natal,gestante assintomatica,altura uterina,acido folico,idade gestacional,isoimunizacao
dheg|Síndromes hipertensivas da gestação|3|pre eclampsia,eclampsia,sulfato de magnesio,hellp,hipertensao gestacional,metildopa
dmg|Diabetes na gestação|2|diabetes gestacional,totg,macrossomia
sg1|Sangramento da primeira metade|3|abortamento,gravidez ectopica,mola hidatiforme,doenca trofoblastica,aborto,beta hcg,metotrexato
sg2|Sangramento da segunda metade|3|placenta previa,descolamento prematuro,acretismo,rotura uterina,vasa previa,hipertonia uterina
hpp|Hemorragia pós-parto|3|hemorragia pos parto,atonia uterina,ocitocina,balao intrauterino,quarto periodo
part|Trabalho de parto e parto|3|partograma,trabalho de parto,periodo expulsivo,forceps,distocia,bishop,cesariana,episiotomia,mcroberts
prem|Prematuridade e rotura de membranas|3|parto prematuro,prematuridade,tocolise,betametasona,rotura prematura,amniorrexe,corioamnionite,nifedipina
infg|Infecções na gestação|3|sifilis na gestacao,toxoplasmose na gestacao,hiv na gestacao,penicilina benzatina,estreptococo,bacteriuria assintomatica
vit|Vitalidade fetal e crescimento|3|cardiotocografia,desaceleracao,doppler,perfil biofisico,restricao de crescimento,oligoamnio
gem|Gemelaridade e outras situações|1|gemelar,gestacao multipla,transfusao feto fetal,polidramnio
puer|Puerpério|2|puerperio,infeccao puerperal,endometrite,mastite,loquios
sua|Sangramento uterino anormal e miomas|3|sangramento uterino anormal,mioma,leiomioma,adenomiose,menorragia,histerectomia
amen|Amenorreia e SOP|2|amenorreia,ovarios policisticos,hirsutismo,hiperprolactinemia,anovulacao,rotterdam
endo|Endometriose e dor pélvica|2|endometriose,dismenorreia,dor pelvica cronica,dispareunia
cont|Contracepção|3|anticoncepcional,contracepcao,diu,dispositivo intrauterino,contraceptivo,implante subdermico,levonorgestrel
clim|Climatério e osteoporose|3|climaterio,menopausa,terapia hormonal,fogachos,osteoporose
vulv|Vulvovaginites e ISTs|3|vaginose bacteriana,candidiase,tricomoniase,corrimento,clue cells,cancro,herpes genital,sifilis
dip|Doença inflamatória pélvica|2|doenca inflamatoria pelvica,abscesso tubo ovariano,cervicite,mobilizacao do colo
colo|Câncer de colo e HPV|3|cancer de colo,colpocitologia,colposcopia,hpv,nic,papanicolau,asc us,lsil,hsil
mama|Doenças da mama|3|mamografia,cancer de mama,birads,bi rads,nodulo mamario,fibroadenoma,core biopsy
endom|Câncer de endométrio e ovário|2|cancer de endometrio,espessamento endometrial,cancer de ovario,massa anexial,ca 125,sangramento pos menopausa
uro-g|Uroginecologia|2|incontinencia urinaria,prolapso,urodinamica,bexiga hiperativa,assoalho pelvico
infe|Infertilidade|1|infertilidade,histerossalpingografia,espermograma,inducao da ovulacao
viol|Violência sexual|2|violencia sexual,estupro,profilaxia pos exposicao,contracepcao de emergencia`,
    PREV: `sus|SUS: princípios e legislação|3|sistema unico de saude,lei 8 080,lei 8080,lei 8 142,lei 8142,universalidade,equidade,descentralizacao,conferencia de saude
gest|Gestão e financiamento do SUS|2|financiamento,regionalizacao,bloco de custeio,comissao intergestores,conselho de saude,pacto pela saude
aps|Atenção Primária e Saúde da Família|3|atencao primaria,estrategia saude da familia,longitudinalidade,atencao basica,agente comunitario,pnab,coordenacao do cuidado
mfc|Medicina de família e abordagem centrada|2|centrado na pessoa,genograma,ecomapa,projeto terapeutico singular,clinica ampliada,apoio matricial
estu|Tipos de estudo epidemiológico|3|estudo de coorte,caso controle,ensaio clinico,estudo transversal,estudo ecologico,randomizado,vies
asso|Medidas de associação e impacto|3|risco relativo,odds ratio,razao de chances,risco atribuivel,numero necessario para tratar,nnt,intervalo de confianca
diag|Testes diagnósticos|3|sensibilidade,especificidade,valor preditivo,razao de verossimilhanca,curva roc,falso positivo
indi|Indicadores de saúde|3|mortalidade infantil,coeficiente de mortalidade,razao de mortalidade materna,incidencia,prevalencia,letalidade,swaroop
vigi|Vigilância e notificação|3|vigilancia epidemiologica,notificacao compulsoria,sinan,surto,epidemia,endemia,notificacao imediata
bioe|Bioestatística|2|valor de p,desvio padrao,mediana,teste t,amostra,hipotese nula,qui quadrado
mbe|Medicina baseada em evidências|2|metanalise,revisao sistematica,nivel de evidencia,forest plot,heterogeneidade
nivp|Níveis de prevenção e rastreamento|3|prevencao primaria,prevencao secundaria,prevencao terciaria,prevencao quaternaria,rastreamento,sobrediagnostico
trans|Transição demográfica e epidemiológica|1|transicao demografica,transicao epidemiologica,piramide etaria,envelhecimento populacional
etic|Ética médica e bioética|3|codigo de etica medica,sigilo,autonomia,testemunha de jeova,consentimento,conselho federal de medicina,cuidados paliativos
obit|Declaração de óbito|3|declaracao de obito,atestado de obito,causa basica,iml,servico de verificacao de obito
trab|Saúde do trabalhador|2|saude do trabalhador,doenca ocupacional,ler dort,silicose,acidente de trabalho,pair,cerest
raps|Saúde mental e redes de atenção|2|caps,rede de atencao psicossocial,reforma psiquiatrica,rede de atencao a saude,internacao compulsoria
poli|Políticas e populações específicas|2|populacao negra,saude indigena,populacao lgbt,populacao em situacao de rua,pnsipn,determinantes sociais`
  };

  const TOPICS = [];
  for (const area in RAW) {
    RAW[area].split('\n').forEach(l => {
      const [id, name, rel, kw] = l.split('|');
      TOPICS.push({ id: area.toLowerCase() + '.' + id, area, name, rel: +rel, kw: kw.split(',') });
    });
  }

  /* Material inicial, escrito para este app (não vem de nenhum curso). Marcado como "Inicial" nas telas. */
  const STARTER_CARDS = `cm.ic|Quais classes reduzem mortalidade na IC com fração de ejeção reduzida?|Os quatro pilares: inibidor da neprilisina/BRA (ou IECA/BRA), betabloqueador, antagonista mineralocorticoide e inibidor de SGLT2.
cm.sca|IAM com supra: qual a meta de tempo para angioplastia primária e quando preferir fibrinólise?|ICP em até 90 min do primeiro contato em hospital com hemodinâmica (até 120 min se transferência). Se não for possível em 120 min e não houver contraindicação, fibrinolítico em até 30 min.
cm.arr|O que compõe o CHA2DS2-VASc?|IC, Hipertensão, Idade ≥ 75 (2 pontos), Diabetes, AVC/AIT (2 pontos), doença Vascular, idade 65–74 e sexo feminino.
cm.pcr|Quais ritmos de parada são chocáveis?|Fibrilação ventricular e taquicardia ventricular sem pulso. Assistolia e AESP não são: RCP, adrenalina o quanto antes e busca da causa.
cm.pac|O que avalia o CURB-65?|Confusão, Ureia > 50 mg/dL, frequência Respiratória ≥ 30, PA sistólica < 90 ou diastólica ≤ 60 (Blood pressure) e idade ≥ 65.
cm.tb|Esquema básico de tuberculose no adulto|2 meses de RHZE (rifampicina, isoniazida, pirazinamida, etambutol) + 4 meses de RH.
cm.gaso|Como calcular a pCO2 esperada na acidose metabólica?|Fórmula de Winter: pCO2 = 1,5 × HCO3 + 8 (± 2). Se a medida for maior, há acidose respiratória associada; se menor, alcalose respiratória.
cm.dhe|Hipercalemia com alteração no ECG: qual a primeira medida?|Gluconato de cálcio EV, para estabilizar a membrana. Ele não baixa o potássio; depois vêm insulina com glicose, beta-2 agonista e medidas de eliminação.
cm.cad|O que conferir antes de iniciar insulina na cetoacidose?|O potássio. Se estiver baixo (abaixo de cerca de 3,3–3,5 mEq/L), repor antes de começar a insulina.
cm.dm|Critérios laboratoriais de diabetes|Jejum ≥ 126 mg/dL, 2 h pós-75 g ≥ 200 ou HbA1c ≥ 6,5%, com dois resultados alterados. Glicemia ao acaso ≥ 200 com sintomas clássicos fecha sozinha.
cm.sep|Medidas da primeira hora na sepse|Lactato, hemoculturas antes do antibiótico, antibiótico de amplo espectro, cristaloide 30 mL/kg se hipotensão ou lactato ≥ 4 e vasopressor (noradrenalina) para PAM ≥ 65.
cm.arb|Cite sinais de alarme da dengue|Dor abdominal intensa, vômitos persistentes, acúmulo de líquidos, hipotensão postural, hepatomegalia > 2 cm, sangramento de mucosa, letargia ou irritabilidade e aumento progressivo do hematócrito.
cm.avc|Trombólise no AVC isquêmico: janela clássica e limite de PA|Até 4,5 h do início dos sintomas, com PA abaixo de 185 × 110 mmHg antes da infusão.
cm.cir|Peritonite bacteriana espontânea: diagnóstico e tratamento|≥ 250 polimorfonucleares/mm³ no líquido ascítico. Cefalosporina de 3ª geração, com albumina para prevenir síndrome hepatorrenal.
cm.ane|Ferropriva ou doença crônica: o que diferencia?|Ferro baixo nas duas. Na ferropriva: ferritina baixa e TIBC alta. Na doença crônica: ferritina normal ou alta e TIBC normal ou baixa.
cm.han|Classificação operacional da hanseníase|Paucibacilar: até 5 lesões de pele e baciloscopia negativa. Multibacilar: mais de 5 lesões ou baciloscopia positiva.
cir.tce|TCE pela escala de Glasgow: gravidade e conduta-chave|Leve 13–15, moderado 9–12, grave ≤ 8. No grave, garantir via aérea definitiva.
cir.ttor|Pneumotórax hipertensivo: diagnóstico e conduta|Diagnóstico clínico, sem esperar radiografia. Descompressão imediata (no adulto, 4º–5º espaço intercostal, anterior à linha axilar média), seguida de drenagem em selo d'água.
cir.quei|Reposição volêmica no grande queimado|Fórmula de volume × peso × SCQ: 2 mL no ATLS 10 para adulto com queimadura térmica (4 mL no Parkland clássico). Metade nas primeiras 8 h a partir da queimadura. Ajustar pela diurese.
cir.choq|Choque hemorrágico classe III|Perda de 31–40% da volemia, com taquicardia, hipotensão, queda do débito urinário e alteração do nível de consciência. Precisa de sangue.
cir.bil|Tríade de Charcot e pêntade de Reynolds|Charcot: febre, icterícia e dor no hipocôndrio direito (colangite). Reynolds: Charcot + hipotensão + alteração do nível de consciência.
cir.panc|Como fechar o diagnóstico de pancreatite aguda?|Dois de três: dor típica, amilase ou lipase ≥ 3 vezes o limite superior e imagem compatível.
cir.hern|Hérnia inguinal direta ou indireta: qual a referência anatômica?|Os vasos epigástricos inferiores. Indireta: lateral a eles, pelo anel interno. Direta: medial, pelo trígono de Hesselbach.
cir.preo|Jejum pré-operatório mínimo|Líquidos claros 2 h, leite materno 4 h, refeição leve ou leite não humano 6 h, refeição gordurosa 8 h.
cir.hda|Hemorragia varicosa: três medidas além da estabilização|Vasoconstritor esplâncnico precoce (ex.: terlipressina), antibiótico profilático (ex.: ceftriaxona) e endoscopia com ligadura em até 12 h.
ped.rean|Quando iniciar ventilação com pressão positiva no recém-nascido?|Se houver apneia, respiração irregular ou FC < 100 após os passos iniciais, ainda no primeiro minuto de vida.
ped.ictn|Que característica torna a icterícia neonatal sempre suspeita?|Começar nas primeiras 24 horas. Pensar em hemólise (incompatibilidade Rh ou ABO). Bilirrubina direta aumentada também é sempre patológica.
ped.alei|Recomendação de aleitamento materno|Exclusivo até 6 meses e complementado até 2 anos ou mais.
ped.bva|Bronquiolite: agente principal e tratamento|Vírus sincicial respiratório. Suporte: oxigênio se necessário, hidratação e aspiração nasal. Sem broncodilatador ou corticoide de rotina.
ped.diar|Planos A, B e C de hidratação|A: sem desidratação, em casa com SRO. B: desidratação, SRO supervisionada na unidade por 4–6 h. C: desidratação grave, hidratação venosa.
ped.kaw|Doença de Kawasaki: tratamento e complicação temida|Imunoglobulina 2 g/kg, de preferência até o 10º dia, com AAS. A complicação é o aneurisma de coronária.
ped.kaw|Critérios maiores de Jones|Cardite, artrite, coreia de Sydenham, eritema marginado e nódulos subcutâneos.
ped.exan|Manchas de Koplik são típicas de qual doença?|Sarampo. Pontos brancos na mucosa jugal, pouco antes do exantema, em criança com febre, tosse, coriza e conjuntivite.
go.dheg|Definição de pré-eclâmpsia|PA ≥ 140 × 90 após 20 semanas com proteinúria ou, na ausência dela, disfunção de órgão-alvo ou uteroplacentária.
go.dheg|Antídoto do sulfato de magnésio e o que monitorar|Gluconato de cálcio. Monitorar reflexo patelar, frequência respiratória e diurese.
go.dmg|Pontos de corte do TOTG 75 g na gestação|Jejum 92, 1 h 180, 2 h 153 mg/dL. Um valor alterado já faz o diagnóstico de diabetes gestacional.
go.hpp|Os 4 T da hemorragia pós-parto|Tônus (atonia, a mais comum), Trauma, Tecido (restos) e Trombina (coagulopatia).
go.sg2|Descolamento de placenta ou placenta prévia?|DPP: dor, hipertonia, sangue escuro, sofrimento fetal. Prévia: sangramento vermelho vivo, indolor, recorrente, tônus normal; não fazer toque antes do ultrassom.
go.prem|Corticoide e sulfato de magnésio na prematuridade|Corticoide para maturação pulmonar entre 24 e 34 semanas. Sulfato para neuroproteção em parto iminente antes de 32 semanas.
go.amen|Critérios de Rotterdam para SOP|Dois de três: oligo ou anovulação, hiperandrogenismo clínico ou laboratorial e ovários policísticos ao ultrassom, excluídas outras causas.
go.vulv|Critérios de Amsel para vaginose bacteriana|Três de quatro: corrimento branco-acinzentado homogêneo, pH > 4,5, teste das aminas positivo e clue cells.
prev.diag|Sensibilidade e especificidade: fórmulas|Sensibilidade = VP / (VP + FN). Especificidade = VN / (VN + FP).
prev.diag|O que acontece com os valores preditivos quando a prevalência sobe?|O valor preditivo positivo sobe e o negativo cai. Sensibilidade e especificidade não mudam.
prev.asso|Como calcular o NNT?|NNT = 1 / redução absoluta de risco.
prev.estu|Coorte ou caso-controle: de onde cada um parte?|Coorte parte da exposição e mede risco relativo. Caso-controle parte do desfecho e mede odds ratio; é bom para doenças raras.
prev.sus|Princípios doutrinários do SUS|Universalidade, integralidade e equidade. Os organizativos incluem descentralização, regionalização, hierarquização e participação social.
prev.sus|Lei 8.080 ou Lei 8.142?|8.080/90: organização e funcionamento dos serviços. 8.142/90: participação da comunidade (conselhos e conferências) e transferências de recursos.
prev.aps|Atributos essenciais da Atenção Primária|Acesso de primeiro contato, longitudinalidade, integralidade e coordenação do cuidado.
prev.nivp|O que é prevenção quaternária?|Proteger a pessoa do excesso de intervenções médicas, como exames e tratamentos desnecessários.
prev.indi|Componentes da mortalidade infantil|Neonatal precoce: 0–6 dias. Neonatal tardia: 7–27 dias. Pós-neonatal: 28–364 dias.
prev.indi|Relação entre incidência e prevalência|Prevalência ≈ incidência × duração da doença. Um tratamento que prolonga a vida sem curar aumenta a prevalência.`
    .split('\n').map(l => { const [topic, front, back] = l.split('|'); return { topic, front, back }; });

  const STARTER_QUESTIONS = [
    ['cm.gaso', 'Homem de 34 anos com diabetes tipo 1 chega com vômitos e respiração profunda. Gasometria arterial: pH 7,18; HCO3 10 mEq/L; pCO2 23 mmHg. Qual é a interpretação correta?', ['Acidose metabólica com compensação respiratória adequada', 'Acidose metabólica com acidose respiratória associada', 'Acidose metabólica com alcalose respiratória associada', 'Alcalose respiratória com compensação metabólica'], 0, 'pH e HCO3 baixos indicam acidose metabólica. A pCO2 esperada é 1,5 × 10 + 8 = 23 (± 2). A medida é 23, então a compensação está adequada.'],
    ['cm.dhe', 'Mulher de 70 anos com doença renal crônica dialítica faltou a duas sessões e chega com fraqueza. ECG com ondas T apiculadas e QRS alargado. Potássio de 7,8 mEq/L. Qual é a primeira medida?', ['Resina de troca por via oral', 'Gluconato de cálcio endovenoso', 'Insulina regular com glicose', 'Furosemida endovenosa'], 1, 'Com alteração eletrocardiográfica, a prioridade é estabilizar a membrana do miócito com cálcio. Insulina com glicose vem em seguida, para deslocar o potássio, e a diálise remove.'],
    ['cm.cir', 'Homem de 58 anos com cirrose e ascite apresenta febre baixa e dor abdominal difusa. Paracentese: 420 polimorfonucleares/mm³, com cultura em andamento. Qual é a conduta?', ['Aguardar a cultura para definir o antibiótico', 'Iniciar diurético em dose alta', 'Iniciar cefalosporina de terceira geração e albumina', 'Indicar laparotomia exploradora'], 2, 'PMN ≥ 250/mm³ define peritonite bacteriana espontânea e autoriza tratar antes da cultura. A albumina reduz o risco de síndrome hepatorrenal.'],
    ['cm.ane', 'Mulher de 29 anos com menstruação volumosa e cansaço. Hb 9,2 g/dL, VCM 71 fL, RDW aumentado. Qual resultado confirma a hipótese mais provável?', ['Ferritina baixa', 'Ferritina alta com TIBC baixa', 'Hemoglobina A2 elevada', 'Vitamina B12 baixa'], 0, 'Anemia microcítica com RDW alto e perda menstrual sugere ferropriva. Ferritina baixa confirma. HbA2 elevada sugere betatalassemia, em geral com RDW normal.'],
    ['cir.ttor', 'Motociclista chega após colisão com dispneia intensa, hipotensão, turgência jugular, murmúrio abolido e timpanismo à direita. Qual é a conduta imediata?', ['Radiografia de tórax no leito', 'Descompressão torácica à direita', 'Pericardiocentese', 'Tomografia de tórax'], 1, 'O quadro é de pneumotórax hipertensivo, cujo diagnóstico é clínico. A descompressão não espera imagem e deve ser seguida de drenagem. No tamponamento, o murmúrio estaria presente.'],
    ['cir.bil', 'Mulher de 62 anos com febre, icterícia e dor no hipocôndrio direito. PA 84 × 50 mmHg e sonolência. Ultrassom com colédoco dilatado. Além de antibiótico e suporte, qual é a conduta?', ['Colecistectomia eletiva em seis semanas', 'Apenas antibiótico, com reavaliação em 72 horas', 'Drenagem urgente da via biliar', 'Colangiorressonância ambulatorial'], 2, 'É a pêntade de Reynolds: colangite aguda grave. O tratamento exige descompressão urgente da via biliar, de preferência por CPRE.'],
    ['cir.hern', 'Durante hernioplastia inguinal, o cirurgião identifica o saco herniário medial aos vasos epigástricos inferiores. Qual é o tipo de hérnia?', ['Indireta', 'Direta', 'Femoral', 'De Spiegel'], 1, 'Medial aos vasos epigástricos inferiores, pelo trígono de Hesselbach, é direta. A indireta é lateral e passa pelo anel inguinal interno.'],
    ['ped.rean', 'Recém-nascido de 39 semanas nasce em apneia e hipotônico. Após os passos iniciais, segue em apneia, com FC de 80 bpm. Qual é o próximo passo?', ['Massagem cardíaca', 'Adrenalina endovenosa', 'Ventilação com pressão positiva', 'Oxigênio inalatório e observação'], 2, 'Apneia ou FC < 100 após os passos iniciais indica VPP, ainda no primeiro minuto. A massagem só entra se a FC estiver < 60 após ventilação adequada.'],
    ['ped.ictn', 'Recém-nascido a termo apresenta icterícia com 14 horas de vida. A mãe é O positivo e o bebê, A positivo. Qual é a hipótese principal?', ['Icterícia fisiológica', 'Icterícia do leite materno', 'Doença hemolítica por incompatibilidade ABO', 'Atresia de vias biliares'], 2, 'Icterícia nas primeiras 24 h é patológica até prova em contrário. Mãe O com bebê A ou B sugere incompatibilidade ABO. Atresia cursa com bilirrubina direta e aparece mais tarde.'],
    ['ped.bva', 'Lactente de 4 meses com coriza há três dias evolui com tosse, sibilos e tiragem leve. SatO2 de 95%, aceitando bem as mamadas. Qual é a melhor conduta?', ['Corticoide oral por cinco dias', 'Antibiótico oral', 'Suporte com lavagem nasal, hidratação e orientação', 'Broncodilatador de horário'], 2, 'Bronquiolite viral aguda leve. O tratamento é de suporte. Corticoide, antibiótico e broncodilatador não são indicados de rotina.'],
    ['go.sg2', 'Gestante de 34 semanas, hipertensa, com dor abdominal súbita, útero endurecido e sangramento escuro em pequena quantidade. BCF de 100 bpm. Qual é o diagnóstico mais provável?', ['Placenta prévia', 'Descolamento prematuro de placenta', 'Rotura de vasa prévia', 'Trabalho de parto prematuro'], 1, 'Dor, hipertonia, sangue escuro e sofrimento fetal em gestante hipertensa apontam para DPP. O volume visível pode subestimar a perda.'],
    ['go.dheg', 'Gestante de 36 semanas com PA 170 × 112 mmHg, cefaleia intensa e escotomas. Além do anti-hipertensivo, qual medicação deve ser iniciada?', ['Diazepam', 'Fenitoína', 'Sulfato de magnésio', 'Furosemida'], 2, 'É pré-eclâmpsia com sinais de gravidade e iminência de eclâmpsia. O sulfato de magnésio previne a convulsão.'],
    ['go.hpp', 'Após parto vaginal, a paciente apresenta sangramento volumoso, com útero amolecido e acima da cicatriz umbilical. Qual é a causa mais provável?', ['Laceração de trajeto', 'Atonia uterina', 'Coagulopatia', 'Inversão uterina'], 1, 'Útero amolecido e subinvoluído indica atonia, a causa mais comum. A conduta começa com massagem uterina e uterotônicos.'],
    ['prev.diag', 'Um teste com sensibilidade de 90% e especificidade de 90% é aplicado em 1.000 pessoas, das quais 100 têm a doença. Qual é o valor preditivo positivo?', ['10%', '50%', '81%', '90%'], 1, 'Verdadeiros positivos: 90. Falsos positivos: 10% de 900 = 90. VPP = 90 / 180 = 50%.'],
    ['prev.asso', 'Em um ensaio clínico, o desfecho ocorreu em 10% do grupo controle e em 6% do grupo tratado. Qual é o NNT?', ['4', '10', '25', '40'], 2, 'Redução absoluta de risco = 10% − 6% = 4%. NNT = 1 / 0,04 = 25.'],
    ['prev.estu', 'Pesquisadores selecionam 200 pessoas com uma doença rara e 400 sem a doença, e investigam exposições passadas. Qual é o desenho e a medida de associação?', ['Coorte; risco relativo', 'Caso-controle; odds ratio', 'Transversal; razão de prevalência', 'Ensaio clínico; NNT'], 1, 'O estudo parte do desfecho e olha para a exposição passada: caso-controle, cuja medida é o odds ratio.'],
    ['cm.sca', 'Homem de 55 anos com dor torácica há 2 horas. ECG com supradesnivelamento de ST em DII, DIII e aVF. PA 88 × 60 mmHg, turgência jugular e pulmões limpos. Qual medicamento deve ser evitado?', ['Ácido acetilsalicílico', 'Nitrato', 'Heparina', 'Estatina'], 1, 'Infarto inferior com hipotensão, turgência jugular e pulmões limpos sugere acometimento do ventrículo direito. Nitrato reduz a pré-carga e pode agravar a hipotensão.'],
    ['cm.pac', 'Mulher de 72 anos com pneumonia está confusa, com FR de 32 irpm, PA 104 × 70 mmHg e ureia de 60 mg/dL. Qual é o escore CURB-65?', ['1', '2', '3', '4'], 3, 'Soma um ponto cada: confusão, ureia elevada, FR a partir de 30 e idade a partir de 65 anos. A pressão não pontua. Total de 4, com indicação de internação e avaliação para UTI.'],
    ['cm.avc', 'Homem de 66 anos com hemiparesia direita e afasia há 2 horas. Tomografia sem hemorragia, PA 200 × 115 mmHg, sem outra contraindicação à trombólise. Qual é a conduta?', ['Trombolisar sem tratar a pressão', 'Contraindicar a trombólise de forma definitiva', 'Reduzir a pressão para menos de 185 × 110 mmHg e então trombolisar', 'Iniciar anticoagulação plena'], 2, 'Pressão acima de 185 × 110 mmHg precisa ser reduzida antes do trombolítico. Se o controle for obtido dentro da janela, o tratamento pode ser feito.'],
    ['cm.tir', 'Mulher de 32 anos com perda de peso, palpitações, bócio difuso e exoftalmia. TSH suprimido e T4 livre elevado. Qual exame confirma a causa?', ['Anticorpo antirreceptor de TSH (TRAb)', 'Tireoglobulina', 'Calcitonina', 'T3 reverso'], 0, 'O quadro é de doença de Graves. O TRAb é o anticorpo que estimula o receptor de TSH e confirma a etiologia.'],
    ['cm.sep', 'Homem de 60 anos com choque séptico de foco pulmonar já recebeu antibiótico e 30 mL/kg de cristaloide. A pressão arterial média segue em 54 mmHg. Qual é o próximo passo?', ['Dopamina em dose renal', 'Noradrenalina', 'Dobutamina isolada', 'Bicarbonato de sódio'], 1, 'Com hipotensão persistente após volume, o vasopressor de primeira escolha é a noradrenalina, com alvo inicial de pressão média de 65 mmHg.'],
    ['cm.hiv', 'Homem de 35 anos com HIV e CD4 de 60 células/mm³ tem cefaleia e febre há duas semanas. Liquor com tinta da China positiva. Qual é o tratamento de indução preferencial?', ['Fluconazol isolado', 'Sulfadiazina e pirimetamina', 'Ceftriaxona e ampicilina', 'Anfotericina B e flucitosina'], 3, 'O achado é de meningite criptocócica. A indução usa anfotericina B, de preferência lipossomal, com flucitosina. A pressão intracraniana também precisa ser controlada.'],
    ['cir.atls', 'Vítima de colisão chega com Glasgow 7, respiração ruidosa e PA 130 × 80 mmHg. Qual é a prioridade?', ['Tomografia de crânio', 'Acesso venoso central', 'Via aérea definitiva com restrição da coluna cervical', 'Radiografia de tórax'], 2, 'Glasgow de 8 ou menos indica via aérea definitiva. Ela vem antes dos exames, mantendo a proteção da coluna cervical.'],
    ['cir.tabd', 'Pedestre atropelado segue com PA 80 × 50 mmHg após a reposição inicial. FAST com líquido livre no abdome. Qual é a conduta?', ['Laparotomia de emergência', 'Tomografia com contraste', 'Observação em UTI', 'Repetir o FAST em 6 horas'], 0, 'Trauma contuso com instabilidade e FAST positivo indica laparotomia. Tomografia é para o paciente estável.'],
    ['cir.apen', 'Gestante de 20 semanas com dor na fossa ilíaca direita, náuseas e febre baixa. Qual é o primeiro exame de imagem?', ['Tomografia com contraste', 'Ultrassonografia', 'Radiografia de abdome', 'Colonoscopia'], 1, 'Na gestante com suspeita de apendicite, a ultrassonografia vem primeiro. Se não for conclusiva, a ressonância é a opção seguinte.'],
    ['cir.hda', 'Homem com cirrose chega com hematêmese volumosa. Além de estabilizar, o que deve ser iniciado antes da endoscopia?', ['Betabloqueador', 'Vitamina K isolada', 'Ácido tranexâmico de rotina', 'Vasoconstritor esplâncnico e antibiótico profilático'], 3, 'Na suspeita de sangramento por varizes, terlipressina, octreotida ou somatostatina começa logo, junto com antibiótico profilático. O betabloqueador fica para a prevenção, não para o sangramento ativo.'],
    ['cir.obst', 'Homem de 78 anos, acamado, com distensão importante e parada de evacuação. Radiografia com imagem em grão de café. Sem peritonite. Qual é a conduta inicial?', ['Colectomia total de urgência', 'Laxante oral', 'Descompressão endoscópica', 'Alta com dieta líquida'], 2, 'A imagem é de volvo de sigmoide. Sem sinais de isquemia ou peritonite, a primeira medida é a descompressão endoscópica. A cirurgia é programada depois, pelo risco de recorrência.'],
    ['cir.quei', 'Adulto de 70 kg com queimadura de segundo grau em 30% da superfície corporal. Pela fórmula de Parkland, com 4 mL/kg por % queimado, quanto volume deve receber nas primeiras 8 horas após a queimadura?', ['2.100 mL', '4.200 mL', '6.300 mL', '8.400 mL'], 1, '4 × 70 × 30 = 8.400 mL em 24 horas. Metade, 4.200 mL, vai nas primeiras 8 horas, contadas a partir da queimadura. Protocolos mais recentes de trauma usam 2 mL/kg por %, então leia qual fórmula o enunciado pede.'],
    ['cir.cped', 'Lactente de 5 semanas com vômitos não biliosos em jato após as mamadas e massa palpável no epigástrio. Qual distúrbio é esperado?', ['Alcalose metabólica hipoclorêmica', 'Acidose metabólica com ânion gap aumentado', 'Acidose respiratória', 'Alcalose respiratória'], 0, 'O quadro é de estenose hipertrófica do piloro. A perda de ácido clorídrico pelos vômitos leva à alcalose metabólica hipoclorêmica, que deve ser corrigida antes da cirurgia.'],
    ['ped.kaw', 'Menino de 3 anos com febre há 6 dias, conjuntivite sem secreção, lábios fissurados, exantema, edema de mãos e linfonodo cervical aumentado. Qual é o tratamento?', ['Penicilina benzatina', 'Aciclovir', 'Imunoglobulina intravenosa e ácido acetilsalicílico', 'Apenas antitérmico'], 2, 'Os critérios são de doença de Kawasaki. A imunoglobulina, de preferência nos primeiros 10 dias, reduz o risco de aneurisma coronariano.'],
    ['ped.diar', 'Criança de 2 anos com diarreia está irritada, com olhos fundos, bebe avidamente e tem sinal da prega que desaparece lentamente. Qual é a conduta?', ['Orientar soro oral em casa e liberar', 'Soro oral na unidade de saúde, com reavaliação', 'Hidratação venosa rápida imediata', 'Suspender a alimentação por 24 horas'], 1, 'Há desidratação sem sinais de gravidade: plano B, com soro de reidratação oral no serviço e reavaliação. O plano C é para desidratação grave.'],
    ['ped.exan', 'Lactente de 10 meses teve febre alta por 3 dias, com bom estado geral. A febre cessou e surgiu exantema no tronco. Qual é o diagnóstico mais provável?', ['Sarampo', 'Escarlatina', 'Eritema infeccioso', 'Exantema súbito'], 3, 'Exantema que aparece quando a febre desaparece é típico do exantema súbito, causado principalmente pelo herpes-vírus humano 6.'],
    ['ped.alei', 'Puérpera de 10 dias sente dor ao amamentar e tem fissuras nos mamilos. O bebê abocanha só o bico. Qual é a principal medida?', ['Corrigir a pega e a posição', 'Suspender a amamentação', 'Trocar por fórmula', 'Usar bico de silicone de rotina'], 0, 'A causa mais comum de fissura é a pega inadequada. Corrigir a técnica trata a causa e mantém a amamentação.'],
    ['ped.dese', 'Qual das situações é um sinal de alerta para o desenvolvimento?', ['Lactente de 4 meses que não senta sem apoio', 'Lactente de 9 meses que não senta sem apoio', 'Lactente de 10 meses que não anda sozinho', 'Lactente de 6 meses que não faz pinça fina'], 1, 'Espera-se que o lactente sente sem apoio até os 9 meses. As outras situações ainda estão dentro do esperado para a idade.'],
    ['ped.conv', 'Criança de 18 meses com otite e 39 °C tem crise generalizada de 3 minutos, única, com recuperação completa. Vacinas em dia e sem sinais meníngeos. Qual é a conduta?', ['Fenobarbital contínuo', 'Eletroencefalograma de urgência', 'Tratar a causa da febre e orientar a família', 'Tomografia de crânio'], 2, 'É uma convulsão febril simples. Não exige eletroencefalograma, neuroimagem ou anticonvulsivante contínuo de rotina.'],
    ['ped.nefp', 'Menino de 4 anos com edema de face e membros, proteinúria intensa, albumina de 1,8 g/dL, pressão normal, sem hematúria e com complemento normal. Qual é a causa mais provável?', ['Glomerulonefrite pós-estreptocócica', 'Nefropatia por IgA', 'Nefrite lúpica', 'Doença por lesões mínimas'], 3, 'Síndrome nefrótica pura nessa idade é, na maioria das vezes, doença por lesões mínimas. O tratamento inicial é com corticoide.'],
    ['go.sg1', 'Mulher com atraso menstrual de 7 semanas tem dor abdominal intensa, PA 80 × 50 mmHg, beta-hCG positivo, útero vazio e líquido livre na pelve. Qual é a conduta?', ['Tratamento cirúrgico imediato', 'Metotrexato', 'Repetir o beta-hCG em 48 horas', 'Progesterona'], 0, 'Gravidez ectópica rota com instabilidade hemodinâmica exige cirurgia. Metotrexato é opção apenas para casos estáveis e selecionados.'],
    ['go.pren', 'Gestante de 28 semanas, Rh negativo, com parceiro Rh positivo e Coombs indireto negativo. Qual é a conduta?', ['Nenhuma até o parto', 'Transfusão intrauterina', 'Imunoglobulina anti-D', 'Interromper a gestação'], 2, 'Gestante Rh negativo não sensibilizada recebe imunoglobulina anti-D por volta de 28 semanas. A dose se repete após o parto se o bebê for Rh positivo.'],
    ['go.dmg', 'Gestante de 9 semanas tem glicemia de jejum de 98 mg/dL na primeira consulta. Como interpretar?', ['Normal', 'Diabetes gestacional', 'Diabetes prévio diagnosticado na gestação', 'Hipoglicemia'], 1, 'Na gestação, jejum entre 92 e 125 mg/dL define diabetes gestacional. A partir de 126 mg/dL, o diagnóstico é de diabetes prévio identificado na gestação.'],
    ['go.prem', 'Gestante de 29 semanas em trabalho de parto prematuro, com parto previsto para as próximas horas. Qual medicamento é usado para neuroproteção fetal?', ['Nifedipino', 'Progesterona', 'Ampicilina', 'Sulfato de magnésio'], 3, 'O sulfato de magnésio antes do parto muito prematuro reduz o risco de paralisia cerebral. O corticoide é indicado principalmente para a maturação pulmonar.'],
    ['go.vulv', 'Mulher de 27 anos com corrimento acinzentado de odor fétido. pH vaginal de 5,5 e clue cells na microscopia. Qual é o tratamento?', ['Metronidazol', 'Fluconazol', 'Aciclovir', 'Penicilina benzatina'], 0, 'Os achados são de vaginose bacteriana. O tratamento de escolha é metronidazol, e a parceria não é tratada de rotina.'],
    ['go.mama', 'Mulher de 52 anos com nódulo mamário de 2 cm, espiculado, classificado como BI-RADS 5. Qual é o próximo passo?', ['Repetir a mamografia em 6 meses', 'Biópsia por agulha grossa', 'Mastectomia sem biópsia', 'Seguimento anual'], 1, 'BI-RADS 5 é altamente sugestivo de malignidade e exige diagnóstico histológico antes do tratamento, em geral por agulha grossa.'],
    ['go.cont', 'Mulher de 28 anos com enxaqueca com aura quer iniciar contracepção. Qual método é contraindicado?', ['DIU de cobre', 'Implante de etonogestrel', 'Pílula combinada com estrogênio', 'DIU com levonorgestrel'], 2, 'Enxaqueca com aura aumenta o risco de AVC com o uso de estrogênio. É categoria 4 para métodos combinados.'],
    ['prev.sus', 'Qual norma trata da participação da comunidade na gestão do SUS e das transferências de recursos entre as esferas de governo?', ['Lei 8.080/1990', 'Lei 8.142/1990', 'Decreto 7.508/2011', 'Lei 9.656/1998'], 1, 'A Lei 8.142/1990 institui conselhos e conferências de saúde e trata das transferências intergovernamentais. A Lei 8.080 organiza as ações e os serviços.'],
    ['prev.nivp', 'Médica decide não pedir uma bateria de exames de rotina a um idoso assintomático, porque o risco de sobrediagnóstico supera o benefício. Qual é o nível de prevenção?', ['Primária', 'Secundária', 'Terciária', 'Quaternária'], 3, 'Prevenção quaternária é proteger a pessoa de intervenções médicas desnecessárias e de seus danos.'],
    ['prev.vigi', 'Médico atende criança com suspeita de sarampo. Quando deve notificar?', ['Imediatamente, em até 24 horas, já na suspeita', 'Somente após a sorologia', 'Uma vez por semana', 'Apenas se houver óbito'], 0, 'Sarampo é de notificação compulsória imediata, e a suspeita já basta. Esperar a confirmação atrasa o bloqueio vacinal.'],
    ['prev.obit', 'Homem atropelado morre no hospital 20 dias depois, por sepse decorrente do trauma. Quem emite a declaração de óbito?', ['O médico assistente', 'O diretor clínico', 'O Instituto Médico Legal', 'O Serviço de Verificação de Óbito'], 2, 'A causa básica é externa, mesmo com a morte tardia no hospital. Por isso, o corpo vai ao IML, que emite a declaração.'],
    ['prev.aps', 'Uma equipe acompanha as mesmas famílias há 12 anos, em diferentes problemas de saúde, com vínculo e confiança. Qual atributo da Atenção Primária está descrito?', ['Acesso de primeiro contato', 'Longitudinalidade', 'Coordenação do cuidado', 'Competência cultural'], 1, 'Longitudinalidade é o acompanhamento ao longo do tempo, com vínculo, independentemente do tipo de problema.'],
    ['prev.etic', 'Adolescente de 15 anos procura a unidade sozinha para falar de contracepção e pede sigilo. Mostra compreensão e não há sinal de violência ou risco. Qual é a conduta?', ['Recusar o atendimento sem os pais', 'Atender e avisar os pais depois', 'Atender, orientar e manter o sigilo', 'Encaminhar ao Conselho Tutelar'], 2, 'Adolescente com capacidade de compreensão tem direito a atendimento individual e sigilo. A quebra cabe quando há risco à própria pessoa ou a terceiros.'],
    ['prev.indi', 'Um município teve 1.000 nascidos vivos e 12 óbitos em menores de 1 ano, dos quais 8 antes de 28 dias de vida. Qual é a taxa de mortalidade neonatal por mil nascidos vivos?', ['4', '8', '12', '20'], 1, 'A neonatal conta óbitos de 0 a 27 dias: 8 em 1.000 nascidos vivos. Os 4 restantes formam o componente pós-neonatal, e a mortalidade infantil é 12.']
  ].map(([topic, stem, options, answer, explanation]) => ({ topic, stem, options, answer, explanation }));

  const SKILLS = [
    ['conceito', 'Não sabia o conteúdo'],
    ['diagnostico', 'Errei o diagnóstico'],
    ['exame', 'Interpretei mal o exame'],
    ['conduta', 'Sabia o quadro, errei a conduta'],
    ['leitura', 'Li com pressa ou desatenção']
  ].map(([id, name]) => ({ id, name }));

  /* Habilidades que uma questão pode exigir. O app sugere pelo texto e dá para corrigir em Editar. */
  const ABILITIES = [
    ['diagnostico', 'Reconhecer o quadro e fechar o diagnóstico'],
    ['exame', 'Interpretar os exames'],
    ['conduta', 'Escolher a conduta'],
    ['criterio', 'Aplicar critério ou classificação'],
    ['calculo', 'Fazer o cálculo'],
    ['prevencao', 'Saber prevenção, rastreamento e fatores de risco'],
    ['conceito', 'Dominar o conceito']
  ].map(([id, name]) => ({ id, name }));

  const DATA = { REF, ABILITIES, AREAS, BOARDS, TOPICS, STARTER_CARDS, STARTER_QUESTIONS, SKILLS };
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA; else root.DATA = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
