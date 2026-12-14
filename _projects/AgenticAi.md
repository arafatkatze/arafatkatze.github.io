---
layout: page
title: Agentic AI writings
description: Essays and short posts on coding agents, self-hosted inference, model evaluation and AI safety.
img: https://res.cloudinary.com/dozxd4znm/image/upload/q_auto,f_auto/v1768156022/GyuuViCXwAAsGci_e6ldvd.jpg
importance: 3
category: work
_styles: |
  /* Match the text column to the maximum width of an X embed. */
  .post.prose {
    max-width: 550px;
    margin-inline: auto;
  }
  .post.prose .post-title {
    font-size: clamp(2rem, 10vw, 2.5rem);
    margin-bottom: 1rem;
  }
  .post.prose .post-description:empty {
    display: none;
  }
  .post.prose section {
    margin-top: 2rem;
    padding-top: 1.5rem;
    border-top: 1px solid var(--global-divider-color);
  }
  .post.prose section > p:first-child {
    margin-bottom: 0;
  }
  .post.prose time {
    color: var(--global-text-color-light);
    font-size: 0.875rem;
  }
  .post.prose h2 {
    margin: 0.35rem 0 0.75rem;
    font-size: clamp(1.5rem, 4vw, 1.875rem);
    font-weight: 400;
    text-wrap: balance;
    scroll-margin-top: 8rem;
  }
  .post.prose .jekyll-twitter-plugin {
    position: relative;
    margin-top: 1rem;
  }
  .post.prose .jekyll-twitter-plugin blockquote {
    margin: 0;
    padding: 1rem;
    background: var(--global-card-bg-color);
    border: 1px solid var(--global-divider-color);
    border-radius: 0.875rem;
    color: var(--global-text-color-light);
    font-size: 0.875rem;
    overflow-wrap: anywhere;
  }
  .post.prose .jekyll-twitter-plugin blockquote p {
    font-size: 1rem;
    margin-bottom: 0.75rem;
  }
  .post.prose .tweet-pending {
    position: absolute;
    inset: 0;
    visibility: hidden;
  }
  .post.prose .twitter-tweet {
    margin: 0 !important;
  }
  /* The site-wide theme animation would also animate iframe heights from zero. */
  .post.prose .jekyll-twitter-plugin * {
    transition: none !important;
  }
  .post.prose .twitter-tweet iframe {
    color-scheme: normal;
    border-radius: 0.75rem;
  }
---

I love getting to share counterintuitive ideas about building agentic AI with other people, and I mostly stick to Twitter when I write about it. Here's a small collection of my writings, but you can find a lot more if you [follow me on Twitter](https://x.com/arafatkatze).

<section markdown="1">
<time datetime="2026-12-12">December 12, 2026</time>

## [An AI system to take over the world](/projects/an-ai-system-to-take-over-the-world/)

What happens when an AI can copy itself across machines and there’s no single place to switch it off?

</section>

<section markdown="1">
<time datetime="2026-08-04">August 4, 2026</time>

## Self-hosting inference mini book

A mini book on self-hosting inference, covering the practical details of running your own inference stack.

{% twitter https://x.com/arafatkatze/status/2084668541270397223 omit_script=true %}

</section>

<section markdown="1">
<time datetime="2026-07-29">July 29, 2026</time>

## Recursive self-improvement

A striking example of recursive self improvement in action: an agent improving its own harness to boost its performance and cut its run cost.

{% twitter https://x.com/cline/status/2082544250148057240 omit_script=true %}

</section>

<section markdown="1">
<time datetime="2025-12-23">December 23, 2025</time>

## Doing things and telling people

Many of us are just lurking through the internet and not sharing, thinking our ideas are not worth sharing, and this post explains why sharing ideas is critical not just for yourself but for the world.

{% twitter https://x.com/arafatkatze/status/2003526045069386145 omit_script=true %}

</section>

<section markdown="1">
<time datetime="2025-12-23">December 23, 2025</time>

## Open source model labs

This post is about how open source model labs like MiniMax are actually doing extraordinary work with smaller models, which are just as good as the larger ones.

{% twitter https://x.com/arafatkatze/status/2003367582896914686 omit_script=true %}

</section>

<section markdown="1">
<time datetime="2025-11-12">November 12, 2025</time>

## Agentic search

Agentic search is a very difficult unsolved problem and has historically had all different kinds of strategies. The most common ones are grep and vector search, but each has its pitfalls. It's still unclear to me what the actual answers are here.

{% twitter https://x.com/arafatkatze/status/1988524692832235899 omit_script=true %}

</section>

<section markdown="1">
<time datetime="2025-08-19">August 19, 2025</time>

## Traps in building agents

This thread is about some seductive ideas that sound very smart but are actually a massive waste of time when building agentic AI. You can read through a large discussion that happened on Twitter about this.

{% twitter https://x.com/arafatkatze/status/1957850152909119955 omit_script=true %}

</section>

<script defer src="{{ '/assets/js/themed-tweets.js' | relative_url | bust_file_cache }}"></script>
