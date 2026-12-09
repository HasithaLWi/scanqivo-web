import { DownloadPortal } from '@/components/DownloadPortal';
import { Navbar } from '@/components/Navbar';
import { getLatestApkRelease } from '@/lib/githubRelease';

export default async function HomePage() {
  const release = await getLatestApkRelease();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <DownloadPortal release={release} />
      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        Scanqivo • Android Inventory, QR Studio &amp; External POS Scanner
      </footer>
    </div>
  );
}
