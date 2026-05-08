import dynamic from 'next/dynamic';

// sql.js is browser-only, so we render the whole app on the client.
const SqlArchive = dynamic(() => import('@/components/SqlArchive'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#a89878',
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: 12,
        letterSpacing: '0.2em',
        textTransform: 'uppercase',
        background: '#1a1612',
      }}
    >
      Loading SQL engine…
    </div>
  ),
});

export default function Page() {
  return <SqlArchive />;
}
