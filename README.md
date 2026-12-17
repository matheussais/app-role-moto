# Rolê de Moto

App para grupos de motociclistas que saem juntos. Cada pessoa cadastra a moto, o grupo aparece no mapa ao vivo e, depois do rolê, dá para publicar o trajeto com fotos, vídeos e a galera marcada, e compartilhar no Instagram.

"Rolê de Moto" é um nome provisório.

## O que já existe

- **Grupo ao vivo** (`src/app/index.tsx`): mapa com um pino por moto, lista de pilotos e alerta de quem ficou a mais de 2 km do grupo.
- **Feed** (`src/app/feed.tsx`): posts dos amigos e sugeridos, com distância, tempo, velocidade média e máxima. Sem ranking.
- **Publicar** (`src/app/publicar.tsx`): escolher fotos e vídeos, marcar a galera, legenda e compartilhar.
- **Perfil** (`src/app/perfil.tsx`): moto e o botão de ligar ou pausar a localização.
- **Localização sempre ligada** (`src/lib/location-task.ts`): envia a posição em segundo plano pela internet móvel e grava os pontos do trajeto durante um rolê.
- **Estatísticas** (`src/lib/stats.ts`): distância, tempo em movimento, velocidade média e máxima, e quem ficou para trás.
- **Banco** (`supabase/migrations/0001_init.sql`): tabelas, regras de acesso (a localização só é vista por quem divide grupo) e o feed.

Sem as variáveis do Supabase, o app roda em **modo demonstração** com dados de exemplo (Curitiba até Morretes pela Estrada da Graciosa).

## Como rodar

```bash
npm install
npx expo start
```

O mapa e a localização em segundo plano usam código nativo, então rode num build de desenvolvimento:

```bash
npx expo run:android   # ou run:ios num Mac
# ou na nuvem, sem Xcode/Android Studio:
npx eas-cli@latest build --profile development
```

## Ligar ao Supabase

1. Crie um projeto em supabase.com.
2. Rode `supabase/migrations/0001_init.sql` no SQL Editor (ou `supabase db push` com a CLI).
3. Copie `.env.example` para `.env` e preencha a URL e a chave anônima.
4. No Android, o Google Maps precisa de uma chave da Google Cloud em `android.config.googleMaps.apiKey` no `app.json`.

## Próximos passos

- [ ] Login (Google, Apple, telefone) e cadastro da moto.
- [ ] Criar grupo e entrar por link de convite.
- [ ] Ligar as telas ao Supabase no lugar dos dados de exemplo.
- [ ] Começar e encerrar rolê, e montar o resumo a partir de `ride_points`.
- [ ] Subir fotos e vídeos no Storage e criar o post.
- [ ] Story do Instagram: gerar a arte 9:16 do trajeto e abrir o Stories direto. Exige um App ID do Facebook ([documentação da Meta](https://developers.facebook.com/docs/instagram-platform/sharing-to-stories)). Hoje o botão abre o menu de compartilhar do celular.
- [ ] Economia de bateria: enviar menos quando a moto está parada e revisar os textos de permissão para a revisão das lojas.
