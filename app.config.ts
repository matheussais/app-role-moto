import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Completa o app.json com a chave do Google Maps (Android), que fica fora do
 * repositório: variável GOOGLE_MAPS_ANDROID_KEY nas variáveis de ambiente do
 * projeto na Expo (ou no .env local). Sem ela, o app usa o mapa desenhado.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const key = process.env.GOOGLE_MAPS_ANDROID_KEY;
  return {
    ...(config as ExpoConfig),
    // A configuração pública (lida no app) não leva android.config; o app usa este aviso.
    extra: { ...config.extra, hasGoogleMapsKey: !!key },
    android: {
      ...config.android,
      config: {
        ...config.android?.config,
        ...(key ? { googleMaps: { apiKey: key } } : {}),
      },
    },
  };
};
