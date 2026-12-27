---
layout: default
title: Projects
permalink: /projects/
description: Explore Ara Khan’s work on AI coding agents, model evaluation and inference costs, alongside interactive art, data visualizations and talks.
nav: true
nav_order: 3
display_categories: [work, art]
---

<div class="post">

<div class="blog-hero">
  <h1>projects.</h1>
</div>

{% assign visible_projects = site.projects | where_exp: "project", "project.hidden != true" %}
{% for category in page.display_categories %}
{% assign cat_projects = visible_projects | where: "category", category | sort: "importance" %}
{% if cat_projects.size > 0 %}

  <section class="project-category-section">
    <h2 class="project-category-title">{{ category | capitalize }}</h2>
    <div class="project-card-grid">
      {% for project in cat_projects %}
        {% if project.video_url %}
          <div class="project-with-video">
            {% include project-card.liquid project=project %}
            <a class="project-watch" href="{{ project.video_url | escape }}" aria-label="Watch {{ project.title | escape }} on YouTube">
              <svg aria-hidden="true" width="12" height="14" viewBox="0 0 12 14" fill="currentColor"><path d="M1 1l10 6-10 6z"/></svg>
              Watch on YouTube
            </a>
          </div>
        {% else %}
          {% include project-card.liquid project=project %}
        {% endif %}
      {% endfor %}
    </div>
  </section>
  {% endif %}
{% endfor %}

</div>
