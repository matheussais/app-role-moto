# Rotta

App para grupos que saem juntos, com foco em motociclistas (também serve para trilha, bike, 4x4, carros, caminhada e corrida). Cada pessoa cadastra a moto, o grupo aparece no mapa ao vivo e, depois do rolê, dá para publicar o trajeto com fotos, vídeos e a galera marcada, e compartilhar no Instagram.

Nome, cores e logo ficam em `src/constants/brand.ts` e `src/components/logo.tsx`.

## O que já existe

- **Categoria no cadastro** (`src/app/categoria.tsx`, `src/lib/sport.ts`): depois do login a pessoa escolhe o que vai fazer (moto, trilha de moto, ciclismo, mountain bike, 4x4, carros, caminhada ou corrida). O app liga só as funções que fazem sentido (por exemplo, sem FIPE para bike, sem radar na trilha) e troca nomes como "Garagem"/"Bicicletário". Dá para trocar em Perfil > Categoria.

- **Login por e-mail** (`src/app/login.tsx`): a pessoa digita o e-mail e recebe um código de 6 dígitos, sem senha.
- **Grupos e convites** (`src/app/grupos/`, `src/app/entrar/[codigo].tsx`): criar grupo, convidar pelo WhatsApp com link e código, e entrar pelo link ou digitando o código. Quem abre o convite sem estar logado entra primeiro e volta para o convite.
- **Grupo ao vivo** (`src/app/index.tsx`): mapa com um pino por moto, lista de pilotos e alerta de quem ficou a mais de 2 km do grupo.
- **Garagem** (`src/app/(tabs)/garagem.tsx`, `src/app/garagem/`): moto cadastrada pela tabela FIPE (marca, modelo, ano e valor), hodômetro, avisos de troca de óleo, filtro, relação, pneus, pastilhas e revisão (por km ou por tempo), e histórico com gastos.
- **Rota planejada** (`src/lib/routing.ts`): saída e destino viram uma rota calculada pelo OSRM e desenhada no mapa de todo o grupo; cada piloto aparece com a foto do perfil.
- **Feed** (`src/app/feed.tsx`): posts dos amigos e sugeridos, com distância, tempo, velocidade média e máxima. Sem ranking.
- **Publicar** (`src/app/publicar.tsx`): escolher fotos e vídeos, marcar a galera, legenda e compartilhar.
- **Perfil** (`src/app/perfil.tsx`): moto e o botão de ligar ou pausar a localização.
- **Localização sempre ligada** (`src/lib/location-task.ts`): envia a posição em segundo plano pela internet móvel e grava os pontos do trajeto durante um rolê.
- **Estatísticas** (`src/lib/stats.ts`): distância, tempo em movimento, velocidade média e máxima, e quem ficou para trás.
- **Explorar** (`src/app/(tabs)/explorar.tsx`): rotas famosas e atalhos da comunidade.
- **Planejar rolê com curvas** (`src/app/explorar/novo-role.tsx`, `src/lib/routing.ts`): compara a rota mais rápida com alternativas de mais curvas (graus de curva por km).
- **Eventos de rolê** (`src/lib/events.ts`, `src/app/evento/`, `src/app/explorar/eventos.tsx`): rota pronta ou planejada vira evento com dia, hora e ponto de encontro; convite pelo WhatsApp; cada um responde Vou, Talvez ou Não vou; quem confirma entra no grupo ao vivo do evento e aparece no mapa sobre a rota. Calendário com os eventos abertos da região.
- **No caminho** (`src/app/role/na-rota.tsx`, `src/lib/along-route.ts`): chuva prevista por trecho (Open-Meteo), radares e postos ao longo da rota (OpenStreetMap/Overpass) e escolha do ponto de parada, que aparece no mapa.
- **Modo pilotagem** (`src/app/pilotagem.tsx`): tela escura com velocidade grande, aviso de radar e de quem ficou para trás, e botões enormes (Reagrupar aqui, Rádio, SOS). Abre sozinho acima de 20 km/h, se a pessoa deixar.
- **Rádio do comboio** (`src/app/radio.tsx`, `src/lib/radio.ts`): segura e fala; o áudio vai para o grupo pelo Storage e toca sozinho em quem está no rolê.
- **Detecção de queda** (`src/lib/crash-detection.ts`, `src/app/queda.tsx`): impacto forte seguido de moto parada abre uma contagem de 30 s; sem resposta, avisa o grupo e prepara SMS para o contato de emergência.
- **Conquistas** (`src/app/conquistas.tsx`) e **estatísticas da moto** (`src/app/estatisticas.tsx`, `src/lib/fuel.ts`): marcos pessoais sem ranking; km por mês, consumo, gasto com combustível e manutenção.
- **Comunidade** (`src/lib/community.ts`): oficinas avaliadas pela galera, marketplace de peças e equipamentos (contato pelo WhatsApp, sem pagamento no app) e páginas de moto clube com membros e histórico.
- **Banco** (`supabase/migrations/0001_init.sql` a `0004_comunidade.sql`): tabelas, regras de acesso (a localização só é vista por quem divide grupo) e o feed.

Sem as variáveis do Supabase, o app roda em **modo demonstração** com dados de exemplo (São José dos Campos até Campos do Jordão).

## Como rodar

```bash
npm install
npx expo start
npx tsc --noEmit && npx eslint src   # checagens
```

O mapa e a localização em segundo plano usam código nativo, então rode num build de desenvolvimento:

```bash
npx expo run:android   # ou run:ios num Mac
# ou na nuvem, sem Xcode/Android Studio:
npx eas-cli@latest build --profile development
```

## Ligar ao Supabase

1. Crie um projeto em supabase.com.
2. Rode `docs/rotta-banco-completo.sql` no SQL Editor (é a junção de `supabase/migrations/`, em ordem).
3. Copie `.env.example` para `.env` e preencha a URL e a publishable key. Para os builds da EAS, os mesmos valores ficam em `eas.json`.
4. Em Authentication > URL Configuration, adicione `rotta://**` em Redirect URLs. O login usa o link do e-mail padrão (PKCE), que abre `rotta://entrar-email?code=…`.
5. Opcional: com SMTP próprio, os modelos de e-mail ficam editáveis. Pondo `{{ .Token }}` no "Magic link", a pessoa também recebe um código de 6 dígitos, que a tela de login aceita.
6. No Android, o Google Maps precisa de uma chave da Google Cloud. Ela fica fora do repositório: variável `GOOGLE_MAPS_ANDROID_KEY` nas variáveis de ambiente do projeto na Expo (ambiente preview/production) ou no `.env` local. O `app.config.ts` coloca a chave no app; sem ela, o Android usa o mapa desenhado.

## Serviços externos

- **FIPE:** API pública gratuita da Parallelum (500 consultas por dia sem token; com token gratuito, 1.000). Opcional: `EXPO_PUBLIC_FIPE_TOKEN` no `.env`.
- **Clima na rota:** Open-Meteo (gratuito para uso não comercial; para uso comercial, plano pago).
- **Radares e postos:** Overpass API do OpenStreetMap. Em produção, vale um servidor próprio ou cache, porque o público tem limite de uso.
- **Rotas:** OSRM. O servidor público é só para testes; em produção, use um OSRM próprio (`EXPO_PUBLIC_OSRM_URL`) ou troque por Google Directions/Mapbox em `src/lib/routing.ts`.

## Próximos passos

- [x] Login por e-mail com código.
- [x] Criar grupo e entrar por link de convite.
- [ ] Login com Google e Apple, e cadastro da moto.
- [ ] Link de convite que abre a loja para quem ainda não tem o app (precisa de um site, por exemplo com links universais).
- [ ] Ligar as telas ao Supabase no lugar dos dados de exemplo.
- [ ] Começar e encerrar rolê, e montar o resumo a partir de `ride_points`.
- [ ] Subir fotos e vídeos no Storage e criar o post.
- [x] Tela para criar o rolê escolhendo saída e destino, com opção de mais curvas.
- [x] Eventos com confirmação de presença, comunidade, rádio, queda, conquistas e estatísticas (com dados de exemplo).
- [ ] Ligar eventos, comunidade e conquistas ao Supabase (as tabelas já estão em `0004_comunidade.sql`).
- [ ] Notificação push quando alguém responde ao evento, chega um áudio do rádio ou dispara um alerta de queda.
- [ ] Foto do perfil recortada em círculo com borda na cor da moto, para o pino do mapa.
- [ ] Lembrete por notificação quando uma manutenção estiver perto de vencer.
- [ ] Story do Instagram: gerar a arte 9:16 do trajeto e abrir o Stories direto. Exige um App ID do Facebook ([documentação da Meta](https://developers.facebook.com/docs/instagram-platform/sharing-to-stories)). Hoje o botão abre o menu de compartilhar do celular.
- [ ] Economia de bateria: enviar menos quando a moto está parada e revisar os textos de permissão para a revisão das lojas.

## Atualizações pelo ar (EAS Update)

O workflow `.eas/workflows/android-teste.yml` roda a cada push na `main`. Se só mudou JavaScript, publica uma atualização no canal `preview` e o app instalado mostra o aviso "Nova versão pronta" (`src/components/update-banner.tsx`). Se mudou algo nativo (a impressão digital do `runtimeVersion: fingerprint` muda), gera um APK novo.

Para prints no navegador com dados de exemplo, rode com `EXPO_PUBLIC_DEMO=1`.
