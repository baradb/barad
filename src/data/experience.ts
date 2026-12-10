/** Work experience, from the resume (public/resume.pdf), in the order shown on the site. */
export type Entry = {
  title: string;
  org: string;
  location: string;
  period: string;
  summary?: string;
  highlights?: string[];
};

export const work: Entry[] = [
  {
    title: "Mechanical Team Lead",
    org: "Waterloo Underwater Technology Team (WUTT)",
    location: "Waterloo, ON",
    period: "Sep 2026 – Present",
    highlights: [
      "Leading the mechanical development of an underwater robotic vehicle for the international MATE ROV competition",
      "Designing mechanical assemblies and structural components in SOLIDWORKS, considering manufacturability, component integration and underwater operating conditions",
      "Collaborating on the integration of ESP32, Arduino and Raspberry Pi hardware within the vehicle's mechanical architecture",
      "Developing a minimum viable prototype focused on waterproofing, electronics protection and system reliability",
    ],
  },
  {
    title: "Architectural Assistant",
    org: "ArchiFad Architecture and Interior Design",
    location: "Aurora, ON",
    period: "Jan 2025 – Jun 2025",
    highlights: [
      "Developed technical drawings, floor plans and mechanical designs using AutoCAD, SOLIDWORKS and Fusion 360",
      "Evaluated materials, components and fabrication methods to support design feasibility and prototype development",
      "Collaborated directly with clients to translate project requirements into practical design solutions and refine deliverables based on feedback",
    ],
  },
];
