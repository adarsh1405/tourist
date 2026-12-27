export interface TravelDestination {
  id: string;
  name: string;
  category: string;
  image: string;
  description: string;
}

export interface TravelPackage {
  id: string;
  title: string;
  category: string;
  destinations: string[];
  image: string;
  label: string;
  itinerary: string[];
}

export interface TravelCatalog {
  updatedAt: string;
  hero: { image: string; alt: string; caption: string };
  photoCredits: { title: string; author: string; source: string; license: string; licenseUrl: string }[];
  destinations: TravelDestination[];
  packages: TravelPackage[];
  stays: { id: string; title: string; category: string; description: string }[];
  cabs: {
    id: string;
    title: string;
    tagline: string;
    image: string;
    imageAlt: string;
    imagePosition: string;
    photoAuthor: string;
    photoSource: string;
    photoLicense: string;
    photoLicenseUrl: string;
  }[];
  experiences: { title: string; description: string; image: string; destination: string }[];
  faqs: { question: string; answer: string }[];
}
