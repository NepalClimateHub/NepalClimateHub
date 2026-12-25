export type PortfolioVersion = 'DEFAULT' | 'PRO';

export interface PortfolioLinks {
  website?: string;
  facebook?: string;
  instagram?: string;
  linkedin?: string;
}

export interface PortfolioImage {
  imageUrl: string;
  imageId?: string;
  caption?: string;
}

export interface DefaultPortfolio {
  description: string;
  tags?: string[];
  publicEmail?: string;
  publicPhone?: string;
  links?: PortfolioLinks;
  gallery?: PortfolioImage[];
}

export type PortfolioItemType = 'PROFESSIONAL' | 'VOLUNTEERING';

export interface PortfolioItem {
  type?: PortfolioItemType;
  title?: string;
  organization?: string;
  qualification?: string;
  institution?: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  year?: string;
  description?: string;
  url?: string;
  imageUrl?: string;
  imageId?: string;
}

export interface ProPortfolioProfile {
  headline?: string;
  summary?: string;
  about?: string;
  affiliation?: string;
  publicEmail?: string;
  links?: PortfolioLinks;
  expertise?: string[];
  openTo?: string[];
  canContributeWith?: string[];
}

export interface ProPortfolio {
  profile?: ProPortfolioProfile;
  projects?: PortfolioItem[];
  education?: PortfolioItem[];
  workExperience?: PortfolioItem[];
  workshopsAndTrainings?: PortfolioItem[];
  eventsAndConferences?: PortfolioItem[];
  publications?: PortfolioItem[];
  achievements?: PortfolioItem[];
}

export interface PortfolioLocation {
  street?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
}

interface PublicPortfolioBase {
  username: string;
  fullName: string;
  profilePhotoUrl?: string | null;
  bannerImageUrl?: string | null;
  currentRole?: string | null;
  location?: PortfolioLocation | null;
  updatedAt: string;
}

export type PublicClimatePortfolio = PublicPortfolioBase &
  (
    | { version: 'DEFAULT'; portfolio: DefaultPortfolio }
    | { version: 'PRO'; portfolio: ProPortfolio }
  );

export interface PublicClimatePortfolioResponse {
  data: PublicClimatePortfolio;
  meta: Record<string, unknown>;
}
