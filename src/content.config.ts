import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const projects = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/projects" }),
  schema: z.object({
    id: z.string(),
    lang: z.enum(["en", "zh"]),
    title: z.string(),
    subtitle: z.string(),
    description: z.string(),
    github: z.string().url().optional(),
    showcase: z.object({
      showIntro: z.boolean().optional(),
      video: z.string().url(),
      clips: z.array(z.string()),
      itch: z.string().url(),
    }).optional(),
    tech: z.string().optional(),
    cover: z.string().optional(),
    date: z.string().optional(),
    order: z.number().default(0),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/blog" }),
  schema: z.object({
    id: z.string(),
    lang: z.enum(["en", "zh"]),
    title: z.string(),
    description: z.string().optional(),
    date: z.string(),
    cover: z.string().optional(),
    video: z.string().optional(),
  }),
});

export const collections = { projects, blog };
