export interface SoEnvironment {
  production: boolean;
  apiBaseUrl: string;
}

export const environment: SoEnvironment = {
  production: false,
  apiBaseUrl: 'http://localhost:3000/api',
};
