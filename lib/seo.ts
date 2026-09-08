import type { Metadata } from "next";
import { siteConfig } from "@/lib/site-config";

export const ogImage = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: "One Clinic by OnePath Solutions — clinic management software",
  type: "image/png",
} as const;

export const shareImages = [ogImage];

export const publicRobots: Metadata["robots"] = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
};

export const privateRobots: Metadata["robots"] = {
  index: false,
  follow: false,
  nocache: true,
  googleBot: {
    index: false,
    follow: false,
    noimageindex: true,
  },
};

export function absoluteUrl(path: string) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return new URL(normalized, siteConfig.url).toString();
}

type PageMetadataOptions = {
  title?: string;
  description?: string;
  path?: string;
  indexable?: boolean;
};

export function createPageMetadata(options: PageMetadataOptions = {}): Metadata {
  const title = options.title ?? siteConfig.title;
  const description = options.description ?? siteConfig.description;
  const path = options.path ?? "/";
  const indexable = options.indexable ?? true;

  return {
    title,
    description,
    alternates: {
      canonical: path,
    },
    robots: indexable ? publicRobots : privateRobots,
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: path,
      siteName: siteConfig.name,
      title,
      description,
      images: shareImages,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: shareImages,
    },
  };
}

export function createPrivateMetadata(options: {
  title: string;
  description?: string;
}): Metadata {
  return {
    title: options.title,
    description:
      options.description ??
      "Private area of One Clinic. Sign in to access your account.",
    robots: privateRobots,
    openGraph: {
      title: options.title,
      description: options.description,
    },
    twitter: {
      card: "summary",
      title: options.title,
      description: options.description,
    },
  };
}
