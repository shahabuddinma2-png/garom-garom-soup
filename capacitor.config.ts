import type { CapacitorConfig } from '@capacitor/cli';

function resolveLiveServerUrl(): string | undefined {
  const env = (
    globalThis as unknown as {
      process?: { env?: Record<string, string | undefined> };
    }
  ).process?.env;

  const explicitUrl = env?.CAPACITOR_SERVER_URL?.trim();
  if (explicitUrl) {
    return explicitUrl;
  }

  const ghRepo = env?.GITHUB_REPOSITORY?.trim();
  if (ghRepo && ghRepo.includes('/')) {
    const [owner, repo] = ghRepo.split('/');
    if (owner && repo) {
      if (repo.toLowerCase() === `${owner.toLowerCase()}.github.io`) {
        return `https://${owner}.github.io/`;
      }
      return `https://${owner}.github.io/${repo}/`;
    }
  }

  return undefined;
}

const liveUrl = resolveLiveServerUrl();

const config: CapacitorConfig = {
  appId: 'com.garomgarom.chickensoup',
  appName: 'Garom Garom Chicken Soup',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    ...(liveUrl ? { url: liveUrl } : {}),
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
