// Configuração do Remotion para os vídeos do Rotta.
// https://www.remotion.dev/docs/config
import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setCodec('h264');
Config.setPixelFormat('yuv420p'); // toca em qualquer celular e no Instagram
Config.setCrf(18);
Config.setOverwriteOutput(true);

// Para usar um Chrome já instalado em vez do que o Remotion baixa sozinho:
// REMOTION_BROWSER=/caminho/do/chrome npm run render
if (process.env.REMOTION_BROWSER) {
  Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
}
