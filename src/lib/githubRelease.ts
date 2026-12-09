import { cacheLife } from 'next/cache';

export interface ApkReleaseInfo {
  version: string;
  apkUrl: string;
  releasePageUrl: string;
  fileName: string;
  sizeLabel: string | null;
  publishedAt: string | null;
  isDirectApk: boolean;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export async function getLatestApkRelease(): Promise<ApkReleaseInfo> {
  'use cache';
  cacheLife('minutes');

  const repo = process.env.NEXT_PUBLIC_GITHUB_REPO?.trim() || 'HasithaLWi/scanqivo';
  const overrideUrl = process.env.NEXT_PUBLIC_APK_DOWNLOAD_URL?.trim();
  const releasesPage = `https://github.com/${repo}/releases`;

  if (overrideUrl) {
    return {
      version: 'Latest',
      apkUrl: overrideUrl,
      releasePageUrl: releasesPage,
      fileName: 'Scanqivo.apk',
      sizeLabel: null,
      publishedAt: null,
      isDirectApk: overrideUrl.toLowerCase().endsWith('.apk'),
    };
  }

  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'scanqivo-web',
      },
    });

    if (res.ok) {
      const data = (await res.json()) as {
        tag_name?: string;
        html_url?: string;
        published_at?: string;
        assets?: {
          name?: string;
          browser_download_url?: string;
          size?: number;
        }[];
      };

      const apkAsset = data.assets?.find((a) =>
        a.name?.toLowerCase().endsWith('.apk')
      );

      if (apkAsset?.browser_download_url) {
        return {
          version: data.tag_name || 'Latest',
          apkUrl: apkAsset.browser_download_url,
          releasePageUrl: data.html_url || releasesPage,
          fileName: apkAsset.name || 'Scanqivo.apk',
          sizeLabel: apkAsset.size ? formatBytes(apkAsset.size) : null,
          publishedAt: data.published_at || null,
          isDirectApk: true,
        };
      }

      return {
        version: data.tag_name || 'Latest',
        apkUrl: data.html_url || releasesPage,
        releasePageUrl: data.html_url || releasesPage,
        fileName: 'Scanqivo APK',
        sizeLabel: null,
        publishedAt: data.published_at || null,
        isDirectApk: false,
      };
    }
  } catch {
    // Fall back gracefully if GitHub API is unreachable or no release exists yet
  }

  return {
    version: 'Releases',
    apkUrl: releasesPage,
    releasePageUrl: releasesPage,
    fileName: 'Scanqivo.apk',
    sizeLabel: null,
    publishedAt: null,
    isDirectApk: false,
  };
}
