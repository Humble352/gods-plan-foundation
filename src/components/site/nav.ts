export type NavItem = { label: string; href: string; children?: { label: string; href: string; description?: string }[] };

export const mainNav: NavItem[] = [
  {
    label: "About", href: "/about",
    children: [
      { label: "About Us", href: "/about", description: "Who we are and why we exist" },
      { label: "Mission & Vision", href: "/mission-vision", description: "What guides our work" },
      { label: "Our Team", href: "/team", description: "Our leadership team" },
    ],
  },
  { label: "Projects", href: "/projects" },
  { label: "Impact", href: "/impact" },
  { label: "Get Involved", href: "/get-involved" },
  {
    label: "Media", href: "/news",
    children: [
      { label: "News & Updates", href: "/news", description: "Announcements and activities" },
      { label: "Gallery", href: "/gallery", description: "Photographs from our work" },
    ],
  },
  { label: "Contact", href: "/contact" },
];
