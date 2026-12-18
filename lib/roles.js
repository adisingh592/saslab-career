// All internship roles and their role-specific questions.
// To add a role or question, edit this file only.

export const ROLES = [
  {
    id: "full-stack",
    title: "Full Stack Developer",
    blurb: "Build and ship web apps across frontend, backend and databases.",
    fields: [
      { name: "github", label: "GitHub profile link", type: "url", required: true },
      { name: "tech_stack", label: "Tech stack you know (e.g. React, Node, SQL)", type: "text", required: true },
      { name: "project_link", label: "Link to your best project", type: "url", required: false },
    ],
  },
  {
    id: "social-media",
    title: "Social Media Manager",
    blurb: "Plan, create and grow our presence across social platforms.",
    fields: [
      { name: "platforms", label: "Platforms you have managed (Instagram, LinkedIn, X…)", type: "text", required: true },
      { name: "accounts_links", label: "Links to accounts or posts you have grown", type: "textarea", required: true },
    ],
  },
  {
    id: "graphic-design",
    title: "Graphic Designer",
    blurb: "Design posts, brand assets, presentations and campaign creatives.",
    fields: [
      { name: "portfolio", label: "Portfolio link (Behance, Dribbble or Drive)", type: "url", required: true },
      { name: "tools", label: "Tools you use (Figma, Canva, Photoshop, Illustrator…)", type: "text", required: true },
    ],
  },
  {
    id: "marketing",
    title: "Marketing Team",
    blurb: "Run campaigns, content, SEO and outreach to grow SASLab.",
    fields: [
      { name: "skills", label: "Marketing skills (SEO, content, ads, email…)", type: "text", required: true },
      { name: "campaigns", label: "Describe a campaign or project you worked on", type: "textarea", required: false },
    ],
  },
  {
    id: "data-analyst",
    title: "Data Analyst",
    blurb: "Turn data into dashboards, reports and decisions.",
    fields: [
      { name: "tools", label: "Tools you know (Excel, SQL, Python, Power BI, Tableau…)", type: "text", required: true },
      { name: "project_link", label: "Link to a dashboard or analysis project", type: "url", required: false },
    ],
  },
];

export const STATUSES = ["New", "Shortlisted", "Interview", "Selected", "Rejected"];

export function getRole(id) {
  return ROLES.find((r) => r.id === id);
}

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh",
  "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
];
