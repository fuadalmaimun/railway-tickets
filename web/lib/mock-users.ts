/**
 * Placeholder data for the admin Users screen.
 *
 * There is no users API yet, so this page renders a fixed list and keeps role
 * changes in local state only. Nothing here is persisted and nothing here is a
 * business rule: roles mirror the approved `passenger | operator | admin` enum.
 */

export const userRoles = ["passenger", "operator", "admin"] as const

export type UserRole = (typeof userRoles)[number]

export type AdminUser = {
  id: string
  fullName: string
  email: string
  role: UserRole
  emailVerifiedAt: string | null
  createdAt: string
}

export const mockUsers: AdminUser[] = [
  {
    id: "65f1a2b3c4d5e6f7a8b9c001",
    fullName: "Ayesha Rahman",
    email: "ayesha.rahman@example.com",
    role: "admin",
    emailVerifiedAt: "2026-01-12T09:24:00.000Z",
    createdAt: "2026-01-12T09:20:00.000Z",
  },
  {
    id: "65f1a2b3c4d5e6f7a8b9c002",
    fullName: "Imran Hossain",
    email: "imran.hossain@example.com",
    role: "operator",
    emailVerifiedAt: "2026-02-03T14:05:00.000Z",
    createdAt: "2026-02-03T14:01:00.000Z",
  },
  {
    id: "65f1a2b3c4d5e6f7a8b9c003",
    fullName: "Nusrat Jahan",
    email: "nusrat.jahan@example.com",
    role: "passenger",
    emailVerifiedAt: "2026-02-18T07:42:00.000Z",
    createdAt: "2026-02-18T07:38:00.000Z",
  },
  {
    id: "65f1a2b3c4d5e6f7a8b9c004",
    fullName: "Tanvir Ahmed",
    email: "tanvir.ahmed@example.com",
    role: "passenger",
    emailVerifiedAt: null,
    createdAt: "2026-03-01T11:15:00.000Z",
  },
  {
    id: "65f1a2b3c4d5e6f7a8b9c005",
    fullName: "Farhana Akter",
    email: "farhana.akter@example.com",
    role: "operator",
    emailVerifiedAt: "2026-03-09T16:30:00.000Z",
    createdAt: "2026-03-09T16:26:00.000Z",
  },
  {
    id: "65f1a2b3c4d5e6f7a8b9c006",
    fullName: "Rakib Hasan",
    email: "rakib.hasan@example.com",
    role: "passenger",
    emailVerifiedAt: "2026-03-21T05:48:00.000Z",
    createdAt: "2026-03-21T05:44:00.000Z",
  },
  {
    id: "65f1a2b3c4d5e6f7a8b9c007",
    fullName: "Sadia Islam",
    email: "sadia.islam@example.com",
    role: "admin",
    emailVerifiedAt: "2026-04-02T10:10:00.000Z",
    createdAt: "2026-04-02T10:06:00.000Z",
  },
  {
    id: "65f1a2b3c4d5e6f7a8b9c008",
    fullName: "Mahin Chowdhury",
    email: "mahin.chowdhury@example.com",
    role: "passenger",
    emailVerifiedAt: null,
    createdAt: "2026-04-15T18:02:00.000Z",
  },
]
