import { initFederation } from '@angular-architects/native-federation';

initFederation('assets/federation.manifest.json', { sse: true })
  .catch((err) => console.error(err))
  .then(() => import('./bootstrap'))
  .catch((err) => console.error(err));
