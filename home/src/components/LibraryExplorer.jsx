import React, { useMemo, useState } from 'react';
import { getAppLink } from '@shared/utils/appLinks.mjs';
import { APPS_BY_ID } from '../data/appsCatalog.js';
import { LIBRARY_TABS } from '../data/libraryTopics.js';

function resolveHref(path) {
  return getAppLink(
    path,
    { DEV: import.meta.env.DEV },
    typeof window !== 'undefined' ? window.location : null,
  );
}

export default function LibraryExplorer({ onOpenArticle }) {
  const [activeTabId, setActiveTabId] = useState(LIBRARY_TABS[0].id);
  const activeTab = useMemo(
    () => LIBRARY_TABS.find((t) => t.id === activeTabId) || LIBRARY_TABS[0],
    [activeTabId],
  );

  const [activeSubId, setActiveSubId] = useState(LIBRARY_TABS[0].subcategories[0].id);
  const activeSub = useMemo(
    () =>
      activeTab.subcategories.find((s) => s.id === activeSubId) ||
      activeTab.subcategories[0],
    [activeTab, activeSubId],
  );

  const [selectedTopicId, setSelectedTopicId] = useState(
    LIBRARY_TABS[0].subcategories[0].topics[0].id,
  );
  const selectedTopic = useMemo(
    () =>
      activeSub.topics.find((t) => t.id === selectedTopicId) ||
      activeSub.topics[0],
    [activeSub, selectedTopicId],
  );

  const handleSelectTab = (tab) => {
    setActiveTabId(tab.id);
    const firstSub = tab.subcategories[0];
    setActiveSubId(firstSub.id);
    setSelectedTopicId(firstSub.topics[0].id);
  };

  const handleSelectSub = (sub) => {
    setActiveSubId(sub.id);
    setSelectedTopicId(sub.topics[0].id);
  };

  const relatedApp = APPS_BY_ID[activeTab.appId] || APPS_BY_ID.tuvi;

  return (
    <section
      id="library-section"
      className="hh-section hh-section-soft"
      aria-labelledby="library-heading"
    >
      <div className="hh-container">
        <div className="hh-section-head-centered">
          <span className="hh-eyebrow">Tra Cứu Nhanh Theo Bộ Môn</span>
          <h2 id="library-heading" className="hh-section-title hh-title-gold">
            Thư Viện Huyền Học
          </h2>
          <p className="hh-section-subtitle">
            Chọn bộ môn, nhóm chủ đề và bấm vào từng thẻ thuật ngữ để xem tóm tắt trọng tâm kèm bài học chuyên sâu.
          </p>
        </div>

        {/* Horizontal Top Tabs */}
        <div className="hh-lib-tabs" role="tablist" aria-label="Bộ môn trong thư viện">
          {LIBRARY_TABS.map((tab) => {
            const isActive = tab.id === activeTab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`hh-lib-tab ${isActive ? 'is-active' : ''}`}
                onClick={() => handleSelectTab(tab)}
              >
                <span aria-hidden="true">{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Master-Detail Panel */}
        <div className="hh-lib-panel">
          {/* Left Vertical Subcategory Rail */}
          <div className="hh-lib-rail" role="navigation" aria-label="Nhóm chủ đề con">
            {activeTab.subcategories.map((sub) => {
              const isActive = sub.id === activeSub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  className={`hh-lib-rail-item ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleSelectSub(sub)}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>

          {/* Right Pill Grid + Quick Study Detail Card */}
          <div className="hh-lib-workspace">
            <div className="hh-lib-pills">
              {activeSub.topics.map((topic) => {
                const isSelected = topic.id === selectedTopic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    className={`hh-lib-pill ${isSelected ? 'is-active' : ''}`}
                    onClick={() => setSelectedTopicId(topic.id)}
                  >
                    {topic.name}
                  </button>
                );
              })}
            </div>

            {selectedTopic && (
              <div className="hh-lib-detail-box">
                <div className="hh-lib-detail-head">
                  <div>
                    <span className="hh-lib-detail-badge">{selectedTopic.badge}</span>
                    <h3 className="hh-lib-detail-title">{selectedTopic.name}</h3>
                  </div>
                  <a
                    className="hh-btn hh-btn-outline-sm"
                    href={resolveHref(relatedApp.path)}
                  >
                    {relatedApp.icon} Mở {relatedApp.name}
                  </a>
                </div>

                <p className="hh-lib-detail-summary">{selectedTopic.summary}</p>

                <ul className="hh-lib-detail-points">
                  {selectedTopic.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>

                {selectedTopic.blogSlug && (
                  <div className="hh-lib-detail-actions">
                    <button
                      type="button"
                      className="hh-text-action-btn"
                      onClick={() => onOpenArticle?.(selectedTopic.blogSlug)}
                    >
                      Đọc bài viết chuyên sâu về chủ đề này →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
