# Rota Residência

Plano de estudos para residência médica: diz o que estudar em cada dia, corrige questões, revisa flashcards e mostra onde vale mais a pena estudar. Cada pessoa escolhe suas bancas, datas, horários e temas. Roda só no computador de quem usa, sem conta, e a internet só é necessária na instalação.

## Instalar

Precisa do [Docker Desktop](https://www.docker.com/products/docker-desktop/) aberto. No Terminal:

```bash
git clone https://github.com/daviscatpires/rota-residencia.git && cd rota-residencia && docker compose up -d --wait
```

Depois abra http://localhost:4780 e responda às perguntas iniciais. As provas oficiais baixam sozinhas no primeiro minuto, uns 36 MB.

É uma vez só. O Rota volta sozinho sempre que o Docker abrir. Para isso acontecer ao ligar o computador, marque "Start Docker Desktop when you sign in" nas configurações do Docker.

| Para | Rode na pasta do projeto |
|---|---|
| Atualizar | `git pull && docker compose up -d --build --wait` |
| Parar | `docker compose down` |
| Usar outra porta | `ROTA_PORTA=4800 docker compose up -d --wait` |

### Sem Docker

Instale o [Node.js](https://nodejs.org) LTS (22 ou mais novo) e rode `npm start` na pasta. No Mac, dá para abrir com dois cliques em `iniciar.command`. Não precisa de `npm install`, mas a janela do Terminal tem que ficar aberta.

## Provas oficiais

No primeiro uso, o app baixa do site do Inep 11 provas do ENAMED e do Revalida, de 2021 a 2026, e monta neste computador um banco com 1.032 questões e o gabarito definitivo. As anuladas ficam de fora. As figuras são recortadas da prova original.

- O ENARE usa a nota do ENAMED, então as provas do ENAMED contam para quem escolhe ENARE.
- O tema de cada questão foi definido por uma IA que leu enunciado e resposta. Pode haver erro: dá para corrigir em Editar.
- O Inep não publica comentário das questões, só o gabarito.
- As questões não estão neste repositório. O material é do Inep, com licença [CC BY-ND 3.0](https://creativecommons.org/licenses/by-nd/3.0/deed.pt_BR), e cada instalação baixa direto da fonte. Este projeto não tem vínculo com o Inep.

Provas de outras bancas você importa em Banco e provas.

## Onde ficam os dados

Em `dados/rota.json`. A cada dia de uso, uma cópia vai para `dados/backups`, com as últimas 30. A pasta `dados` fica fora do Git, então atualizar o código não mexe no progresso.

Para trocar de computador, use Ajustes > Baixar cópia e depois Restaurar cópia no outro.

## Como o plano é montado

- **Peso do tema:** cada área pesa o que pesou nas provas de 2022 a 2026 das bancas escolhidas, segundo o [levantamento do MedAlvo](https://medalvo.com.br/blog/o-que-mais-cai-nas-provas-de-residencia/) com 20 instituições. Banca fora do levantamento usa a média. A divisão entre os temas é uma estimativa. As provas importadas vão corrigindo os dois.
- **Domínio:** começa na autoavaliação e no diagnóstico inicial, e muda com os acertos. O resultado em uma área também corrige os temas dela que ainda não foram medidos. Resultados antigos pesam menos (metade a cada 60 dias), e acerto no chute vale 30%.
- **Prioridade:** peso multiplicado pelo que falta dominar. Cada bloco do dia mostra por que está ali.
- **Fases:** Base (temas novos primeiro), Aprofundamento (até metade do tempo para temas novos), Reta final (últimos 30 dias no máximo: simulado semanal, erros e pontos fracos) e Véspera (só revisão leve).
- **Dias diferentes:** plantão, viagem ou folga se marcam dia a dia em Plano de estudo.
- **Escolha de temas:** em Temas, dá para tirar do plano um tema ou uma área inteira, e voltar quando quiser. Os simulados continuam com todas as áreas.
- **Foco:** em Plano de estudo, uma área passa na frente por um período. As revisões das outras continuam.

## O que se adapta

- **Revisões:** 2, 7, 20, 45 e 90 dias. Com 85% ou mais de acerto em 8 questões, pula uma etapa. Abaixo de 60%, o tema volta em 2, 4 e depois 7 dias. Nenhuma revisão é marcada para depois da prova.
- **Tema já visto que foi mal em um treino:** a revisão é adiantada.
- **Tema com menos de 50% no último mês:** o bloco manda voltar à teoria. **Tema novo já dominado:** vira checagem, sem teoria.
- **Questão errada:** volta em 3 dias. Acerto no chute, em dúvida ou com dificuldade volta em 10.
- **Fila de 10 ou mais revisões:** elas passam a ocupar até 75% do dia.
- **Ritmo:** com menos de 65% do plano cumprido em duas semanas, ou depois de uma semana marcada como pesada ou leve, o app propõe outra carga. Quem usa decide.
- **Habilidades:** cada questão é dividida em habilidades, sugeridas pelo texto e editáveis. As mais fracas aparecem em "Foque em", e o treino do tema começa por elas.

As mudanças e os motivos ficam em Feedback, em "O que mudou no plano".

## Importar provas de outras bancas

Em "Banco e provas", escolha o PDF da prova e o do gabarito. PDF escaneado, sem texto, não funciona. As provas importadas alimentam a tela "O que mais cai". Nessas provas, as imagens não são importadas: o app avisa quais questões citam uma imagem, e dá para anexar em Editar.

## Conteúdo inicial

Os flashcards, as 50 questões de exemplo e o roteiro de cada tema ("O que dominar") foram escritos por IA. Confira com uma fonte confiável antes de estudar por eles.

## Desenvolvimento

`npm test` roda os testes. `node provas.js` baixa as provas e monta o banco sem abrir o app. `PORT` e `ROTA_DADOS` mudam a porta e a pasta de dados.

O código tem licença MIT. O PDF.js (Mozilla, licença Apache 2.0) está em `web/vendor/pdfjs`.
