# RITMO

App (PWA) para quem tem TDAH: missões pequenas no lugar de listas enormes, um Feed de vídeos curtos que mistura diversão com estudo, um amigo de conversa, sons para foco e um contador de cigarros.

**No ar:** https://ritmo-app-amber.vercel.app

## O que tem

- **Hoje:** a próxima missão do momento, escolhida por uma rede neural que aprende quando você costuma começar as coisas.
- **Feed:** vídeos curtos em português, com vídeos de estudo e perguntas rápidas no meio. A rede de gostos aprende o que te prende.
- **Estudos:** envie PDF, Word, Excel, TXT ou foto do quadro. O app lê o conteúdo (OCR para imagens), faz resumo, conceitos, tópicos e perguntas, e marca revisões espaçadas.
- **Moodle (beta):** importa cursos e prazos de atividades.
- **Cigarros:** contador com gráfico de 14 dias e comparação com a semana passada.
- **Sons:** rádios ao vivo, ruídos, batidas binaurais e músicas geradas no aparelho.
- **Lista:** coisas que você quer fazer um dia.

## Redes neurais (no aparelho)

| Rede | Camadas | Pesos |
|---|---|---|
| Ação | 42 → 64 → 32 → 1 (+ especialista linear) | 4.865 |
| Gostos | 170 → 64 → 32 → 1 (+ especialista linear) | 13.057 |

Desde a v4 as redes usam o otimizador Adam e combinam dois especialistas (a rede profunda e um modelo linear que aprende rápido com poucos dados), pesados pelo acerto recente de cada um. Cada previsão é anotada antes de a rede ver a resposta, e o app mostra esse acerto em Você.

**Dados online usados como sinais:** clima e luz do dia (Open-Meteo, pela cidade aproximada do acesso, sem pedir localização), feriados nacionais (BrasilAPI), visualizações, duração e canal dos vídeos.

**Descobertas:** o app cruza humor, cigarros, Feed, clima e horários dos seus registros e só mostra um padrão quando há amostra suficiente. A previsão da vontade de fumar usa seus próprios registros (dias parecidos e recentes pesam mais) para avisar antes do horário de pico.

Elas treinam só com os dados da pessoa, salvos no navegador (localStorage).

## Rodar

```bash
npm install
npm run dev
```

As funções em `api/` (chat, notícias, vídeos, Moodle) rodam na Vercel.

A IA usa o Vercel AI Gateway (`anthropic/claude-haiku-5.5`). Como alternativa, aceita qualquer API compatível com OpenAI, configurada por `AI_API_KEY`, `AI_BASE_URL` e `AI_MODEL`.


## Como você aprende

Cada pessoa precisa de coisas diferentes para aprender. Em cada matéria, o botão **Estudar agora** faz uma sessão curta num de cinco jeitos (vídeo curto, leitura, exercícios, cartões de memória, explicar com suas palavras), pergunta "ficou claro?" e termina com uma checagem rápida.

- **Qual método funciona para você:** o ganho de cada método é quanto você acerta acima do que a sua memória previa. Só contam perguntas que você não viu nas últimas horas, e o app volta a conferir no dia seguinte, porque o que fica é o que conta. O próximo método é escolhido por amostragem de Thompson: usa mais o que funciona e ainda testa os outros.
- **Memória pessoal:** modelo de meia-vida (como o da Duolingo) com parâmetros ajustados aos seus acertos e erros. Ele marca a revisão de cada pergunta e cartão para quando a SUA memória começa a falhar, e o Feed traz primeiro o que está esfriando.
- **Falsa certeza:** antes de mostrar a resposta, o treino pergunta "quanto você tem certeza?". O app compara isso com o acerto, e também o "entendi bem" com a checagem.
- **Foco ideal, matéria mais difícil e melhor horário**, tirados das suas sessões e respostas.
- A IA recebe esse perfil para explicar e montar planos de estudo do jeito que funciona para você.

## Contadores

Água, sono, café, exercício, leitura, doces, álcool, redes sociais ou um contador criado por você. Mais nem sempre é melhor, então o app descobre a direção de cada um juntando o palpite pelo nome (água → mais é melhor; álcool → menos) com os seus dados: nos dias com mais daquilo, seu humor e seu XP ficam melhores ou piores? Com dias suficientes, os dados decidem, e ele também procura uma faixa ideal (nem pouco nem demais). Você pode corrigir a direção na mão. As metas boas cumpridas e os excessos do dia viram sinais da rede neural de ação.
