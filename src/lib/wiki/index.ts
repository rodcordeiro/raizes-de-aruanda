import "server-only";
import index from "./generated.json";

export type WikiGuide = {
  id: string;
  title: string;
  description: string;
  module: string;
  order: number;
  permissions: string[];
  keywords: string[];
  related: string[];
  updatedAt: string;
  text: string;
  html: string;
};

export const wikiGuides: WikiGuide[] = index;
