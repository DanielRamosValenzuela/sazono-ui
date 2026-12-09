import type { HelpLocale } from "./content-loader";
import type { HelpAudience } from "./types";

export interface HelpTourStep {
  target: string;
  title: string;
  description: string;
}

export interface HelpTour {
  id: string;
  audience: HelpAudience;
  route: string;
  steps: HelpTourStep[];
}

export interface HelpTourEntry {
  id: string;
  audience: HelpAudience;
  route: string;
  load: (locale: HelpLocale) => Promise<HelpTour>;
}

export interface TourLabels {
  next: string;
  previous: string;
  done: string;
  close: string;
  skip: string;
  progress: string;
}
