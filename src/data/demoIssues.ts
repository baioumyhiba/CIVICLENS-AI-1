import type { Issue, IssueStatus, IssueCategory } from "@/types/issue";

// Offline/unconfigured demo fallback data (Moroccan civic locations)
export const demoIssues: Issue[] = [
  {
    id: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    title: "Broken street light near Avenue Mohammed V",
    description:
      "The street light near the pedestrian crossing on Avenue Mohammed V has been flickering for weeks and now completely stopped working, posing a safety risk at night.",
    category: "Infrastructure",
    status: "In Progress",
    location: {
      lat: 34.0209,
      lng: -6.8416,
      address: "Avenue Mohammed V, Rabat, Morocco",
    },
    createdAt: new Date("2025-01-15T10:30:00"),
    updatedAt: new Date("2025-01-18T14:20:00"),
    media: [
      {
        id: "m1",
        issueId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        url: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800",
        type: "image",
        uploadedAt: new Date("2025-01-15T10:30:00"),
      },
    ],
    statusHistory: [
      {
        id: "sh1",
        issueId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        from: null,
        to: "Reported",
        changedAt: new Date("2025-01-15T10:30:00"),
      },
      {
        id: "sh2",
        issueId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        from: "Reported",
        to: "Assigned",
        changedAt: new Date("2025-01-16T09:00:00"),
        changedBy: "Admin",
      },
      {
        id: "sh3",
        issueId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        from: "Assigned",
        to: "In Progress",
        changedAt: new Date("2025-01-18T14:20:00"),
        changedBy: "Maintenance Team",
      },
    ],
    resolver: {
      name: "Municipal Lighting Team",
      department: "Urban Infrastructure — Rabat",
      contact: "infrastructure@civiclens.ma",
    },
  },
  {
    id: "b2c3d4e5-f6a7-8901-bcde-f12345678901",
    title: "Overflowing waste containers in Maarif",
    description:
      "Public waste containers near the neighborhood market in Maarif have not been collected for three days, causing odors and litter on the sidewalk.",
    category: "Cleanliness",
    status: "Assigned",
    location: {
      lat: 33.5731,
      lng: -7.5898,
      address: "Quartier Maarif, Casablanca, Morocco",
    },
    createdAt: new Date("2025-01-17T16:45:00"),
    updatedAt: new Date("2025-01-18T08:30:00"),
    media: [
      {
        id: "m2",
        issueId: "b2c3d4e5-f6a7-8901-bcde-f12345678901",
        url: "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800",
        type: "image",
        uploadedAt: new Date("2025-01-17T16:45:00"),
      },
    ],
    statusHistory: [
      {
        id: "sh4",
        issueId: "b2c3d4e5-f6a7-8901-bcde-f12345678901",
        from: null,
        to: "Reported",
        changedAt: new Date("2025-01-17T16:45:00"),
      },
      {
        id: "sh5",
        issueId: "b2c3d4e5-f6a7-8901-bcde-f12345678901",
        from: "Reported",
        to: "Assigned",
        changedAt: new Date("2025-01-18T08:30:00"),
        changedBy: "Admin",
      },
    ],
    resolver: {
      name: "Sanitation Services",
      department: "Cleanliness & Waste — Casablanca",
    },
  },
  {
    id: "c3d4e5f6-a7b8-9012-cdef-123456789012",
    title: "Water main leakage near Gueliz intersection",
    description:
      "Significant water leakage from an underground pipe near the Gueliz roundabout, pooling across the crosswalk and creating slippery road conditions.",
    category: "Infrastructure",
    status: "Resolved",
    location: {
      lat: 31.6295,
      lng: -7.9811,
      address: "Gueliz, Marrakech, Morocco",
    },
    createdAt: new Date("2025-01-10T08:15:00"),
    updatedAt: new Date("2025-01-14T17:00:00"),
    media: [
      {
        id: "m3",
        issueId: "c3d4e5f6-a7b8-9012-cdef-123456789012",
        url: "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=800",
        type: "image",
        uploadedAt: new Date("2025-01-10T08:15:00"),
      },
    ],
    statusHistory: [
      {
        id: "sh6",
        issueId: "c3d4e5f6-a7b8-9012-cdef-123456789012",
        from: null,
        to: "Reported",
        changedAt: new Date("2025-01-10T08:15:00"),
      },
      {
        id: "sh7",
        issueId: "c3d4e5f6-a7b8-9012-cdef-123456789012",
        from: "Reported",
        to: "Assigned",
        changedAt: new Date("2025-01-11T09:00:00"),
        changedBy: "Admin",
      },
      {
        id: "sh8",
        issueId: "c3d4e5f6-a7b8-9012-cdef-123456789012",
        from: "Assigned",
        to: "In Progress",
        changedAt: new Date("2025-01-12T11:30:00"),
        changedBy: "Water Utility Team",
      },
      {
        id: "sh9",
        issueId: "c3d4e5f6-a7b8-9012-cdef-123456789012",
        from: "In Progress",
        to: "Resolved",
        changedAt: new Date("2025-01-14T17:00:00"),
        changedBy: "Water Utility Team",
      },
    ],
    resolver: {
      name: "Water & Plumbing Response",
      department: "Municipal Utilities — Marrakech",
      contact: "utilities@civiclens.ma",
    },
    resolutionProof: [
      {
        id: "rp1",
        issueId: "c3d4e5f6-a7b8-9012-cdef-123456789012",
        url: "https://images.unsplash.com/photo-1581244277943-fe4a9c777189?w=800",
        type: "image",
        uploadedAt: new Date("2025-01-14T17:00:00"),
      },
    ],
  },
  {
    id: "d4e5f6a7-b8c9-0123-defa-234567890123",
    title: "Exposed electrical junction box near public park",
    description:
      "An open electrical distribution cabinet with exposed wiring was spotted along the walkway near the park entrance. Requires urgent securing.",
    category: "Safety",
    status: "Reported",
    location: {
      lat: 34.0181,
      lng: -5.0078,
      address: "Ville Nouvelle, Fès, Morocco",
    },
    createdAt: new Date("2025-01-19T11:00:00"),
    updatedAt: new Date("2025-01-19T11:00:00"),
    media: [
      {
        id: "m4",
        issueId: "d4e5f6a7-b8c9-0123-defa-234567890123",
        url: "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=800",
        type: "image",
        uploadedAt: new Date("2025-01-19T11:00:00"),
      },
    ],
    statusHistory: [
      {
        id: "sh10",
        issueId: "d4e5f6a7-b8c9-0123-defa-234567890123",
        from: null,
        to: "Reported",
        changedAt: new Date("2025-01-19T11:00:00"),
      },
    ],
  },
  {
    id: "e5f6a7b8-c9d0-1234-efab-345678901234",
    title: "Damaged pedestrian crosswalk markings near Corniche",
    description:
      "Crosswalk paint has completely faded along the busy boulevard near the Corniche, making it hard for drivers to see pedestrian crossings.",
    category: "Safety",
    status: "Assigned",
    location: {
      lat: 35.7595,
      lng: -5.834,
      address: "Boulevard Mohammed VI, Tanger, Morocco",
    },
    createdAt: new Date("2025-01-16T14:20:00"),
    updatedAt: new Date("2025-01-17T10:00:00"),
    media: [],
    statusHistory: [
      {
        id: "sh11",
        issueId: "e5f6a7b8-c9d0-1234-efab-345678901234",
        from: null,
        to: "Reported",
        changedAt: new Date("2025-01-16T14:20:00"),
      },
      {
        id: "sh12",
        issueId: "e5f6a7b8-c9d0-1234-efab-345678901234",
        from: "Reported",
        to: "Assigned",
        changedAt: new Date("2025-01-17T10:00:00"),
        changedBy: "Admin",
      },
    ],
    resolver: {
      name: "Traffic & Road Safety",
      department: "Urban Mobility — Tanger",
    },
  },
  {
    id: "f6a7b8c9-d0e1-2345-fabc-456789012345",
    title: "Sidewalk paving stones displaced near Talborjt",
    description:
      "Several sidewalk paving stones have shifted and cracked along the main avenue in Talborjt, creating a tripping hazard for pedestrians.",
    category: "Other",
    status: "Reported",
    location: {
      lat: 30.4278,
      lng: -9.5981,
      address: "Talborjt, Agadir, Morocco",
    },
    createdAt: new Date("2025-01-18T09:30:00"),
    updatedAt: new Date("2025-01-18T09:30:00"),
    media: [
      {
        id: "m5",
        issueId: "f6a7b8c9-d0e1-2345-fabc-456789012345",
        url: "https://images.unsplash.com/photo-1506521781263-d8422e82f27a?w=800",
        type: "image",
        uploadedAt: new Date("2025-01-18T09:30:00"),
      },
    ],
    statusHistory: [
      {
        id: "sh13",
        issueId: "f6a7b8c9-d0e1-2345-fabc-456789012345",
        from: null,
        to: "Reported",
        changedAt: new Date("2025-01-18T09:30:00"),
      },
    ],
  },
];

export const getIssueById = (id: string): Issue | undefined => {
  return demoIssues.find((issue) => issue.id === id);
};

export const getFilteredIssues = (
  statusFilter: IssueStatus | "all",
  categoryFilter: IssueCategory | "all",
  sortOrder: "latest" | "oldest"
): Issue[] => {
  let filtered = [...demoIssues];

  if (statusFilter !== "all") {
    filtered = filtered.filter((issue) => issue.status === statusFilter);
  }

  if (categoryFilter !== "all") {
    filtered = filtered.filter((issue) => issue.category === categoryFilter);
  }

  filtered.sort((a, b) => {
    const dateA = new Date(a.createdAt).getTime();
    const dateB = new Date(b.createdAt).getTime();
    return sortOrder === "latest" ? dateB - dateA : dateA - dateB;
  });

  return filtered;
};
