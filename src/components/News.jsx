import React, { useLayoutEffect, useRef } from "react";
import "../css/News.css";
import { newsItems } from "../siteConfig";

const visibleItemCount = 8;

function NewsSegment({ segment }) {
  if (segment.href) {
    return <a className="news-ref" href={segment.href} target="_blank" rel="noreferrer">{segment.text}</a>;
  }
  if (segment.strong) return <strong className="news-ref">{segment.text}</strong>;
  if (segment.text === "!") return <span className="news-exclamation">!</span>;
  return segment.text;
}

export default function News() {
  const listRef = useRef(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (list.children.length <= visibleItemCount) return;

    const rows = Array.from(list.children).slice(0, visibleItemCount);
    function fitVisibleRows() {
      const top = rows[0].getBoundingClientRect().top;
      const bottom = rows.at(-1).getBoundingClientRect().bottom;
      list.style.maxHeight = `${bottom - top}px`;
    }
    fitVisibleRows();
    const observer = new ResizeObserver(fitVisibleRows);
    rows.forEach(row => observer.observe(row));
    return () => {
      observer.disconnect();
      list.style.removeProperty("max-height");
    };
  }, []);

  return (
    <section className="News" id="news">
      <div className="card-title">News</div>
      <ul className="news-list" ref={listRef}>
        {newsItems.map((item, itemIndex) => (
          <li key={`${item.date}-${itemIndex}`}>
            <div className="news-time">{item.date}</div>
            <div className="news-content">
              {item.segments.map((segment, index) => <NewsSegment segment={segment} key={`${item.date}-${index}`} />)}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
