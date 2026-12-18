import { publicationMetadata } from "@/lib/public-metadata";
import Link from "next/link";
import { PORTFOLIO_URL } from "@/lib/public-site";
import { Button } from "@/components/ui/button";
import { ScrollReveal } from "@/components/motion/ScrollReveal";

export const metadata = publicationMetadata(
  "About",
  "DevLogs is Alin Cordunianu's notebook for engineering experiments, technical deep dives, and lessons learned.",
  "/about",
);

export default function AboutPage() {
  return (
    <main id="publication-content" className="publication-container about-page">
      <ScrollReveal
        as="header"
        mode="load"
        stagger={0.12}
        className="publication-page-heading"
      >
        <h1 data-reveal>
          Understanding
          <br />
          takes practice.
        </h1>
        <p data-reveal>
          DevLogs is a notebook for the work between an idea and understanding
          how it actually works.
        </p>
      </ScrollReveal>
      <ScrollReveal as="section" className="publication-about-intro">
        <h2 data-reveal>Notes, not shortcuts.</h2>
        <div>
          <p data-reveal>
            I am Alin Cordunianu. DevLogs is where I share engineering
            experiments, technical deep dives, and the lessons that emerge from
            building things.
          </p>
          <p data-reveal>
            Some entries start with a question. Others begin with something
            breaking. The aim is the same: work through the details and leave a
            useful trail for the next person.
          </p>
          <Button asChild className="publication-primary" data-reveal>
            <a href={PORTFOLIO_URL}>
              Visit my portfolio <span aria-hidden="true">&#8599;</span>
            </a>
          </Button>
        </div>
      </ScrollReveal>
      <ScrollReveal
        as="section"
        stagger={0.1}
        className="publication-about-topics"
        aria-labelledby="topics-title"
      >
        <h2 id="topics-title" data-reveal>
          What I explore
        </h2>
        {[
          {
            id: "frontend",
            title: "Frontend engineering",
            body: "React, interfaces, rendering, and the decisions that turn code into a good experience.",
          },
          {
            id: "backend",
            title: "Backend development",
            body: "Java, Spring Boot, APIs, and the systems that make an application dependable.",
          },
          {
            id: "vision",
            title: "Computer Vision",
            body: "Pixels, representations, and experiments in teaching machines to interpret what they see.",
          },
          {
            id: "machine-learning",
            title: "Machine learning",
            body: "Models, data, evaluation, and understanding what an experiment really tells us.",
          },
        ].map((topic) => (
          <article id={topic.id} key={topic.id} data-reveal>
            <h3>{topic.title}</h3>
            <p>{topic.body}</p>
          </article>
        ))}
      </ScrollReveal>
      <ScrollReveal className="publication-about-close">
        <p data-reveal>Make something. Ask better questions. Write it down.</p>
        <Link className="publication-text-link" href="/articles" data-reveal>
          Explore the notebook <span aria-hidden="true">&#8594;</span>
        </Link>
      </ScrollReveal>
    </main>
  );
}
