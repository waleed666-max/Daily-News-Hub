import React from "react";

const SkeletonGrid = ({ count = 8, includeHero = true }) => {
  return (
    <div className="container">
      {includeHero && (
        <div className="hero-card p-0 mb-4">
          <div className="row g-0">
            <div className="col-lg-6">
              <div className="skeleton-box" style={{ height: "300px", borderRadius: 0 }} />
            </div>
            <div className="col-lg-6 p-4 d-flex flex-column justify-content-center gap-3">
              <div className="skeleton-box" style={{ width: "110px", height: "22px" }} />
              <div className="skeleton-box" style={{ width: "90%", height: "30px" }} />
              <div className="skeleton-box" style={{ width: "75%", height: "30px" }} />
              <div className="skeleton-box" style={{ width: "100%", height: "16px" }} />
              <div className="skeleton-box" style={{ width: "85%", height: "16px" }} />
            </div>
          </div>
        </div>
      )}

      <div className="row g-4">
        {Array.from({ length: count }).map((_, idx) => (
          <div className="col-12 col-sm-6 col-lg-3" key={idx}>
            <div className="news-card">
              <div className="skeleton-box" style={{ aspectRatio: "16 / 9", borderRadius: 0 }} />
              <div className="news-card-body gap-2">
                <div className="skeleton-box" style={{ width: "45%", height: "14px" }} />
                <div className="skeleton-box" style={{ width: "100%", height: "20px" }} />
                <div className="skeleton-box" style={{ width: "80%", height: "20px" }} />
                <div className="skeleton-box" style={{ width: "100%", height: "14px" }} />
                <div className="skeleton-box" style={{ width: "70%", height: "14px" }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SkeletonGrid;
