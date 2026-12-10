import { useState } from 'react';
import { CLIENT_LOGO_NOTE, FEATURED_CLIENT_LOGOS } from '../data/firmData';

function ClientLogoTile({ client }) {
  const [src, setSrc] = useState(client.src);
  const [retried, setRetried] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleError = () => {
    if (!retried && client.fallbackSrc) {
      setRetried(true);
      setSrc(client.fallbackSrc);
    } else {
      setFailed(true);
    }
  };

  const shouldInvert = Boolean(client.invertOnLight && !retried);

  return (
    <div className="client-logo" aria-label={client.name}>
      {!failed ? (
        <img
          src={src}
          alt={client.alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          style={shouldInvert ? { filter: 'invert(1) brightness(0.22)' } : undefined}
          onError={handleError}
        />
      ) : (
        <span className="client-logo-fallback">{client.name}</span>
      )}
    </div>
  );
}

export default function ClientLogosGrid() {
  return (
    <>
      <div className="client-grid">
        {FEATURED_CLIENT_LOGOS.map((client) => (
          <ClientLogoTile key={client.name} client={client} />
        ))}
      </div>
      <p className="note">{CLIENT_LOGO_NOTE}</p>
    </>
  );
}
