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
| Ação | 27 → 64 → 32 → 1 | 3.905 |
| Gostos | 164 → 64 → 32 → 1 | 12.673 |

Elas treinam só com os dados da pessoa, salvos no navegador (localStorage).

## Rodar

```bash
npm install
npm run dev
```

As funções em `api/` (chat, notícias, vídeos, Moodle) rodam na Vercel.

A IA usa o Vercel AI Gateway (`anthropic/claude-haiku-5.5`). Como alternativa, aceita qualquer API compatível com OpenAI, configurada por `AI_API_KEY`, `AI_BASE_URL` e `AI_MODEL`.
