import * as moduleAlias from 'module-alias';
import * as path from 'path';

// Registrar aliases para desarrollo
moduleAlias.addAliases({
  '@': path.resolve(__dirname),
  '@/config': path.resolve(__dirname, 'config'),
  '@/controllers': path.resolve(__dirname, 'controllers'),
  '@/models': path.resolve(__dirname, 'models'),
  '@/routes': path.resolve(__dirname, 'routes'),
  '@/middleware': path.resolve(__dirname, 'middleware'),
  '@/utils': path.resolve(__dirname, 'utils'),
  '@/types': path.resolve(__dirname, 'types')
});