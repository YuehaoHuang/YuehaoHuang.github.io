import React from "react";
import { Quote } from "lucide-react";
import "../css/About.css";
import { about } from "../siteConfig";

function IntroSegment({ segment }) {
  const content = segment.strong ? <strong>{segment.text}</strong> : segment.text;
  if (!segment.href) return content;

  const external = /^(?:https?:)?\/\//i.test(segment.href);
  return <a href={segment.href} target={external ? "_blank" : undefined}
    rel={external ? "noreferrer" : undefined}>{content}</a>;
}

function InfoCallout({ icon, label, children, footer, variant = "default" }) {
  return (
    <aside className={`callout callout-${variant}`}>
      <div className="callout-icon" aria-hidden="true">{React.createElement(icon)}</div>
      {label && <div className="callout-label">{label}</div>}
      <blockquote className="callout-body">
        <p>{children}</p>
        {footer && <footer>{footer}</footer>}
      </blockquote>
    </aside>
  );
}

export default function About() {
  return (
    <section className="about" id="about">
      <div className="intro-text">
        {about.paragraphs.map((paragraph, paragraphIndex) => <React.Fragment key={paragraphIndex}>
          {paragraph.map((segment, segmentIndex) => <IntroSegment key={segmentIndex} segment={segment} />)}
          {paragraphIndex < about.paragraphs.length - 1 && <><br /><br /></>}
        </React.Fragment>)}
        <InfoCallout icon={Quote} footer={about.quote.author} variant="quote">
          {about.quote.text}
        </InfoCallout>
      </div>
    </section>
  );
}
