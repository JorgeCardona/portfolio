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
      <div id="rubik_matrix" className="rubik-section-fullbleed">
        <div className="rubik-toolbar-actions">
          <button
            type="button"
            onClick={handleFullScreen}
            style={{
              padding: '7px 14px',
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
              padding: '7px 14px',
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
          className="rubik-frame-wrapper"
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