# Rota Residência

Plano de estudos para residência médica: diz o que estudar em cada dia, corrige questões, revisa flashcards e mostra onde vale mais a pena estudar. Roda só no computador de quem usa, sem conta e sem internet.

## Instalar no Mac

1. Instale o [Node.js](https://nodejs.org), versão LTS (18 ou mais nova).
2. Copie ou clone esta pasta para o Mac, por exemplo em `~/rota-residencia`.
3. Dê dois cliques em `iniciar.command`. O navegador abre em http://localhost:4780.

Não precisa de `npm install`. A janela do Terminal tem que ficar aberta enquanto o app estiver em uso.

Se o macOS bloquear o `iniciar.command` (acontece quando a pasta chega por AirDrop ou zip), abra o Terminal na pasta e rode `npm start`.

## Onde ficam os dados

Em `dados/rota.json`. A cada dia de uso, uma cópia vai para `dados/backups`, com as últimas 30. A pasta `dados` fica fora do Git, então atualizar o código não mexe no progresso.

Para trocar de computador, use Ajustes > Baixar cópia e depois Restaurar cópia no outro.

## Como o plano é montado

- **Peso do tema:** as cinco áreas começam com 20% cada, divididos pela importância do tema. É uma estimativa, não um dado das bancas. As provas importadas das bancas escolhidas vão corrigindo esse peso.
- **Domínio:** começa na autoavaliação e muda com os acertos. Resultados antigos pesam menos (metade a cada 60 dias).
- **Prioridade:** peso multiplicado pelo que falta dominar.
- **Revisões:** 2, 7, 20, 45 e 90 dias. Com menos de 60% de acerto recente, o tema volta ao começo.
- **Questão errada:** volta em 3 dias. Acerto em dúvida ou com dificuldade volta em 10.

## Importar provas

Em "Banco e provas", escolha o PDF da prova e o do gabarito. PDF escaneado, sem texto, não funciona. Imagens não são importadas: o app avisa quais questões citam uma imagem, e dá para anexar em Editar.

## Conteúdo inicial

Os flashcards e as questões de exemplo foram escritos por IA. Confira com uma fonte confiável antes de estudar por eles.

## Desenvolvimento

`npm test` roda os testes. `PORT` e `ROTA_DADOS` mudam a porta e a pasta de dados. O PDF.js (Mozilla, licença Apache 2.0) está em `web/vendor/pdfjs`.
