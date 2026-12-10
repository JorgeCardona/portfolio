import React, { useRef } from 'react';

function Home() {
  const rubikContainerRef = useRef(null);
  const rubikMatrixUrl = `${process.env.PUBLIC_URL}/html_pages/rubik_matrix.html`;

  const handleFullScreen = () => {
    const el = rubikContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => {
          window.open(rubikMatrixUrl, '_blank', 'noopener,noreferrer');
        });
      } else {
        window.open(rubikMatrixUrl, '_blank', 'noopener,noreferrer');
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  };

  return (
    <div>
      <h1>Welcome to the Portfolio of Jorge Cardona</h1>
      <p>Please select an item from the menu to explore the portfolio, or try the interactive Rubik Matrix below.</p>

      <div id="rubik_matrix" style={{ margin: '20px auto', maxWidth: '1400px' }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginBottom: '8px' }}>
          <button
            type="button"
            onClick={handleFullScreen}
            style={{
              padding: '8px 14px',
              backgroundColor: '#4338ca',
              color: '#f8fafc',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 'bold',
              border: '1px solid #818cf8',
              cursor: 'pointer',
            }}
          >
            ⛶ Full Screen
          </button>
          <a
            href={rubikMatrixUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-block',
              padding: '8px 14px',
              backgroundColor: '#1f2538',
              color: '#f8fafc',
              textDecoration: 'none',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 'bold',
              border: '1px solid #6366f1',
            }}
          >
            ↗ Open in New Tab
          </a>
        </div>
        <div
          ref={rubikContainerRef}
          style={{
            width: '100%',
            height: '82vh',
            minHeight: '680px',
            borderRadius: '12px',
            overflow: 'hidden',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.2)',
            border: '1px solid #cbd5e1',
            backgroundColor: '#151926',
          }}
        >
          <iframe
            name="rubik_matrix"
            src={rubikMatrixUrl}
            title="rubik_matrix"
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              display: 'block',
            }}
            allow="autoplay; clipboard-write; web-share; fullscreen"
            allowFullScreen
          />
        </div>
      </div>

      <h2>About This Platform</h2>
      <p>This platform showcases a collection of projects and skills, designed to highlight achievements and expertise in various fields. Whether you are looking for inspiration, seeking collaboration, or evaluating the work, you will find a range of items that illustrate capabilities and creativity.</p>

      <h2>Getting Started</h2>
      <p>To navigate the portfolio, use the menu at the top of the page. Each section provides detailed information about different projects, including descriptions, technologies used, and links to live demos or repositories.</p>

      <h2>Contact Information</h2>
      <p>If you have any questions or would like to get in touch, feel free to reach out through the contact form provided in the menu. Feedback and inquiries are always welcome!</p>
    </div>
  );
}

export default Home;