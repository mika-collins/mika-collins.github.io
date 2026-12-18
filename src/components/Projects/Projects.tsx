import "./Projects.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowUpRightFromSquare, faFilter } from "@fortawesome/free-solid-svg-icons";
import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState } from "react";
import { trackEvent } from "../../analytics";

type ProjectCategory = "personal" | "openSource" | "academic" | "freelance";

// Display order for the filter tags
const CATEGORY_ORDER: ProjectCategory[] = [
  "personal",
  "academic",
  "openSource",
  "freelance",
];

type Project = {
  title: string;
  category: ProjectCategory;
  timeframe: string;
  description: string;
  image: string;
  video?: string; // Optional demo video; image is used as its thumbnail
  tech: string[];
  github: string;
  sourceLabel: string;
  disabled: boolean;
};

const INITIAL_VISIBLE = 3; // Default 3 visible projects

const Projects = () => {
  const { t } = useTranslation();

  // Get projects from i18n
  const projects = t("projects.list", {
    returnObjects: true,
  }) as Project[];

  // Control how many projects are visible
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);

  // Preload project images when the section is near the viewport
  const sectionRef = useRef<HTMLElement>(null);
  const imageKey = projects.map((project) => project.image).join("|");

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();

        imageKey.split("|").forEach((src) => {
          const img = new Image();
          img.decoding = "async";
          img.src = src;
        });
      },
      { rootMargin: "600px 0px" }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, [imageKey]);

  // Active category filter (null = show all)
  const [activeCategory, setActiveCategory] =
    useState<ProjectCategory | null>(null);

  // Only offer tags that at least one project uses
  const availableCategories = CATEGORY_ORDER.filter((category) =>
    projects.some((project) => project.category === category)
  );

  const filteredProjects = activeCategory
    ? projects.filter((project) => project.category === activeCategory)
    : projects;

  const isExpanded = visibleCount >= filteredProjects.length;

  // Selecting the active tag again clears the filter
  const handleFilterClick = (category: ProjectCategory) => {
    const next = activeCategory === category ? null : category;

    trackEvent(
      "Projects",
      next ? "Filter Select" : "Filter Clear",
      category
    );

    setActiveCategory(next);
    setVisibleCount(INITIAL_VISIBLE);
  };

  return (
    <section className="projects-section" id="projects" ref={sectionRef}>
      <h2 className="section-title">{t("projects.title")}</h2>

      {/* Category filter tags */}
      <div
        className="project-filters"
        role="group"
        aria-label={t("projects.filterLabel")}
      >
        <span className="project-filters-label" aria-hidden="true">
          <FontAwesomeIcon icon={faFilter} />
          {t("projects.filter")}
        </span>

        {availableCategories.map((category) => {
          const isActive = activeCategory === category;

          return (
            <button
              key={category}
              type="button"
              className={`project-filter${isActive ? " active" : ""}`}
              aria-pressed={isActive}
              onClick={() => handleFilterClick(category)}
            >
              {t(`projects.categories.${category}`)}
            </button>
          );
        })}
      </div>

      <div className="projects-container">
        {filteredProjects.slice(0, visibleCount).map((project) => (
          <div className="bento-card project-card" key={project.title}>
            
            {/* Image or demo video */}
            <div className="project-image-wrapper">
              {project.video ? (
                <video
                  src={project.video}
                  poster={project.image}
                  aria-label={project.title}
                  className="project-image"
                  controls
                  controlsList="nodownload"
                  disablePictureInPicture
                  onContextMenu={(e) => e.preventDefault()}
                  muted
                  playsInline
                  preload="none"
                  onPlay={() =>
                    trackEvent("Projects", "Demo Play", project.title)
                  }
                />
              ) : (
                <img
                  src={project.image}
                  alt={project.title}
                  className="project-image"
                  decoding="async"
                />
              )}
            </div>

            {/* Content */}
            <h4 className="card-title">{project.title}</h4>

            {/* Timeframe · category */}
            <p className="mono-meta">
              {project.timeframe}
              {" · "}
              <span className={`project-category ${project.category}`}>
                {t(`projects.categories.${project.category}`)}
              </span>
            </p>

            <p className="card-description">{project.description}</p>

            {/* Tech stack */}
            <div className="project-tech">
              {project.tech.map((tech, i) => (
                <span key={i} className="tech-badge">
                  {tech}
                </span>
              ))}
            </div>

            {/* GitHub / Source code button */}
            {project.disabled ? (
              <button className="github-button disabled" disabled>
                <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
                <span>{t(project.sourceLabel)}</span>
              </button>
            ) : (
              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                className="github-button"
                onClick={() =>
                  trackEvent(
                    "Projects",
                    "Source Click",
                    project.title
                  )
                }
              >
                <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
                <span>{t(project.sourceLabel)}</span>
              </a>
            )}
          </div>
        ))}
      </div>

      {/* View More / View Less */}
      {filteredProjects.length > INITIAL_VISIBLE && (
        <div className="projects-view-more">
          <button
            className="view-more-button"
            onClick={() => {
              trackEvent(
                "Projects",
                isExpanded ? "View Less" : "View More",
                "Projects Section"
              );

              setVisibleCount(
                isExpanded ? INITIAL_VISIBLE : filteredProjects.length
              );
            }}
          >
            {isExpanded
              ? t("projects.viewLess")
              : t("projects.viewMore", {
                count: filteredProjects.length - visibleCount,
              })}
          </button>
        </div>
      )}
    </section>
  );
};

export default Projects;
