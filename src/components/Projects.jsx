import React, { useRef, useState } from "react";
import "../css/Projects.css";
import { Globe, ScanEye, Smartphone } from "lucide-react";
import { BsStars } from "react-icons/bs";
import { FaGithub } from "react-icons/fa";
import { TbPhotoSearch } from "react-icons/tb";
import { projects } from "../siteConfig";
import DailyPapers from "./DailyPapers";
import useNearViewport from "../hooks/useNearViewport";

const actionDetails = {
  demo: { label: "Page", Icon: Globe },
  github: { label: "Code", Icon: FaGithub },
  app: { label: "App", Icon: Smartphone },
};

const metaIcons = {
  stars: BsStars,
  "scan-eye": ScanEye,
  "photo-search": TbPhotoSearch,
};

function ProjectMedia({ project }) {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const playVideo = () => {
    if (!videoRef.current) return;
    videoRef.current.play().catch(() => setIsPlaying(false));
  };

  const resetVideo = () => {
    if (!videoRef.current) return;
    videoRef.current.pause();
    videoRef.current.currentTime = 0;
    setIsPlaying(false);
  };

  if (project.video) {
    return (
      <div className={`project-video-shell ${isPlaying ? "is-playing" : ""}`}
        onMouseEnter={playVideo} onMouseLeave={resetVideo} onFocus={playVideo} onBlur={resetVideo}>
        <video ref={videoRef} className="project-media" src={project.video} muted loop playsInline
          preload="none" onPlaying={() => setIsPlaying(true)} aria-label={`${project.title} preview`} />
        <img className="project-video-poster" src={project.image} alt={`${project.title} preview`} loading="lazy" decoding="async" />
      </div>
    );
  }

  return <img className="project-media" src={project.image} alt={`${project.title} preview`} loading="lazy" decoding="async" />;
}

function ProjectMediaFrame({ project }) {
  const [ref, visible] = useNearViewport();
  return (
    <div className="project-media-frame" ref={ref}>
      {visible && <>
        <img className="project-media-backdrop" src={project.image} alt="" aria-hidden="true" loading="lazy" decoding="async" />
        <ProjectMedia project={project} />
      </>}
    </div>
  );
}

function ProjectAction({ action, link }) {
  const { label, Icon } = actionDetails[action];
  const content = <><Icon size={14} aria-hidden="true" /><span>{label}</span></>;

  if (!link) {
    return <span className="project-link is-disabled" aria-disabled="true">{content}</span>;
  }

  return <a className="project-link" href={link} target="_blank" rel="noreferrer">{content}</a>;
}

function ProjectMeta({ meta, metaIcon }) {
  const Icon = metaIcons[metaIcon];

  return (
    <span className="project-meta">
      {Icon && <Icon aria-hidden="true" />}
      <span>{meta}</span>
    </span>
  );
}

export default function Projects() {
  return (
    <section className="card projects-section" id="projects">
      <div className="card-title">Selected Projects</div>
      <div className="project-grid">
        {projects.map((project) => (
          <article className="project-card" key={project.title}>
            <ProjectMediaFrame project={project} />
            <div className="project-body">
              <ProjectMeta meta={project.meta} metaIcon={project.metaIcon} />
              <h3>{project.title}</h3>
              <p>{project.text}</p>
              {project.note && <div className="project-note">{project.note}</div>}
              <div className="project-actions">
                {project.links ? Object.keys(actionDetails).map(action =>
                  project.links[action] && <ProjectAction key={action} action={action} link={project.links[action]} />
                ) : <ProjectAction action={project.action} link={project.link} />}
              </div>
            </div>
          </article>
        ))}
      </div>
      <DailyPapers />
    </section>
  );
}
